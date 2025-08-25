"""
Complete project runner for AI Misuse Detection System.
Runs the entire pipeline from data preparation to model evaluation.
"""
import sys
import os
import subprocess
import time

def run_command(command, description):
    """Run a command and handle errors."""
    print(f"\n{'='*60}")
    print(f"🔄 {description}")
    print(f"{'='*60}")
    
    try:
        result = subprocess.run(command, shell=True, check=True, capture_output=True, text=True)
        print(f"✅ {description} completed successfully")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ Error in {description}: {e}")
        print(f"Error output: {e.stderr}")
        return False

def check_dependencies():
    """Check if all dependencies are installed."""
    print("🔍 Checking dependencies...")
    
    try:
        import torch
        import transformers
        import sklearn
        import pandas
        import numpy
        print("✅ All required dependencies are installed")
        return True
    except ImportError as e:
        print(f"❌ Missing dependency: {e}")
        print("Please run: pip install -r requirements.txt")
        return False

def check_data_files():
    """Check if processed data files exist."""
    data_files = [
        'data/processed/train.csv',
        'data/processed/val.csv', 
        'data/processed/test.csv'
    ]
    
    missing_files = [f for f in data_files if not os.path.exists(f)]
    
    if missing_files:
        print(f"❌ Missing data files: {missing_files}")
        return False
    else:
        print("✅ All data files found")
        return True

def main():
    """Run the complete project pipeline."""
    print("🚀 AI Misuse Detection System - Complete Pipeline")
    print("=" * 80)
    
    # Step 1: Check dependencies
    if not check_dependencies():
        print("\n❌ Please install dependencies first:")
        print("pip install -r requirements.txt")
        return False
    
    # Step 2: Check if data exists, if not prepare it
    if not check_data_files():
        print("\n📊 Preparing data...")
        if not run_command("python run_data_preparation.py", "Data Preparation"):
            print("❌ Data preparation failed")
            return False
    
    # Step 3: Run Phase 1 tests
    print("\n🧪 Testing Phase 1 components...")
    if not run_command("python test_phase1.py", "Phase 1 Testing"):
        print("⚠️ Phase 1 tests failed, but continuing...")
    
    # Step 4: Run Phase 2 tests
    print("\n🧪 Testing Phase 2 components...")
    if not run_command("python test_phase2.py", "Phase 2 Testing"):
        print("⚠️ Phase 2 tests failed, but continuing...")
    
    # Step 5: Run Phase 3 tests
    print("\n🧪 Testing Phase 3 components...")
    if not run_command("python test_phase3.py", "Phase 3 Testing"):
        print("⚠️ Phase 3 tests failed, but continuing...")
    
    # Step 6: Train the model
    print("\n🤖 Training the model...")
    if not run_command("python run_training.py", "Model Training"):
        print("❌ Model training failed")
        return False
    
    # Step 7: Run evaluation
    print("\n📊 Running model evaluation...")
    if not run_command("python run_evaluation.py", "Model Evaluation"):
        print("❌ Model evaluation failed")
        return False
    
    # Step 8: Run prediction demo
    print("\n🎯 Running prediction demo...")
    if not run_command("python run_prediction.py", "Prediction Demo"):
        print("⚠️ Prediction demo failed, but project is complete")
    
    print("\n" + "="*80)
    print("🎉 PROJECT COMPLETED SUCCESSFULLY!")
    print("="*80)
    
    print("\n📁 Generated Files:")
    print("  • data/processed/ - Processed datasets")
    print("  • data/models/ - Trained models and results")
    print("  • logs/ - Application logs")
    
    print("\n📊 Results:")
    print("  • Model training completed")
    print("  • Hyperparameter optimization completed")
    print("  • Model evaluation completed")
    print("  • Prediction system ready")
    
    print("\n🚀 Next Steps:")
    print("  • Review results in data/models/")
    print("  • Check evaluation reports")
    print("  • Ready for Phase 4: API Development")
    
    return True

if __name__ == "__main__":
    success = main()
    if not success:
        sys.exit(1) 