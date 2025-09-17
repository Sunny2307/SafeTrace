"""
Balanced Model Training Script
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
from src.models.toxicity_classifier import ToxicityClassifierTrainer, ToxicityDataset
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

class BalancedToxicityClassifierTrainer(ToxicityClassifierTrainer):
    """Enhanced trainer with class weighting and focal loss."""
    
    def __init__(self, embedding_generator, use_focal_loss=True, class_weights=None):
        super().__init__(embedding_generator)
        self.use_focal_loss = use_focal_loss
        self.class_weights = class_weights or {0: 1.0, 1: 3.0, 2: 10.0}  # Higher weights for minority classes
        
        # Don't set criterion here, it will be set after model initialization
        app_logger.info(f"Balanced trainer initialized with focal_loss={use_focal_loss}, class_weights={class_weights}")
    
    def initialize_model(self, input_dim):
        """Override to set up balanced loss function."""
        app_logger.info(f"Initializing balanced model with input_dim={input_dim}")
        super().initialize_model(input_dim)
        
        # Set up the appropriate loss function
        if self.use_focal_loss:
            self.criterion = FocalLoss(alpha=1, gamma=2)
        else:
            # Use weighted cross-entropy
            weights = torch.tensor([self.class_weights[i] for i in range(3)], dtype=torch.float32)
            self.criterion = nn.CrossEntropyLoss(weight=weights)
        
        app_logger.info("Balanced model initialized with appropriate loss function")
    
    def train_epoch(self, train_loader, epoch):
        """Train for one epoch with balanced loss."""
        self.model.train()
        total_loss = 0
        correct = 0
        total = 0
        
        for batch_idx, (embeddings, labels) in enumerate(train_loader):
            embeddings = embeddings.to(self.device)
            labels = labels.to(self.device)
            
            self.optimizer.zero_grad()
            outputs = self.model(embeddings)
            
            loss = self.criterion(outputs, labels)
            loss.backward()
            self.optimizer.step()
            
            total_loss += loss.item()
            _, predicted = torch.max(outputs.data, 1)
            total += labels.size(0)
            correct += (predicted == labels).sum().item()
            
            if batch_idx % 100 == 0:
                app_logger.info(f'Epoch: {epoch}, Batch: {batch_idx}, Loss: {loss.item():.4f}, '
                              f'Accuracy: {100 * correct / total:.2f}%')
        
        return total_loss / len(train_loader), 100 * correct / total
    
    def validate(self, val_loader):
        """Validate with balanced metrics."""
        self.model.eval()
        total_loss = 0
        correct = 0
        total = 0
        all_predictions = []
        all_labels = []
        
        with torch.no_grad():
            for embeddings, labels in val_loader:
                embeddings = embeddings.to(self.device)
                labels = labels.to(self.device)
                
                outputs = self.model(embeddings)
                loss = self.criterion(outputs, labels)
                
                total_loss += loss.item()
                _, predicted = torch.max(outputs.data, 1)
                total += labels.size(0)
                correct += (predicted == labels).sum().item()
                
                all_predictions.extend(predicted.cpu().numpy())
                all_labels.extend(labels.cpu().numpy())
        
        accuracy = 100 * correct / total
        
        # Calculate per-class metrics
        class_metrics = self._calculate_class_metrics(all_predictions, all_labels)
        
        return total_loss / len(val_loader), accuracy, class_metrics
    
    def _calculate_class_metrics(self, predictions, labels):
        """Calculate detailed metrics for each class."""
        from sklearn.metrics import precision_recall_fscore_support, confusion_matrix
        
        precision, recall, f1, support = precision_recall_fscore_support(
            labels, predictions, average=None, labels=[0, 1, 2]
        )
        
        conf_matrix = confusion_matrix(labels, predictions, labels=[0, 1, 2])
        
        class_metrics = {
            'low_risk': {
                'precision': precision[0],
                'recall': recall[0],
                'f1': f1[0],
                'support': support[0]
            },
            'medium_risk': {
                'precision': precision[1],
                'recall': recall[1],
                'f1': f1[1],
                'support': support[1]
            },
            'high_risk': {
                'precision': precision[2],
                'recall': recall[2],
                'f1': f1[2],
                'support': support[2]
            },
            'confusion_matrix': conf_matrix.tolist()
        }
        
        return class_metrics

def train_balanced_model():
    """Train the model on balanced dataset."""
    app_logger.info("Starting balanced model training...")
    
    # Check if balanced dataset exists
    if not os.path.exists('data/processed/train_balanced.csv'):
        app_logger.error("Balanced dataset not found. Please run balance_dataset.py first.")
        return
    
    # Load balanced dataset stats
    with open('data/processed/balanced_dataset_stats.json', 'r') as f:
        stats = json.load(f)
    
    app_logger.info(f"Balanced dataset stats: {stats['class_distribution']}")
    
    # Initialize embedding generator
    embedding_generator = EmbeddingGenerator()
    
    # Initialize balanced trainer
    trainer = BalancedToxicityClassifierTrainer(
        embedding_generator=embedding_generator,
        use_focal_loss=True,
        class_weights={0: 1.0, 1: 2.0, 2: 5.0}  # Moderate class weighting
    )
    
    # Ensure model is properly initialized
    if trainer.model is None:
        app_logger.error("Model initialization failed!")
        return
    
    # Load balanced datasets with fixed labels
    train_df = pd.read_csv('data/processed/train_balanced_fixed.csv')
    val_df = pd.read_csv('data/processed/val_balanced_fixed.csv')
    test_df = pd.read_csv('data/processed/test_balanced_fixed.csv')
    
    # Initialize model with proper input dimension (384 for all-MiniLM-L6-v2)
    input_dim = 384
    app_logger.info(f"Input dimension: {input_dim}")
    trainer.initialize_model(input_dim)
    
    # Prepare data using the trainer's method
    train_loader, val_loader, test_loader = trainer.prepare_data(train_df, val_df, test_df)
    
    # Data loaders are already created by prepare_data method
    
    app_logger.info(f"Training on {len(train_loader.dataset)} samples")
    app_logger.info(f"Validating on {len(val_loader.dataset)} samples")
    app_logger.info(f"Testing on {len(test_loader.dataset)} samples")
    
    # Training parameters
    epochs = config.get('training.epochs', 20)
    learning_rate = config.get('training.learning_rate', 0.001)
    
    # Optimizer
    optimizer = optim.Adam(trainer.model.parameters(), lr=learning_rate)
    trainer.optimizer = optimizer
    
    # Learning rate scheduler
    scheduler = optim.lr_scheduler.ReduceLROnPlateau(
        optimizer, mode='min', factor=0.5, patience=3, verbose=True
    )
    
    # Training loop
    best_val_loss = float('inf')
    best_model_path = 'data/models/best_balanced_toxicity_classifier.pth'
    
    for epoch in range(epochs):
        # Train
        train_loss, train_acc = trainer.train_epoch(train_loader, epoch)
        
        # Validate
        val_loss, val_acc, class_metrics = trainer.validate(val_loader)
        
        # Learning rate scheduling
        scheduler.step(val_loss)
        
        # Log metrics
        app_logger.info(f'Epoch {epoch+1}/{epochs}:')
        app_logger.info(f'  Train Loss: {train_loss:.4f}, Train Acc: {train_acc:.2f}%')
        app_logger.info(f'  Val Loss: {val_loss:.4f}, Val Acc: {val_acc:.2f}%')
        
        # Log per-class metrics
        for risk_level, metrics in class_metrics.items():
            if risk_level != 'confusion_matrix':
                app_logger.info(f'  {risk_level}: P={metrics["precision"]:.3f}, '
                              f'R={metrics["recall"]:.3f}, F1={metrics["f1"]:.3f}')
        
        # Save best model
        if val_loss < best_val_loss:
            best_val_loss = val_loss
            trainer.save_model(best_model_path)
            app_logger.info(f'  New best model saved!')
    
    # Final evaluation on test set
    app_logger.info("Final evaluation on test set...")
    test_loss, test_acc, test_class_metrics = trainer.validate(test_loader)
    
    # Save final results
    results = {
        'final_test_metrics': {
            'loss': test_loss,
            'accuracy': test_acc,
            'class_metrics': test_class_metrics
        },
        'training_config': {
            'epochs': epochs,
            'learning_rate': learning_rate,
            'batch_size': batch_size,
            'use_focal_loss': True,
            'class_weights': trainer.class_weights
        },
        'dataset_info': stats
    }
    
    with open('data/models/results/balanced_model_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    app_logger.info(f"Training completed!")
    app_logger.info(f"Final test accuracy: {test_acc:.2f}%")
    app_logger.info(f"Best model saved to: {best_model_path}")
    
    return results

if __name__ == "__main__":
    train_balanced_model()
