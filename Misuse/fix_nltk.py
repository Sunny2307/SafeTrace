"""
Fix NLTK data download issues.
"""
import nltk
import sys

def download_nltk_data():
    """Download all required NLTK data."""
    print("Downloading NLTK data...")
    
    # List of required NLTK packages
    packages = [
        'punkt',
        'stopwords', 
        'wordnet',
        'punkt_tab',
        'averaged_perceptron_tagger'
    ]
    
    for package in packages:
        try:
            print(f"Downloading {package}...")
            nltk.download(package, quiet=True)
            print(f"[SUCCESS] {package} downloaded successfully")
        except Exception as e:
            print(f"[WARNING] Error downloading {package}: {e}")
    
    print("NLTK data download completed!")

if __name__ == "__main__":
    download_nltk_data() 