"""
Toxicity classifier using neural networks for risk level classification.
"""
import torch
import torch.nn as nn
import torch.optim as optim
import torch.nn.functional as F
from torch.utils.data import Dataset, DataLoader
import numpy as np
import pandas as pd
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score
from sklearn.model_selection import train_test_split
from typing import List, Dict, Any, Tuple, Optional
import matplotlib.pyplot as plt
import seaborn as sns
from tqdm import tqdm
import os
import pickle
from src.utils.config import config
from src.utils.logger import app_logger
from src.models.embedding_generator import EmbeddingGenerator, FeatureExtractor


class ToxicityDataset(Dataset):
    """
    Custom dataset for toxicity classification.
    """
    
    def __init__(self, texts: List[str], labels: List[int], embeddings: np.ndarray = None):
        """
        Initialize the dataset.
        
        Args:
            texts: List of input texts
            labels: List of labels (0=low, 1=medium, 2=high)
            embeddings: Pre-computed embeddings (optional)
        """
        self.texts = texts
        self.labels = labels
        self.embeddings = embeddings
        
    def __len__(self):
        return len(self.texts)
    
    def __getitem__(self, idx):
        if self.embeddings is not None:
            # Use pre-computed embeddings
            features = torch.FloatTensor(self.embeddings[idx])
        else:
            # Placeholder for text (will be processed by embedding generator)
            features = torch.FloatTensor([0])  # Placeholder
        
        label = torch.LongTensor([self.labels[idx]])[0]
        
        return features, label


class ToxicityClassifier(nn.Module):
    """
    Neural network classifier for toxicity detection.
    
    Architecture:
    - Input layer: Embedding dimension
    - Hidden layers: Fully connected with dropout
    - Output layer: Number of classes (3: low, medium, high)
    """
    
    def __init__(self, input_dim: int, hidden_dims: List[int] = None, num_classes: int = 3, dropout_rate: float = 0.3):
        """
        Initialize the classifier.
        
        Args:
            input_dim: Input dimension (embedding dimension)
            hidden_dims: List of hidden layer dimensions
            num_classes: Number of output classes
            dropout_rate: Dropout rate for regularization
        """
        super(ToxicityClassifier, self).__init__()
        
        self.input_dim = input_dim
        self.hidden_dims = hidden_dims or [512, 256, 128]
        self.num_classes = num_classes
        self.dropout_rate = dropout_rate
        
        # Build layers
        layers = []
        prev_dim = input_dim
        
        for hidden_dim in self.hidden_dims:
            layers.extend([
                nn.Linear(prev_dim, hidden_dim),
                nn.ReLU(),
                nn.Dropout(dropout_rate),
                nn.BatchNorm1d(hidden_dim)
            ])
            prev_dim = hidden_dim
        
        # Output layer
        layers.append(nn.Linear(prev_dim, num_classes))
        
        self.classifier = nn.Sequential(*layers)
        
        app_logger.info(f"ToxicityClassifier initialized with input_dim={input_dim}, hidden_dims={self.hidden_dims}")
    
    def forward(self, x):
        """
        Forward pass through the network.
        
        Args:
            x: Input features
            
        Returns:
            Logits for each class
        """
        return self.classifier(x)


class ToxicityClassifierTrainer:
    """
    Trainer class for the toxicity classifier.
    
    Handles:
    - Model training
    - Validation
    - Model evaluation
    - Saving/loading models
    """
    
    def __init__(self, embedding_generator: EmbeddingGenerator, model_config: Dict[str, Any] = None):
        """
        Initialize the trainer.
        
        Args:
            embedding_generator: Embedding generator for text processing
            model_config: Model configuration dictionary
        """
        self.embedding_generator = embedding_generator
        self.feature_extractor = FeatureExtractor(embedding_generator)
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        
        # Load configuration
        self.config = model_config or {}
        # Ensure correct types (YAML scientific notation may parse as string)
        self.batch_size = int(self.config.get('batch_size', config.get('model.batch_size', 32)))
        lr_val = self.config.get('learning_rate', config.get('model.learning_rate', 2e-5))
        try:
            self.learning_rate = float(lr_val)
        except Exception:
            self.learning_rate = 2e-5
        self.epochs = int(self.config.get('epochs', config.get('model.epochs', 5)))
        self.num_classes = int(self.config.get('num_classes', config.get('model.num_classes', 3)))
        
        # Initialize model
        self.model = None
        self.optimizer = None
        self.criterion = None
        
        app_logger.info(f"ToxicityClassifierTrainer initialized on device: {self.device}")
    
    def prepare_data(self, train_df: pd.DataFrame, val_df: pd.DataFrame, test_df: pd.DataFrame) -> Tuple[DataLoader, DataLoader, DataLoader]:
        """
        Prepare data loaders for training.
        
        Args:
            train_df: Training dataframe
            val_df: Validation dataframe
            test_df: Test dataframe
            
        Returns:
            Tuple of train, validation, and test data loaders
        """
        app_logger.info("Preparing data loaders...")
        
        # Generate embeddings for all datasets
        train_embeddings = self.embedding_generator.generate_embeddings_batch(
            train_df['processed_text'].tolist(), batch_size=self.batch_size
        )
        val_embeddings = self.embedding_generator.generate_embeddings_batch(
            val_df['processed_text'].tolist(), batch_size=self.batch_size
        )
        test_embeddings = self.embedding_generator.generate_embeddings_batch(
            test_df['processed_text'].tolist(), batch_size=self.batch_size
        )
        
        # Create datasets
        train_dataset = ToxicityDataset(
            train_df['processed_text'].tolist(),
            train_df['risk_level'].tolist(),
            train_embeddings
        )
        val_dataset = ToxicityDataset(
            val_df['processed_text'].tolist(),
            val_df['risk_level'].tolist(),
            val_embeddings
        )
        test_dataset = ToxicityDataset(
            test_df['processed_text'].tolist(),
            test_df['risk_level'].tolist(),
            test_embeddings
        )
        
        # Create data loaders
        train_loader = DataLoader(train_dataset, batch_size=self.batch_size, shuffle=True)
        val_loader = DataLoader(val_dataset, batch_size=self.batch_size, shuffle=False)
        test_loader = DataLoader(test_dataset, batch_size=self.batch_size, shuffle=False)
        
        app_logger.info(f"Data loaders created - Train: {len(train_loader)}, Val: {len(val_loader)}, Test: {len(test_loader)}")
        
        return train_loader, val_loader, test_loader
    
    def initialize_model(self, input_dim: int):
        """
        Initialize the model, optimizer, and loss function.
        
        Args:
            input_dim: Input dimension (embedding dimension)
        """
        app_logger.info(f"Initializing model with input_dim={input_dim}")
        
        # Initialize model
        self.model = ToxicityClassifier(
            input_dim=input_dim,
            num_classes=self.num_classes,
            dropout_rate=0.3
        ).to(self.device)
        
        # Initialize optimizer
        self.optimizer = optim.AdamW(self.model.parameters(), lr=self.learning_rate)
        
        # Initialize loss function
        self.criterion = nn.CrossEntropyLoss()
        
        app_logger.info("Model initialized successfully")
    
    def train_epoch(self, train_loader: DataLoader) -> Tuple[float, float]:
        """
        Train for one epoch.
        
        Args:
            train_loader: Training data loader
            
        Returns:
            Tuple of (loss, accuracy)
        """
        self.model.train()
        total_loss = 0.0
        correct = 0
        total = 0
        
        for batch_idx, (data, target) in enumerate(tqdm(train_loader, desc="Training")):
            data, target = data.to(self.device), target.to(self.device)
            
            # Forward pass
            self.optimizer.zero_grad()
            output = self.model(data)
            loss = self.criterion(output, target)
            
            # Backward pass
            loss.backward()
            self.optimizer.step()
            
            # Statistics
            total_loss += loss.item()
            pred = output.argmax(dim=1, keepdim=True)
            correct += pred.eq(target.view_as(pred)).sum().item()
            total += target.size(0)
        
        avg_loss = total_loss / len(train_loader)
        accuracy = 100. * correct / total
        
        return avg_loss, accuracy
    
    def validate_epoch(self, val_loader: DataLoader) -> Tuple[float, float]:
        """
        Validate for one epoch.
        
        Args:
            val_loader: Validation data loader
            
        Returns:
            Tuple of (loss, accuracy)
        """
        self.model.eval()
        total_loss = 0.0
        correct = 0
        total = 0
        
        with torch.no_grad():
            for data, target in tqdm(val_loader, desc="Validating"):
                data, target = data.to(self.device), target.to(self.device)
                
                # Forward pass
                output = self.model(data)
                loss = self.criterion(output, target)
                
                # Statistics
                total_loss += loss.item()
                pred = output.argmax(dim=1, keepdim=True)
                correct += pred.eq(target.view_as(pred)).sum().item()
                total += target.size(0)
        
        avg_loss = total_loss / len(val_loader)
        accuracy = 100. * correct / total
        
        return avg_loss, accuracy
    
    def train(self, train_loader: DataLoader, val_loader: DataLoader) -> Dict[str, List[float]]:
        """
        Train the model.
        
        Args:
            train_loader: Training data loader
            val_loader: Validation data loader
            
        Returns:
            Training history
        """
        app_logger.info(f"Starting training for {self.epochs} epochs")
        
        history = {
            'train_loss': [],
            'train_acc': [],
            'val_loss': [],
            'val_acc': []
        }
        
        best_val_acc = 0.0
        
        for epoch in range(self.epochs):
            app_logger.info(f"Epoch {epoch + 1}/{self.epochs}")
            
            # Train
            train_loss, train_acc = self.train_epoch(train_loader)
            
            # Validate
            val_loss, val_acc = self.validate_epoch(val_loader)
            
            # Record history
            history['train_loss'].append(train_loss)
            history['train_acc'].append(train_acc)
            history['val_loss'].append(val_loss)
            history['val_acc'].append(val_acc)
            
            app_logger.info(f"Train Loss: {train_loss:.4f}, Train Acc: {train_acc:.2f}%")
            app_logger.info(f"Val Loss: {val_loss:.4f}, Val Acc: {val_acc:.2f}%")
            
            # Save best model
            if val_acc > best_val_acc:
                best_val_acc = val_acc
                self.save_model('data/models/best_toxicity_classifier.pth')
                app_logger.info(f"New best model saved with validation accuracy: {val_acc:.2f}%")
        
        app_logger.info(f"Training completed. Best validation accuracy: {best_val_acc:.2f}%")
        
        return history
    
    def evaluate(self, test_loader: DataLoader) -> Dict[str, Any]:
        """
        Evaluate the model on test data.
        
        Args:
            test_loader: Test data loader
            
        Returns:
            Evaluation results
        """
        app_logger.info("Evaluating model on test data...")
        
        self.model.eval()
        all_predictions = []
        all_targets = []
        
        with torch.no_grad():
            for data, target in tqdm(test_loader, desc="Evaluating"):
                data, target = data.to(self.device), target.to(self.device)
                
                # Forward pass
                output = self.model(data)
                predictions = output.argmax(dim=1)
                
                all_predictions.extend(predictions.cpu().numpy())
                all_targets.extend(target.cpu().numpy())
        
        # Calculate metrics
        accuracy = accuracy_score(all_targets, all_predictions)
        classification_rep = classification_report(all_targets, all_predictions, output_dict=True)
        confusion_mat = confusion_matrix(all_targets, all_predictions)
        
        results = {
            'accuracy': accuracy,
            'classification_report': classification_rep,
            'confusion_matrix': confusion_mat,
            'predictions': all_predictions,
            'targets': all_targets
        }
        
        app_logger.info(f"Test accuracy: {accuracy:.4f}")
        
        return results
    
    def predict(self, texts: List[str]) -> Tuple[np.ndarray, np.ndarray]:
        """
        Predict risk levels for new texts.
        
        Args:
            texts: List of input texts
            
        Returns:
            Tuple of (predictions, probabilities)
        """
        app_logger.info(f"Predicting risk levels for {len(texts)} texts")
        
        # Generate embeddings
        embeddings = self.embedding_generator.generate_embeddings_batch(texts)
        
        # Convert to tensor
        data = torch.FloatTensor(embeddings).to(self.device)
        
        # Predict
        self.model.eval()
        with torch.no_grad():
            output = self.model(data)
            probabilities = F.softmax(output, dim=1)
            predictions = output.argmax(dim=1)
        
        return predictions.cpu().numpy(), probabilities.cpu().numpy()
    
    def save_model(self, path: str):
        """
        Save the trained model.
        
        Args:
            path: Path to save the model
        """
        try:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            
            torch.save({
                'model_state_dict': self.model.state_dict(),
                'optimizer_state_dict': self.optimizer.state_dict(),
                'config': self.config,
                'input_dim': self.model.input_dim,
                'num_classes': self.model.num_classes
            }, path)
            
            app_logger.info(f"Model saved to {path}")
            
        except Exception as e:
            app_logger.error(f"Error saving model: {e}")
            raise
    
    def load_model(self, path: str):
        """
        Load a trained model.
        
        Args:
            path: Path to the saved model
        """
        try:
            checkpoint = torch.load(path, map_location=self.device)
            
            # Initialize model with saved config
            input_dim = checkpoint['input_dim']
            num_classes = checkpoint['num_classes']
            
            self.model = ToxicityClassifier(
                input_dim=input_dim,
                num_classes=num_classes
            ).to(self.device)
            
            # Load model state
            self.model.load_state_dict(checkpoint['model_state_dict'])
            
            # Initialize optimizer
            self.optimizer = optim.AdamW(self.model.parameters(), lr=self.learning_rate)
            self.optimizer.load_state_dict(checkpoint['optimizer_state_dict'])
            
            app_logger.info(f"Model loaded from {path}")
            
        except Exception as e:
            app_logger.error(f"Error loading model: {e}")
            raise 