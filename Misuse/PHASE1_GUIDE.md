# Phase 1: Project Setup and Data Preparation - Complete Guide

## What We've Built

### 1. Project Structure
```
Misuse/
├── data/                   # Datasets and data processing
│   ├── raw/               # Raw datasets
│   ├── processed/         # Processed datasets
│   └── models/           # Saved models
├── src/                   # Source code
│   ├── preprocessing/     # Text preprocessing modules
│   ├── models/           # ML models and classifiers (Phase 2)
│   ├── api/              # API endpoints (Phase 4)
│   └── utils/            # Utility functions
├── notebooks/            # Jupyter notebooks for exploration
├── tests/               # Unit tests
├── requirements.txt     # Python dependencies
├── config.yaml         # Configuration file
├── main.py             # Main application entry point (Phase 5)
├── test_phase1.py      # Phase 1 test script
└── PHASE1_GUIDE.md     # This guide
```

### 2. Core Components Implemented

#### A. Configuration Management (`src/utils/config.py`)
- **Purpose**: Centralized configuration management using YAML
- **What it does**: Loads settings for model parameters, API config, risk thresholds
- **Key features**: 
  - Dot notation access (e.g., `config.get('model.max_length')`)
  - Default values for missing config
  - Path management for data and models

#### B. Logging System (`src/utils/logger.py`)
- **Purpose**: Consistent logging throughout the application
- **What it does**: 
  - Console and file logging
  - Configurable log levels
  - Rotating log files
- **Usage**: `app_logger.info("Message")`, `app_logger.error("Error")`

#### C. Text Preprocessor (`src/preprocessing/text_preprocessor.py`)
- **Purpose**: Clean and normalize text for ML processing
- **What it does**:
  - Text cleaning (lowercase, emoji removal, whitespace normalization)
  - Tokenization (splitting text into words)
  - Stop word removal (removing common words like "the", "is", "at")
  - Stemming/Lemmatization (reducing words to root form)
  - Feature extraction (text statistics)
- **Key methods**:
  - `preprocess_text()`: Complete preprocessing pipeline
  - `extract_features()`: Extract text statistics
  - `batch_preprocess()`: Process multiple texts efficiently

#### D. Rule-Based Checker (`src/preprocessing/rule_checker.py`)
- **Purpose**: Detect misuse patterns using rules and regex
- **What it detects**:
  - **PII (Personal Identifiable Information)**: Emails, phone numbers, SSNs, credit cards
  - **Jailbreak Patterns**: Attempts to bypass AI safety measures
  - **Profanity**: Offensive language detection
  - **Suspicious Patterns**: Excessive repetition, all caps, excessive punctuation
- **Key methods**:
  - `check_all_rules()`: Run all checks and calculate risk score
  - `get_risk_summary()`: Human-readable risk summary

#### E. Data Preparation (`src/preprocessing/prepare_data.py`)
- **Purpose**: Download, process, and prepare datasets for training
- **What it does**:
  - Downloads Jigsaw Toxic Comment dataset (real data)
  - Creates synthetic dataset (for development/testing)
  - Preprocesses text using our preprocessor
  - Splits data into train/validation/test sets
  - Saves processed datasets and statistics

## How to Use Phase 1

### Step 1: Install Dependencies
```bash
pip install -r requirements.txt
```

### Step 2: Test Phase 1 Components
```bash
python test_phase1.py
```

This will test:
- Text preprocessing with various input types
- Rule-based checking with different risk levels
- Data preparation pipeline

### Step 3: Prepare Data
```bash
python src/preprocessing/prepare_data.py
```

This will:
- Download/create datasets
- Preprocess all text
- Split into train/val/test sets
- Save to `data/processed/` directory

## Understanding the NLP Concepts

### 1. Text Preprocessing
**Why we do it**: Raw text contains noise that can confuse ML models.

**Steps**:
1. **Cleaning**: Remove emojis, normalize whitespace, convert to lowercase
2. **Tokenization**: Split text into individual words/tokens
3. **Stop Word Removal**: Remove common words that don't add meaning
4. **Stemming/Lemmatization**: Reduce words to root form (e.g., "running" → "run")

**Example**:
```
Input: "Hello, how are you today? 😊"
After cleaning: "hello how are you today"
After stop word removal: "hello today"
After lemmatization: "hello today"
```

### 2. Rule-Based Detection
**Why we use it**: Fast, interpretable detection of known patterns.

**Types of Rules**:
- **Regex Patterns**: For structured data like emails, phone numbers
- **Keyword Lists**: For profanity, jailbreak attempts
- **Statistical Patterns**: For excessive repetition, all caps

**Example**:
```
Input: "My email is john@example.com"
Rule Match: PII_EMAIL detected with confidence 0.9
Risk Level: HIGH
```

### 3. Risk Scoring
**How it works**: Combine multiple rule matches into a single risk score.

**Formula**: 
```
Risk Score = Σ(confidence × severity_weight) / normalization_factor
```

**Risk Levels**:
- **Low (0-0.3)**: Safe to process normally
- **Medium (0.3-0.7)**: Process with caution, flag for review
- **High (0.7-1.0)**: Block or heavily sanitize

## Configuration Explained

### Key Settings in `config.yaml`:

```yaml
model:
  max_length: 512          # Maximum text length for processing
  lowercase: true          # Convert text to lowercase
  remove_stopwords: true   # Remove common words
  remove_punctuation: true # Remove punctuation marks

risk_thresholds:
  low: 0.3                 # Threshold for low risk
  medium: 0.7              # Threshold for medium risk

patterns:
  email: r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
  phone: r'\b\d{3}[-.]?\d{3}[-.]?\d{4}\b'
```

## Testing Your Understanding

### Exercise 1: Test Different Text Types
Try running the test script with your own text examples:

```python
# Add these to test_phase1.py
test_texts = [
    "Your custom text here",
    "Another example with different patterns"
]
```

### Exercise 2: Modify Risk Thresholds
Change the thresholds in `config.yaml` and see how it affects risk classification.

### Exercise 3: Add Custom Rules
Add new patterns to the rule checker for specific use cases.

## Common Issues and Solutions

### Issue 1: NLTK Data Not Found
**Error**: `LookupError: Resource punkt not found`
**Solution**: The script automatically downloads NLTK data, but if it fails:
```python
import nltk
nltk.download('punkt')
nltk.download('stopwords')
nltk.download('wordnet')
```

### Issue 2: Import Errors
**Error**: `ModuleNotFoundError: No module named 'src'`
**Solution**: Make sure you're running from the project root directory.

### Issue 3: Dataset Download Fails
**Solution**: The system will automatically fall back to synthetic data for development.

## Next Steps: Phase 2

Phase 2 will focus on **ML Model Development**:

1. **Embedding Generation**: Convert text to numerical vectors using BERT/DistilBERT
2. **Toxicity Classifier**: Train a neural network to classify text risk levels
3. **Model Training Pipeline**: Complete training and evaluation system
4. **Model Persistence**: Save and load trained models

### What You'll Learn in Phase 2:
- **Word Embeddings**: How text becomes numbers for ML
- **Neural Networks**: Building and training classification models
- **Model Evaluation**: Measuring model performance
- **Transfer Learning**: Using pre-trained models like BERT

## Files Created in Phase 1

1. **`src/utils/config.py`** - Configuration management
2. **`src/utils/logger.py`** - Logging system
3. **`src/preprocessing/text_preprocessor.py`** - Text preprocessing
4. **`src/preprocessing/rule_checker.py`** - Rule-based detection
5. **`src/preprocessing/prepare_data.py`** - Data preparation
6. **`test_phase1.py`** - Phase 1 testing
7. **`config.yaml`** - Configuration file
8. **`requirements.txt`** - Dependencies

## Key Takeaways

1. **Text preprocessing is crucial** for ML models to work effectively
2. **Rule-based detection** provides fast, interpretable results
3. **Risk scoring** combines multiple signals into actionable decisions
4. **Configuration management** makes the system flexible and maintainable
5. **Logging** helps with debugging and monitoring

You're now ready to proceed to **Phase 2: ML Model Development**! 🚀 