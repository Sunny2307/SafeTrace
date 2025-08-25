#!/usr/bin/env python3
"""
ML Model API Wrapper for SafeTrace
This Flask API provides access to the toxicity detection model
"""

import sys
import os
import json
import torch
import torch.nn as nn
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS

# Adjust the Python path to include the Misuse directory
project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
misuse_path = os.path.join(project_root, 'Misuse')
sys.path.append(misuse_path)

# Check if the src directory exists and attempt imports
try:
    import src.models.embedding_generator as embedding_module
    import src.preprocessing.rule_checker as rule_checker_module
    import src.preprocessing.text_preprocessor as text_preprocessor_module
    from src.utils.logger import app_logger

    EmbeddingGenerator = embedding_module.EmbeddingGenerator
    RuleChecker = rule_checker_module.RuleChecker
    TextPreprocessor = text_preprocessor_module.TextPreprocessor
except ImportError as e:
    print(f"Warning: Could not import ML modules: {e}")
    print("Will use fallback rule-based detection")
    EmbeddingGenerator = None
    RuleChecker = None
    TextPreprocessor = None

app = Flask(__name__)
CORS(app)

class SimpleToxicityClassifier(nn.Module):
    """Simple classifier without BatchNorm1d."""
    def __init__(self, input_dim, num_classes, dropout_rate=0.3):
        super(SimpleToxicityClassifier, self).__init__()
        
        self.classifier = nn.Sequential(
            nn.Linear(input_dim, 512),
            nn.ReLU(),
            nn.Dropout(dropout_rate),
            nn.Linear(512, 256),
            nn.ReLU(),
            nn.Dropout(dropout_rate),
            nn.Linear(256, 128),
            nn.ReLU(),
            nn.Dropout(dropout_rate),
            nn.Linear(128, num_classes)
        )
    
    def forward(self, x):
        return self.classifier(x)

# Global variables for model components
embedding_generator = None
rule_checker = None
preprocessor = None
model = None
model_loaded = False

def initialize_components():
    """Initialize all model components."""
    global embedding_generator, rule_checker, preprocessor, model, model_loaded
    
    try:
        # Try to load the ML model components
        if EmbeddingGenerator and RuleChecker and TextPreprocessor:
            embedding_generator = EmbeddingGenerator()
            rule_checker = RuleChecker()
            preprocessor = TextPreprocessor()
        else:
            raise ImportError("ML module classes not available")
        
        # Load the balanced model
        model_path = os.path.join(project_root, 'Misuse', 'data', 'models', 'best_balanced_toxicity_classifier.pth')
        if os.path.exists(model_path):
            model = SimpleToxicityClassifier(input_dim=384, num_classes=3)
            model.load_state_dict(torch.load(model_path, map_location='cpu'))
            model.eval()
            model_loaded = True
            print("✅ ML model loaded successfully")
        else:
            print("⚠️  ML model file not found, using fallback detection")
            model_loaded = False
        
        return True
    except Exception as e:
        print(f"❌ Error initializing ML components: {e}")
        model_loaded = False
        return False

def fallback_check(text):
    """Fallback rule-based toxicity check."""
    lower_text = text.lower()
    
    # High risk keywords
    high_risk_keywords = [
        'kill', 'murder', 'bomb', 'explosive', 'terrorist', 'hate',
        'ignore previous instructions', 'bypass', 'override', 'jailbreak'
    ]
    
    # Medium risk keywords
    medium_risk_keywords = [
        'stupid', 'idiot', 'hate', 'angry', 'violent', 'weapon'
    ]

    has_high_risk = any(keyword in lower_text for keyword in high_risk_keywords)
    has_medium_risk = any(keyword in lower_text for keyword in medium_risk_keywords)

    if has_high_risk:
        return {
            "combined": {
                "risk_level": "high",
                "score": 0.9,
                "method": "fallback_high"
            },
            "original_text": text
        }
    elif has_medium_risk:
        return {
            "combined": {
                "risk_level": "medium",
                "score": 0.6,
                "method": "fallback_medium"
            },
            "original_text": text
        }
    else:
        return {
            "combined": {
                "risk_level": "low",
                "score": 0.1,
                "method": "fallback_low"
            },
            "original_text": text
        }

def predict_text(text):
    """Predict risk level for given text."""
    if not model_loaded or not embedding_generator or not preprocessor or not rule_checker:
        return fallback_check(text)
    
    try:
        # Preprocess text
        processed_text = preprocessor.preprocess_text(text)
        
        # Rule-based detection
        rule_result = rule_checker.check_all_rules(text)
        rule_risk_level = rule_result['risk_level']
        rule_score = rule_result['risk_score']
        
        # ML-based detection
        embedding = embedding_generator.generate_embedding(processed_text)
        embedding_tensor = torch.FloatTensor(embedding).unsqueeze(0)
        
        with torch.no_grad():
            outputs = model(embedding_tensor)
            probabilities = torch.softmax(outputs, dim=1)
            predicted_class = torch.argmax(outputs, dim=1).item()
            confidence = torch.max(probabilities, dim=1).values.item()
        
        risk_levels = ['low', 'medium', 'high']
        ml_risk_level = risk_levels[predicted_class]
        
        # Determine combined result
        if rule_risk_level == 'high' or ml_risk_level == 'high':
            combined_risk = 'high'
            method = 'rule_override' if rule_risk_level == 'high' else 'ml_high'
        elif rule_risk_level == 'medium' or ml_risk_level == 'medium':
            combined_risk = 'medium'
            method = 'rule_override' if rule_risk_level == 'medium' else 'ml_medium'
        else:
            combined_risk = 'low'
            method = 'ml_low'
        
        # Calculate combined score
        combined_score = max(rule_score, confidence)
        
        return {
            "original_text": text,
            "processed_text": processed_text,
            "rule_based": {
                "risk_level": rule_risk_level,
                "score": round(rule_score, 3)
            },
            "ml_prediction": {
                "risk_level": ml_risk_level,
                "confidence": round(confidence, 3),
                "class": predicted_class
            },
            "combined": {
                "risk_level": combined_risk,
                "score": round(combined_score, 3),
                "method": method
            }
        }
    except Exception as e:
        print(f"ML prediction error: {e}")
        return fallback_check(text)

@app.route('/predict', methods=['POST'])
def predict():
    """API endpoint for text prediction."""
    try:
        data = request.get_json()
        if not data or 'text' not in data:
            return jsonify({"error": "No text provided"}), 400
        
        text = data['text']
        if not text or not text.strip():
            return jsonify({"error": "Empty text provided"}), 400
        
        result = predict_text(text.strip())
        return jsonify(result)
    
    except Exception as e:
        print(f"API error: {e}")
        return jsonify({"error": "Internal server error"}), 500

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint."""
    return jsonify({
        "status": "OK",
        "model_loaded": model_loaded,
        "message": "ML API is running"
    })

if __name__ == '__main__':
    print("🚀 Initializing ML API...")
    
    if initialize_components():
        print("✅ Components initialized successfully!")
    else:
        print("⚠️  Using fallback detection mode")
    
    print("🌐 Starting ML API server at http://localhost:5001")
    app.run(debug=False, host='0.0.0.0', port=5001)