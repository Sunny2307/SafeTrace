"""
Fixed data preparation script with proper encoding and NLTK handling.
"""
import sys
import os

# Add the project root to Python path
project_root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, project_root)

# Fix encoding for Windows
import codecs
sys.stdout = codecs.getwriter('utf-8')(sys.stdout.detach())

# Download NLTK data first
try:
    import nltk
    print("Downloading NLTK data...")
    nltk.download('punkt', quiet=True)
    nltk.download('stopwords', quiet=True)
    nltk.download('wordnet', quiet=True)
    nltk.download('punkt_tab', quiet=True)
    print("NLTK data downloaded successfully!")
except Exception as e:
    print(f"Warning: NLTK download issue: {e}")

# Now import and run the data preparation
from src.preprocessing.prepare_data import DataPreparator

def main():
    """Run the complete data preparation."""
    print("Starting Data Preparation...")
    print("=" * 60)
    
    try:
        preparator = DataPreparator()
        preparator.prepare_all_data()
        print("Data preparation completed successfully!")
        
    except Exception as e:
        print(f"Error during data preparation: {e}")
        print("\nTroubleshooting tips:")
        print("1. Make sure you have all dependencies installed: pip install -r requirements.txt")
        print("2. Check that you're running from the project root directory")
        print("3. Make sure you have internet connection for downloading datasets")
        sys.exit(1)

if __name__ == "__main__":
    main() 