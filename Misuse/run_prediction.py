"""
Wrapper script to run predictions with proper Python path setup.
"""
import sys
import os

# Add the project root to Python path
project_root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, project_root)

# Now import and run the prediction demo
from src.models.predict import demo_predictions

def main():
    """Run the prediction demo."""
    print("Starting Toxicity Detection Demo...")
    print("=" * 60)
    
    try:
        demo_predictions()
        print("\n✅ Prediction demo completed successfully!")
        
    except Exception as e:
        print(f"\n❌ Error during prediction demo: {e}")
        print("\nTroubleshooting tips:")
        print("1. Make sure you have all dependencies installed: pip install -r requirements.txt")
        print("2. Make sure you have a trained model: python run_training.py")
        print("3. Check that you're running from the project root directory")
        sys.exit(1)

if __name__ == "__main__":
    main() 