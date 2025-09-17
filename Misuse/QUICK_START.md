# Quick Start Guide - AI Misuse Detection System

## 🚀 Get Started in 3 Simple Steps

### Step 1: Setup (2 minutes)
```bash
# Run the automated setup script
python quick_setup.py
```

This will:
- ✅ Install all dependencies
- ✅ Create project directories
- ✅ Download required NLP data
- ✅ Set up the environment

### Step 2: Run the Complete Project (5-10 minutes)
```bash
# Run the entire pipeline from start to finish
python run_project.py
```

This will:
- ✅ Prepare and process data
- ✅ Train the ML model
- ✅ Optimize hyperparameters
- ✅ Evaluate performance
- ✅ Run prediction demo

### Step 3: Explore Results
Check the generated files:
- `data/processed/` - Your processed datasets
- `data/models/` - Trained models and results
- `logs/` - Application logs

## 🎯 Individual Components

If you want to run specific parts:

```bash
# Data preparation only
python run_data_preparation.py

# Model training only
python run_training.py

# Model evaluation only
python run_evaluation.py

# Prediction demo only
python run_prediction.py
```

## 📁 What You'll Find

After running the project:

```
Misuse/
├── data/
│   ├── processed/         # Your processed datasets
│   │   ├── train.csv     # Training data
│   │   ├── val.csv       # Validation data
│   │   ├── test.csv      # Test data
│   │   └── dataset_stats.json
│   └── models/           # Trained models and results
│       ├── best_toxicity_classifier.pth
│       ├── hyperparameter_tuning/
│       ├── model_comparison/
│       └── evaluation/
├── logs/                 # Application logs
└── config.yaml          # Configuration settings
```

## 🧪 Expected Results

### Model Performance:
```
Final Model Accuracy: 0.82-0.85
F1 Score: 0.80-0.83
Precision: 0.82-0.85
Recall: 0.80-0.83
```

### Risk Classification:
```
Low Risk (0-0.3): Safe to process
Medium Risk (0.3-0.7): Process with caution
High Risk (0.7-1.0): Block or sanitize
```

## 🔧 Configuration

Edit `config.yaml` to customize:

```yaml
model:
  embedding_model: "distilbert-base-uncased"
  batch_size: 32
  learning_rate: 2e-5
  epochs: 5

risk_thresholds:
  low: 0.3
  medium: 0.7
```

## 🆘 Troubleshooting

### Common Issues:

**Import Error**: Make sure you're in the project root directory
```bash
cd /path/to/Misuse
```

**Dependency Error**: Reinstall requirements
```bash
python quick_setup.py
```

**Memory Error**: Reduce batch size in config.yaml
```yaml
model:
  batch_size: 16  # Instead of 32
```

**CUDA Error**: The system will automatically use CPU if GPU is not available

## 🎯 Next Steps

After completing the project:

1. **Review Results**: Check `data/models/evaluation/` for detailed reports
2. **Explore Code**: Look at the source files in `src/`
3. **Customize**: Modify `config.yaml` for your needs
4. **Phase 4**: Ready for API development

## 📞 Need Help?

- Check the logs in `logs/app.log`
- Review error messages in the console output
- Read the detailed guides: `PHASE1_GUIDE.md`, `PHASE2_GUIDE.md`, `PHASE3_GUIDE.md`

---

**You're ready to start building your AI misuse detection system! 🎉** 