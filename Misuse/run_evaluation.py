"""
Wrapper script to run the model evaluation with proper Python path setup.
"""
import sys
import os

# Add the project root to Python path
project_root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, project_root)

# Now import and run the evaluation
from src.models.evaluate_models import ModelEvaluator

def main():
    """Run the complete model evaluation."""
    print("Starting Model Evaluation and Optimization...")
    print("=" * 60)
    
    try:
        evaluator = ModelEvaluator()
        evaluator.run_complete_evaluation()
        print("\n✅ Evaluation completed successfully!")
        
    except Exception as e:
        print(f"\n❌ Error during evaluation: {e}")
        print("\nTroubleshooting tips:")
        print("1. Make sure you have all dependencies installed: pip install -r requirements.txt")
        print("2. Make sure you have processed data: python src/preprocessing/prepare_data.py")
        print("3. Check that you're running from the project root directory")
        sys.exit(1)

if __name__ == "__main__":
    main() 