"""
Simple Balanced Model Training Script
Trains the model on balanced dataset with class weighting and focal loss.
"""
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader
import pandas as pd
import numpy as np
import json
import os
from typing import Dict, Any
from src.models.toxicity_classifier import ToxicityClassifier, ToxicityDataset
from src.models.embedding_generator import EmbeddingGenerator
from src.utils.config import config
from src.utils.logger import app_logger

class FocalLoss(nn.Module):
    """Focal Loss for handling class imbalance."""
    
    def __init__(self, alpha=1, gamma=2, reduction='mean'):
        super(FocalLoss, self).__init__()
        self.alpha = alpha
        self.gamma = gamma
        self.reduction = reduction
    
    def forward(self, inputs, targets):
        ce_loss = nn.functional.cross_entropy(inputs, targets, reduction='none')
        pt = torch.exp(-ce_loss)
        focal_loss = self.alpha * (1 - pt) ** self.gamma * ce_loss
        
        if self.reduction == 'mean':
            return focal_loss.mean()
        elif self.reduction == 'sum':
            return focal_loss.sum()
        else:
            return focal_loss

def train_simple_balanced_model():
    """Train the model on balanced dataset."""
    app_logger.info("Starting simple balanced model training...")
    
    # Check if balanced dataset exists
    if not os.path.exists('data/processed/train_balanced_fixed.csv'):
        app_logger.error("Balanced dataset not found. Please run balance_dataset.py and fix_dataset_labels.py first.")
        return
    
    # Load balanced dataset stats
    with open('data/processed/balanced_dataset_stats.json', 'r') as f:
        stats = json.load(f)
    
    app_logger.info(f"Balanced dataset stats: {stats['class_distribution']}")
    
    # Initialize embedding generator
    embedding_generator = EmbeddingGenerator()
    
    # Load balanced datasets with fixed labels
    train_df = pd.read_csv('data/processed/train_balanced_fixed.csv')
    val_df = pd.read_csv('data/processed/val_balanced_fixed.csv')
    test_df = pd.read_csv('data/processed/test_balanced_fixed.csv')
    
    # Initialize model directly with simpler architecture (no BatchNorm1d)
    input_dim = 384  # all-MiniLM-L6-v2 embedding dimension
    num_classes = 3
    
    # Create a simpler model without BatchNorm1d
    class SimpleToxicityClassifier(nn.Module):
        def __init__(self, input_dim, num_classes, dropout_rate=0.3):
            super(SimpleToxicityClassifier, self).__init__()
            
            self.classifier = nn.Sequential(
                nn.Linear(input_dim, 512),
                nn.ReLU(),
                nn.Dropout(dropout_rate),
                nn.Linear(512, 256),
                nn.ReLU(),
                nn.Dropout(dropout_rate),
                nn.Linear(256, 128),
                nn.ReLU(),
                nn.Dropout(dropout_rate),
                nn.Linear(128, num_classes)
            )
        
        def forward(self, x):
            return self.classifier(x)
    
    model = SimpleToxicityClassifier(
        input_dim=input_dim,
        num_classes=num_classes,
        dropout_rate=0.3
    )
    
    # Set device
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    model = model.to(device)
    
    # Initialize loss function (Focal Loss)
    criterion = FocalLoss(alpha=1, gamma=2)
    
    # Initialize optimizer
    learning_rate = config.get('training.learning_rate', 0.001)
    optimizer = optim.Adam(model.parameters(), lr=learning_rate)
    
    # Learning rate scheduler
    scheduler = optim.lr_scheduler.ReduceLROnPlateau(
        optimizer, mode='min', factor=0.5, patience=3
    )
    
    app_logger.info(f"Model initialized on device: {device}")
    app_logger.info(f"Input dimension: {input_dim}, Num classes: {num_classes}")
    
    # Prepare data
    app_logger.info("Preparing data...")
    
    # Generate embeddings for all datasets
    batch_size = 64  # Increased batch size to avoid single-sample batches
    
    train_embeddings = embedding_generator.generate_embeddings_batch(
        train_df['processed_text'].tolist(), batch_size=batch_size
    )
    val_embeddings = embedding_generator.generate_embeddings_batch(
        val_df['processed_text'].tolist(), batch_size=batch_size
    )
    test_embeddings = embedding_generator.generate_embeddings_batch(
        test_df['processed_text'].tolist(), batch_size=batch_size
    )
    
    # Create datasets
    train_dataset = ToxicityDataset(
        train_df['processed_text'].tolist(),
        train_df['label'].tolist(),
        train_embeddings
    )
    val_dataset = ToxicityDataset(
        val_df['processed_text'].tolist(),
        val_df['label'].tolist(),
        val_embeddings
    )
    test_dataset = ToxicityDataset(
        test_df['processed_text'].tolist(),
        test_df['label'].tolist(),
        test_embeddings
    )
    
    # Create data loaders
    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=batch_size, shuffle=False)
    test_loader = DataLoader(test_dataset, batch_size=batch_size, shuffle=False)
    
    app_logger.info(f"Training on {len(train_dataset)} samples")
    app_logger.info(f"Validating on {len(val_dataset)} samples")
    app_logger.info(f"Testing on {len(test_dataset)} samples")
    
    # Training parameters
    epochs = config.get('training.epochs', 10)  # Reduced for faster training
    
    # Training loop
    best_val_loss = float('inf')
    best_model_path = 'data/models/best_balanced_toxicity_classifier.pth'
    
    for epoch in range(epochs):
        # Train
        model.train()
        total_loss = 0
        correct = 0
        total = 0
        
        for batch_idx, (embeddings, labels) in enumerate(train_loader):
            embeddings = embeddings.to(device)
            labels = labels.to(device)
            
            optimizer.zero_grad()
            outputs = model(embeddings)
            
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()
            
            total_loss += loss.item()
            _, predicted = torch.max(outputs.data, 1)
            total += labels.size(0)
            correct += (predicted == labels).sum().item()
            
            if batch_idx % 100 == 0:
                app_logger.info(f'Epoch: {epoch+1}, Batch: {batch_idx}, Loss: {loss.item():.4f}, '
                              f'Accuracy: {100 * correct / total:.2f}%')
        
        train_loss = total_loss / len(train_loader)
        train_acc = 100 * correct / total
        
        # Validate
        model.eval()
        val_loss = 0
        correct = 0
        total = 0
        all_predictions = []
        all_labels = []
        
        with torch.no_grad():
            for embeddings, labels in val_loader:
                embeddings = embeddings.to(device)
                labels = labels.to(device)
                
                outputs = model(embeddings)
                loss = criterion(outputs, labels)
                
                val_loss += loss.item()
                _, predicted = torch.max(outputs.data, 1)
                total += labels.size(0)
                correct += (predicted == labels).sum().item()
                
                all_predictions.extend(predicted.cpu().numpy())
                all_labels.extend(labels.cpu().numpy())
        
        val_loss = val_loss / len(val_loader)
        val_acc = 100 * correct / total
        
        # Learning rate scheduling
        scheduler.step(val_loss)
        
        # Log metrics
        app_logger.info(f'Epoch {epoch+1}/{epochs}:')
        app_logger.info(f'  Train Loss: {train_loss:.4f}, Train Acc: {train_acc:.2f}%')
        app_logger.info(f'  Val Loss: {val_loss:.4f}, Val Acc: {val_acc:.2f}%')
        
        # Save best model
        if val_loss < best_val_loss:
            best_val_loss = val_loss
            torch.save(model.state_dict(), best_model_path)
            app_logger.info(f'  New best model saved!')
    
    # Final evaluation on test set
    app_logger.info("Final evaluation on test set...")
    model.eval()
    test_loss = 0
    correct = 0
    total = 0
    all_predictions = []
    all_labels = []
    
    with torch.no_grad():
        for embeddings, labels in test_loader:
            embeddings = embeddings.to(device)
            labels = labels.to(device)
            
            outputs = model(embeddings)
            loss = criterion(outputs, labels)
            
            test_loss += loss.item()
            _, predicted = torch.max(outputs.data, 1)
            total += labels.size(0)
            correct += (predicted == labels).sum().item()
            
            all_predictions.extend(predicted.cpu().numpy())
            all_labels.extend(labels.cpu().numpy())
    
    test_loss = test_loss / len(test_loader)
    test_acc = 100 * correct / total
    
    # Calculate per-class metrics
    from sklearn.metrics import precision_recall_fscore_support, confusion_matrix
    
    precision, recall, f1, support = precision_recall_fscore_support(
        all_labels, all_predictions, average=None, labels=[0, 1, 2]
    )
    
    conf_matrix = confusion_matrix(all_labels, all_predictions, labels=[0, 1, 2])
    
         class_metrics = {
         'low_risk': {
             'precision': float(precision[0]),
             'recall': float(recall[0]),
             'f1': float(f1[0]),
             'support': int(support[0])
         },
         'medium_risk': {
             'precision': float(precision[1]),
             'recall': float(recall[1]),
             'f1': float(f1[1]),
             'support': int(support[1])
         },
         'high_risk': {
             'precision': float(precision[2]),
             'recall': float(recall[2]),
             'f1': float(f1[2]),
             'support': int(support[2])
         },
         'confusion_matrix': conf_matrix.tolist()
     }
    
    # Save final results
    results = {
        'final_test_metrics': {
            'loss': test_loss,
            'accuracy': test_acc,
            'class_metrics': class_metrics
        },
        'training_config': {
            'epochs': epochs,
            'learning_rate': learning_rate,
            'batch_size': batch_size,
            'use_focal_loss': True
        },
        'dataset_info': stats
    }
    
    with open('data/models/results/balanced_model_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    app_logger.info(f"Training completed!")
    app_logger.info(f"Final test accuracy: {test_acc:.2f}%")
    app_logger.info(f"Best model saved to: {best_model_path}")
    
    # Log per-class metrics
    for risk_level, metrics in class_metrics.items():
        if risk_level != 'confusion_matrix':
            app_logger.info(f'{risk_level}: P={metrics["precision"]:.3f}, '
                          f'R={metrics["recall"]:.3f}, F1={metrics["f1"]:.3f}')
    
    return results

if __name__ == "__main__":
    train_simple_balanced_model()
