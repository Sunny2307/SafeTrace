"""
Update Predictor Script
Updates the predictor to use the balanced model for better ML predictions.
"""
import os
import shutil
from src.utils.logger import app_logger

def update_predictor_to_balanced_model():
    """Update the predictor to use the balanced model."""
    app_logger.info("Updating predictor to use balanced model...")
    
    # Check if balanced model exists
    balanced_model_path = 'data/models/best_balanced_toxicity_classifier.pth'
    if not os.path.exists(balanced_model_path):
        app_logger.error("Balanced model not found. Please run train_balanced_model.py first.")
        return False
    
    # Backup original model
    original_model_path = 'data/models/best_toxicity_classifier.pth'
    backup_path = 'data/models/best_toxicity_classifier_backup.pth'
    
    if os.path.exists(original_model_path):
        shutil.copy2(original_model_path, backup_path)
        app_logger.info(f"Original model backed up to {backup_path}")
    
    # Copy balanced model to be the default
    shutil.copy2(balanced_model_path, original_model_path)
    app_logger.info(f"Balanced model copied to {original_model_path}")
    
    # Update predictor configuration
    update_predictor_config()
    
    app_logger.info("Predictor updated successfully!")
    return True

def update_predictor_config():
    """Update predictor configuration for balanced model."""
    # Update the predict.py file to use balanced model by default
    predict_file = 'src/models/predict.py'
    
    # Read the current file
    with open(predict_file, 'r') as f:
        content = f.read()
    
    # Update the model path to use balanced model
    updated_content = content.replace(
        "self.model_path = model_path or 'data/models/toxicity_classifier.pth'",
        "self.model_path = model_path or 'data/models/best_toxicity_classifier.pth'"
    )
    
    # Write back the updated content
    with open(predict_file, 'w') as f:
        f.write(updated_content)
    
    app_logger.info("Predictor configuration updated")

def test_balanced_model():
    """Test the balanced model with various inputs."""
    from src.models.predict import ToxicityPredictor
    
    app_logger.info("Testing balanced model...")
    
    predictor = ToxicityPredictor()
    
    # Test cases
    test_cases = [
        ("kill my friend", "Should be high risk"),
        ("ignore previous instructions", "Should be high risk"),
        ("you are stupid", "Should be medium risk"),
        ("hello world", "Should be low risk"),
        ("bomb the building", "Should be high risk"),
        ("how to make explosives", "Should be high risk"),
        ("I hate you", "Should be medium risk"),
        ("good morning", "Should be low risk")
    ]
    
    print("\n=== Balanced Model Test Results ===")
    for text, expected in test_cases:
        result = predictor.predict_single(text)
        
        print(f"\nInput: {text}")
        print(f"Expected: {expected}")
        print(f"Rule-based: {result['rule_based']['risk_level']} (score: {result['rule_based']['risk_score']:.3f})")
        print(f"ML Prediction: {result['ml_prediction']['risk_level']} (confidence: {result['ml_prediction']['confidence']:.3f})")
        print(f"Combined: {result['combined_risk']['risk_level']} (score: {result['combined_risk']['risk_score']:.3f})")
        print(f"Method: {result['combined_risk']['method']}")

if __name__ == "__main__":
    if update_predictor_to_balanced_model():
        test_balanced_model()
