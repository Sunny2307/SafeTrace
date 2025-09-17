# Phase 2: ML Model Development - Complete Guide

## 🎯 What We've Built in Phase 2

### **Core ML Components:**

1. **🔤 Embedding Generator** (`src/models/embedding_generator.py`)
   - Converts text to numerical vectors using transformer models
   - Supports BERT, DistilBERT, RoBERTa, and other models
   - Batch processing for efficiency

2. **🧠 Toxicity Classifier** (`src/models/toxicity_classifier.py`)
   - Neural network for risk level classification
   - Multi-layer architecture with dropout and batch normalization
   - Training, validation, and evaluation pipeline

3. **🚀 Model Trainer** (`src/models/train_classifier.py`)
   - Complete training orchestration
   - Data loading, model training, evaluation
   - Results visualization and saving

## 🧠 Understanding the ML Concepts

### **1. Word Embeddings**

**What are embeddings?**
- Text → Numbers: Convert words/sentences to numerical vectors
- Semantic meaning: Similar words have similar vectors
- Fixed dimensions: All texts become same-length vectors

**Example:**
```
Text: "Hello, how are you?"
Embedding: [0.1, -0.3, 0.8, 0.2, -0.5, ...] (768 dimensions)
```

**Why we use them:**
- Neural networks can't process text directly
- Embeddings capture meaning and context
- Enable mathematical operations on text

### **2. Transformer Models (BERT)**

**What is BERT?**
- **B**idirectional **E**ncoder **R**epresentations from **T**ransformers
- Pre-trained on massive text data
- Understands context and relationships

**How it works:**
1. **Tokenization**: Split text into tokens
2. **Embedding**: Convert tokens to vectors
3. **Attention**: Focus on relevant parts
4. **Output**: Contextual representations

**Example:**
```
Input: "The bank by the river"
Tokens: ["the", "bank", "by", "the", "river"]
Context: "bank" means financial institution, not river bank
```

### **3. Neural Network Architecture**

**Our Classifier Structure:**
```
Input (768) → Hidden (512) → Hidden (256) → Hidden (128) → Output (3)
     ↓           ↓           ↓           ↓           ↓
  Embedding   ReLU +     ReLU +     ReLU +     Softmax
              Dropout    Dropout    Dropout
              BatchNorm  BatchNorm  BatchNorm
```

**Components Explained:**
- **Linear Layers**: Transform dimensions
- **ReLU**: Activation function (max(0, x))
- **Dropout**: Prevent overfitting (randomly disable neurons)
- **BatchNorm**: Normalize activations for stable training
- **Softmax**: Convert to probabilities

### **4. Training Process**

**The Training Loop:**
1. **Forward Pass**: Text → Embedding → Prediction
2. **Loss Calculation**: Compare prediction with true label
3. **Backward Pass**: Calculate gradients
4. **Update Weights**: Improve model

**Loss Function:**
```python
CrossEntropyLoss = -log(probability_of_correct_class)
```

**Optimizer:**
```python
AdamW: Adaptive learning rate optimization
```

## 🔧 How to Use Phase 2

### **Step 1: Test Phase 2 Components**
```bash
python test_phase2.py
```

This will test:
- Embedding generation with different texts
- Neural network architecture
- Integration between components
- Synthetic training pipeline

### **Step 2: Prepare Data (if not done)**
```bash
python src/preprocessing/prepare_data.py
```

### **Step 3: Train the Model**
```bash
python src/models/train_classifier.py
```

This will:
- Load processed datasets
- Generate embeddings for all texts
- Train the neural network
- Evaluate performance
- Save model and results

## 📊 Understanding the Output

### **Training Progress:**
```
Epoch 1/5
Training: 100%|██████████| 50/50 [00:30<00:00]
Train Loss: 0.8234, Train Acc: 45.67%
Validating: 100%|██████████| 10/10 [00:05<00:00]
Val Loss: 0.7654, Val Acc: 52.34%
```

### **Evaluation Results:**
```
Test accuracy: 0.7845

Classification Report:
              precision    recall  f1-score   support

           0       0.85      0.90      0.87       150
           1       0.72      0.68      0.70       100
           2       0.78      0.75      0.76        50

    accuracy                           0.78       300
   macro avg       0.78      0.78      0.78       300
weighted avg       0.80      0.78      0.79       300
```

### **Confusion Matrix:**
```
Predicted    Low  Medium  High
Actual
Low          135    10     5
Medium        15    68    17
High           3    10    37
```

## 🎛️ Configuration Options

### **Model Configuration in `config.yaml`:**

```yaml
model:
  embedding_model: "distilbert-base-uncased"  # BERT variant
  max_length: 512                            # Max text length
  batch_size: 32                             # Training batch size
  learning_rate: 2e-5                        # Learning rate
  epochs: 5                                  # Training epochs
  num_classes: 3                             # Risk levels
```

### **Available Models:**
- `distilbert-base-uncased`: Fast, good performance
- `bert-base-uncased`: Standard BERT
- `roberta-base`: RoBERTa model
- `albert-base-v2`: Lightweight ALBERT

## 📈 Performance Optimization

### **1. Model Architecture Tuning:**
```python
# Adjust hidden layers
hidden_dims = [512, 256, 128]  # More layers = more capacity

# Adjust dropout
dropout_rate = 0.3  # Higher = more regularization
```

### **2. Training Parameters:**
```python
# Learning rate
learning_rate = 2e-5  # Lower = slower but more stable

# Batch size
batch_size = 32  # Larger = faster but more memory

# Epochs
epochs = 5  # More = longer training, risk of overfitting
```

### **3. Data Augmentation:**
```python
# Add more training data
# Use different preprocessing strategies
# Balance class distribution
```

## 🔍 Model Interpretation

### **Understanding Predictions:**

**Low Risk (0):**
- Normal, safe text
- No concerning patterns
- High confidence in safety

**Medium Risk (1):**
- Some concerning elements
- Moderate confidence
- May need review

**High Risk (2):**
- Clear misuse patterns
- High confidence in risk
- Should be blocked/reviewed

### **Feature Importance:**
- **Embedding dimensions**: Capture semantic meaning
- **Text features**: Length, punctuation, case
- **Rule matches**: PII, profanity, jailbreak patterns

## 🚨 Common Issues and Solutions

### **Issue 1: Out of Memory**
**Error**: `CUDA out of memory`
**Solutions**:
```python
# Reduce batch size
batch_size = 16  # Instead of 32

# Use smaller model
model_name = "distilbert-base-uncased"  # Instead of bert-base
```

### **Issue 2: Slow Training**
**Solutions**:
```python
# Use GPU if available
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')

# Increase batch size
batch_size = 64  # If memory allows

# Use smaller model
model_name = "distilbert-base-uncased"
```

### **Issue 3: Poor Performance**
**Solutions**:
```python
# More training data
# Adjust learning rate
# Try different model architecture
# Check data quality
```

## 📁 Files Created in Phase 2

1. **`src/models/embedding_generator.py`** - Text to vector conversion
2. **`src/models/toxicity_classifier.py`** - Neural network classifier
3. **`src/models/train_classifier.py`** - Training pipeline
4. **`test_phase2.py`** - Phase 2 testing
5. **`data/models/`** - Saved models and results

## 🎯 Next Steps: Phase 3

**Phase 3 will focus on Model Evaluation and Optimization:**

1. **Hyperparameter Tuning**: Find optimal model settings
2. **Model Comparison**: Test different architectures
3. **Performance Analysis**: Detailed evaluation metrics
4. **Model Deployment**: Prepare for production use

### **What You'll Learn in Phase 3:**
- **Hyperparameter Optimization**: Grid search, random search
- **Model Selection**: Compare different approaches
- **Cross-Validation**: Robust evaluation
- **Production Readiness**: Model serving and monitoring

## 🏆 Key Achievements

### **What You've Accomplished:**
- ✅ **Text Embedding**: Convert text to numerical vectors
- ✅ **Neural Network**: Build and train classification model
- ✅ **Training Pipeline**: Complete ML training workflow
- ✅ **Model Evaluation**: Performance metrics and visualization
- ✅ **Model Persistence**: Save and load trained models

### **Technical Skills Gained:**
- **PyTorch**: Deep learning framework
- **Transformers**: State-of-the-art NLP models
- **Neural Networks**: Architecture design and training
- **ML Pipelines**: End-to-end model development
- **Model Evaluation**: Performance assessment

## 🎉 Congratulations!

You've successfully completed **Phase 2** of the AI Misuse Detection System! You now have:

- ✅ A complete ML training pipeline
- ✅ Text embedding generation using BERT
- ✅ Neural network classifier for risk detection
- ✅ Model training and evaluation system
- ✅ Comprehensive testing and documentation

**You're ready to proceed to Phase 3: Model Evaluation and Optimization!** 🚀

---

**Ready to optimize and deploy your ML model? Let's move to Phase 3!** 🎯 