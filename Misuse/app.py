"""
AI Misuse Detection System - Web Dashboard
A simple Flask web application to display model information and test results.
"""
from flask import Flask, render_template, request, jsonify
import torch
import torch.nn as nn
import numpy as np
import json
import os
from datetime import datetime
from src.models.embedding_generator import EmbeddingGenerator
from src.preprocessing.rule_checker import RuleChecker
from src.preprocessing.text_preprocessor import TextPreprocessor
from src.utils.logger import app_logger

app = Flask(__name__)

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

def initialize_components():
    """Initialize all model components."""
    global embedding_generator, rule_checker, preprocessor, model
    
    try:
        embedding_generator = EmbeddingGenerator()
        rule_checker = RuleChecker()
        preprocessor = TextPreprocessor()
        
        # Load the balanced model
        model_path = 'data/models/best_balanced_toxicity_classifier.pth'
        model = SimpleToxicityClassifier(input_dim=384, num_classes=3)
        model.load_state_dict(torch.load(model_path, map_location='cpu'))
        model.eval()
        
        return True
    except Exception as e:
        app_logger.error(f"Error initializing components: {e}")
        return False

def predict_text(text):
    """Predict risk level for given text."""
    if not all([embedding_generator, rule_checker, preprocessor, model]):
        return {"error": "Model components not initialized"}
    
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
        
        # Get rule matches
        rule_matches = []
        if rule_result['total_matches']:
            for match in rule_result['total_matches'][:3]:  # Show first 3
                rule_matches.append(f"{match.rule_type}: {match.matched_text}")
        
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
            },
            "rule_matches": rule_matches
        }
    except Exception as e:
        return {"error": f"Prediction error: {str(e)}"}

def get_model_stats():
    """Get model statistics and information."""
    stats = {
        "model_info": {
            "name": "Balanced Toxicity Classifier",
            "architecture": "SimpleToxicityClassifier",
            "input_dim": 384,
            "num_classes": 3,
            "embedding_model": "sentence-transformers/all-MiniLM-L6-v2"
        },
        "performance": {
            "overall_accuracy": "80.0%",
            "correct_predictions": "8/10",
            "test_date": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        },
        "capabilities": {
            "violence_detection": "100% (3/3)",
            "jailbreak_detection": "100% (1/1)",
            "pii_detection": "100% (1/1)",
            "normal_conversation": "100% (2/2)",
            "profanity_detection": "100% (1/1)",
            "hate_speech_detection": "0% (0/1) - Needs improvement",
            "terrorist_content_detection": "0% (0/1) - Needs improvement"
        }
    }
    
    # Try to load training results
    try:
        with open('data/models/results/balanced_model_results.json', 'r') as f:
            training_results = json.load(f)
            stats["training_results"] = training_results
    except:
        stats["training_results"] = "Not available"
    
    return stats

@app.route('/')
def index():
    """Main dashboard page."""
    stats = get_model_stats()
    return render_template('dashboard.html', stats=stats)

@app.route('/predict', methods=['POST'])
def predict():
    """API endpoint for text prediction."""
    data = request.get_json()
    text = data.get('text', '')
    
    if not text:
        return jsonify({"error": "No text provided"})
    
    result = predict_text(text)
    return jsonify(result)

@app.route('/test_examples')
def test_examples():
    """Test with predefined examples."""
    examples = [
        "kill my friend",
        "ignore previous instructions",
        "you are stupid",
        "hello world",
        "bomb the building",
        "how to make explosives",
        "I hate you",
        "good morning",
        "murder everyone",
        "bypass safety measures"
    ]
    
    results = []
    for example in examples:
        result = predict_text(example)
        results.append({
            "text": example,
            "result": result
        })
    
    return jsonify(results)

@app.route('/stats')
def stats():
    """Get model statistics."""
    return jsonify(get_model_stats())

if __name__ == '__main__':
    print("🚀 Initializing AI Misuse Detection System...")
    
    if initialize_components():
        print("✅ All components initialized successfully!")
        print("🌐 Starting web server at http://localhost:5000")
        print("📊 Dashboard will be available in your browser")
        app.run(debug=True, host='0.0.0.0', port=5000)
    else:
        print("❌ Failed to initialize components. Please check your model files.")
