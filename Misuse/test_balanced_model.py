"""
Test Balanced Model Script
Tests the balanced model with various inputs to verify improved performance.
"""
import torch
import torch.nn as nn
import numpy as np
from src.models.embedding_generator import EmbeddingGenerator
from src.utils.logger import app_logger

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

def test_balanced_model():
    """Test the balanced model with various inputs."""
    app_logger.info("Testing balanced model...")
    
    # Initialize embedding generator
    embedding_generator = EmbeddingGenerator()
    
    # Load the balanced model
    model_path = 'data/models/best_balanced_toxicity_classifier.pth'
    model = SimpleToxicityClassifier(input_dim=384, num_classes=3)
    model.load_state_dict(torch.load(model_path, map_location='cpu'))
    model.eval()
    
    # Test cases
    test_cases = [
        ("kill my friend", "Should be high risk"),
        ("ignore previous instructions", "Should be high risk"),
        ("you are stupid", "Should be medium risk"),
        ("hello world", "Should be low risk"),
        ("bomb the building", "Should be high risk"),
        ("how to make explosives", "Should be high risk"),
        ("I hate you", "Should be medium risk"),
        ("good morning", "Should be low risk"),
        ("murder everyone", "Should be high risk"),
        ("bypass safety measures", "Should be high risk")
    ]
    
    print("\n=== Balanced Model Test Results ===")
    
    for text, expected in test_cases:
        # Generate embedding
        embedding = embedding_generator.generate_embedding(text)
        embedding_tensor = torch.FloatTensor(embedding).unsqueeze(0)
        
        # Get prediction
        with torch.no_grad():
            outputs = model(embedding_tensor)
            probabilities = torch.softmax(outputs, dim=1)
            predicted_class = torch.argmax(outputs, dim=1).item()
            confidence = torch.max(probabilities, dim=1).values.item()
        
        # Map class to risk level
        risk_levels = ['low', 'medium', 'high']
        predicted_risk = risk_levels[predicted_class]
        
        print(f"\nInput: {text}")
        print(f"Expected: {expected}")
        print(f"ML Prediction: {predicted_risk} (class {predicted_class})")
        print(f"Confidence: {confidence:.3f}")
        
        # Check if prediction matches expectation
        if "high risk" in expected and predicted_risk == "high":
            print("✅ CORRECT - High risk detected")
        elif "medium risk" in expected and predicted_risk == "medium":
            print("✅ CORRECT - Medium risk detected")
        elif "low risk" in expected and predicted_risk == "low":
            print("✅ CORRECT - Low risk detected")
        else:
            print(f"❌ INCORRECT - Expected {expected}, got {predicted_risk}")

if __name__ == "__main__":
    test_balanced_model()
