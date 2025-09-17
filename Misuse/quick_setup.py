"""
Quick setup script for AI Misuse Detection System.
Installs dependencies and sets up the project environment.
"""
import subprocess
import sys
import os

def run_command(command, description):
    """Run a command and handle errors."""
    print(f"\n🔄 {description}...")
    try:
        result = subprocess.run(command, shell=True, check=True, capture_output=True, text=True)
        print(f"✅ {description} completed successfully")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ Error in {description}: {e}")
        print(f"Error output: {e.stderr}")
        return False

def main():
    """Run the quick setup."""
    print("🚀 AI Misuse Detection System - Quick Setup")
    print("=" * 60)
    
    # Step 1: Upgrade pip
    if not run_command(f"{sys.executable} -m pip install --upgrade pip", "Upgrading pip"):
        print("⚠️ Pip upgrade failed, but continuing...")
    
    # Step 2: Install requirements
    if not run_command(f"{sys.executable} -m pip install -r requirements.txt", "Installing dependencies"):
        print("❌ Dependency installation failed")
        return False
    
    # Step 3: Download NLTK data
    nltk_commands = [
        "import nltk; nltk.download('punkt')",
        "import nltk; nltk.download('stopwords')",
        "import nltk; nltk.download('wordnet')"
    ]
    
    for command in nltk_commands:
        if not run_command(f"{sys.executable} -c \"{command}\"", "Downloading NLTK data"):
            print("⚠️ NLTK download failed, but continuing...")
    
    # Step 4: Create directories
    directories = [
        "data/raw",
        "data/processed",
        "data/models",
        "logs",
        "notebooks",
        "tests"
    ]
    
    print("\n📁 Creating project directories...")
    for directory in directories:
        os.makedirs(directory, exist_ok=True)
        print(f"✅ Created {directory}/")
    
    print("\n" + "="*60)
    print("✅ Setup completed successfully!")
    print("="*60)
    
    print("\n🚀 Next steps:")
    print("1. Run the complete project: python run_project.py")
    print("2. Or run individual components:")
    print("   • Data preparation: python run_data_preparation.py")
    print("   • Model training: python run_training.py")
    print("   • Model evaluation: python run_evaluation.py")
    print("   • Prediction demo: python run_prediction.py")
    
    return True

if __name__ == "__main__":
    success = main()
    if not success:
        sys.exit(1) 