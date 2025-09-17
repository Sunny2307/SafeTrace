"""
Wrapper script to run the model training with proper Python path setup.
"""
import sys
import os

# Add the project root to Python path
project_root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, project_root)

# Now import and run the training
from src.models.train_classifier import ModelTrainer

def main():
    """Run the complete model training."""
    print("Starting Model Training...")
    print("=" * 60)
    
    try:
        trainer = ModelTrainer()
        trainer.run_complete_training()
        print("\n[SUCCESS] Training completed successfully!")
        
    except Exception as e:
        print(f"\n[ERROR] Error during training: {e}")
        print("\nTroubleshooting tips:")
        print("1. Make sure you have all dependencies installed: pip install -r requirements.txt")
        print("2. Make sure you have processed data: python src/preprocessing/prepare_data.py")
        print("3. Check that you're running from the project root directory")
        sys.exit(1)

if __name__ == "__main__":
    main() 