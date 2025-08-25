"""
Setup script for AI Misuse Detection System.
Helps with initial project setup and dependency installation.
"""
import subprocess
import sys
import os
from pathlib import Path


def run_command(command, description):
    """Run a command and handle errors."""
    print(f"\n{description}...")
    try:
        result = subprocess.run(command, shell=True, check=True, capture_output=True, text=True)
        print(f"✓ {description} completed successfully")
        return True
    except subprocess.CalledProcessError as e:
        print(f"✗ Error in {description}: {e}")
        print(f"Error output: {e.stderr}")
        return False


def check_python_version():
    """Check if Python version is compatible."""
    print("Checking Python version...")
    version = sys.version_info
    if version.major < 3 or (version.major == 3 and version.minor < 8):
        print(f"✗ Python 3.8+ required, found {version.major}.{version.minor}")
        return False
    print(f"✓ Python {version.major}.{version.minor}.{version.micro} is compatible")
    return True


def install_dependencies():
    """Install required dependencies."""
    print("\nInstalling dependencies...")
    
    # Upgrade pip first
    if not run_command(f"{sys.executable} -m pip install --upgrade pip", "Upgrading pip"):
        return False
    
    # Install requirements
    if not run_command(f"{sys.executable} -m pip install -r requirements.txt", "Installing requirements"):
        return False
    
    return True


def create_directories():
    """Create necessary directories."""
    print("\nCreating project directories...")
    
    directories = [
        "data/raw",
        "data/processed", 
        "data/models",
        "logs",
        "notebooks",
        "tests"
    ]
    
    for directory in directories:
        Path(directory).mkdir(parents=True, exist_ok=True)
        print(f"✓ Created {directory}/")


def download_nltk_data():
    """Download required NLTK data."""
    print("\nDownloading NLTK data...")
    
    nltk_commands = [
        "import nltk; nltk.download('punkt')",
        "import nltk; nltk.download('stopwords')", 
        "import nltk; nltk.download('wordnet')"
    ]
    
    for command in nltk_commands:
        if not run_command(f"{sys.executable} -c \"{command}\"", f"Downloading NLTK data"):
            return False
    
    return True


def run_tests():
    """Run Phase 1 tests."""
    print("\nRunning Phase 1 tests...")
    
    if not run_command(f"{sys.executable} test_phase1.py", "Running tests"):
        return False
    
    return True


def main():
    """Main setup function."""
    print("=" * 60)
    print("AI Misuse Detection System - Setup")
    print("=" * 60)
    
    # Check Python version
    if not check_python_version():
        print("\n✗ Setup failed: Incompatible Python version")
        return False
    
    # Create directories
    create_directories()
    
    # Install dependencies
    if not install_dependencies():
        print("\n✗ Setup failed: Dependency installation failed")
        return False
    
    # Download NLTK data
    if not download_nltk_data():
        print("\n✗ Setup failed: NLTK data download failed")
        return False
    
    # Run tests
    if not run_tests():
        print("\n✗ Setup failed: Tests failed")
        return False
    
    print("\n" + "=" * 60)
    print("✓ Setup completed successfully!")
    print("=" * 60)
    
    print("\nNext steps:")
    print("1. Review the test output above")
    print("2. Read PHASE1_GUIDE.md for detailed explanations")
    print("3. Run: python src/preprocessing/prepare_data.py")
    print("4. Proceed to Phase 2: ML Model Development")
    
    return True


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1) 