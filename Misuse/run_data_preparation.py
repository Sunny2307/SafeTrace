"""
Wrapper script to run data preparation with proper Python path setup.
"""
import sys
import os

# Add the project root to Python path
project_root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, project_root)

# Now import and run the data preparation
from src.preprocessing.prepare_data import DataPreparator

def main():
    """Run the complete data preparation."""
    print("Starting Data Preparation...")
    print("=" * 60)
    
    try:
        preparator = DataPreparator()
        preparator.prepare_all_data()
        print("\n✅ Data preparation completed successfully!")
        
    except Exception as e:
        print(f"\n❌ Error during data preparation: {e}")
        print("\nTroubleshooting tips:")
        print("1. Make sure you have all dependencies installed: pip install -r requirements.txt")
        print("2. Check that you're running from the project root directory")
        print("3. Make sure you have internet connection for downloading datasets")
        sys.exit(1)

if __name__ == "__main__":
    main() 