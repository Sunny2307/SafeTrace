"""
Model comparison for toxicity detection.
Compares different model architectures and approaches.
"""
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score, f1_score
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from typing import Dict, List, Any, Tuple
import matplotlib.pyplot as plt
import seaborn as sns
import json
import os
from datetime import datetime
from tqdm import tqdm
from src.utils.config import config
from src.utils.logger import app_logger
from src.models.embedding_generator import EmbeddingGenerator
from src.models.toxicity_classifier import ToxicityClassifier, ToxicityClassifierTrainer


class ModelComparison:
    """
    Compare different models for toxicity detection.
    
    Compares:
    - Neural networks with different architectures
    - Traditional ML models (Random Forest, SVM, etc.)
    - Different embedding models
    - Rule-based vs ML approaches
    """
    
    def __init__(self, embedding_generator: EmbeddingGenerator):
        """
        Initialize the model comparison.
        
        Args:
            embedding_generator: Embedding generator for text processing
        """
        self.embedding_generator = embedding_generator
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        self.results = {}
        
        app_logger.info("ModelComparison initialized")
    
    def define_neural_architectures(self) -> Dict[str, Dict[str, Any]]:
        """
        Define different neural network architectures to compare.
        
        Returns:
            Dictionary of architecture configurations
        """
        architectures = {
            'simple_nn': {
                'hidden_dims': [256, 128],
                'dropout_rate': 0.3,
                'description': 'Simple 2-layer network'
            },
            'deep_nn': {
                'hidden_dims': [512, 256, 128, 64],
                'dropout_rate': 0.3,
                'description': 'Deep 4-layer network'
            },
            'wide_nn': {
                'hidden_dims': [1024, 512],
                'dropout_rate': 0.4,
                'description': 'Wide 2-layer network'
            },
            'regularized_nn': {
                'hidden_dims': [512, 256, 128],
                'dropout_rate': 0.5,
                'description': 'Heavily regularized network'
            },
            'shallow_nn': {
                'hidden_dims': [128],
                'dropout_rate': 0.2,
                'description': 'Shallow 1-layer network'
            }
        }
        
        return architectures
    
    def create_neural_model(self, architecture: Dict[str, Any], input_dim: int) -> ToxicityClassifier:
        """
        Create a neural network model with given architecture.
        
        Args:
            architecture: Architecture configuration
            input_dim: Input dimension
            
        Returns:
            Neural network model
        """
        model = ToxicityClassifier(
            input_dim=input_dim,
            hidden_dims=architecture['hidden_dims'],
            num_classes=3,
            dropout_rate=architecture['dropout_rate']
        ).to(self.device)
        
        return model
    
    def train_neural_model(self, model: nn.Module, train_loader: DataLoader, 
                          val_loader: DataLoader, epochs: int = 5) -> Dict[str, float]:
        """
        Train a neural network model.
        
        Args:
            model: Neural network model
            train_loader: Training data loader
            val_loader: Validation data loader
            epochs: Number of training epochs
            
        Returns:
            Training results
        """
        optimizer = torch.optim.AdamW(model.parameters(), lr=2e-5)
        criterion = nn.CrossEntropyLoss()
        
        best_val_acc = 0.0
        
        for epoch in range(epochs):
            # Training
            model.train()
            train_loss = 0.0
            train_correct = 0
            train_total = 0
            
            for data, target in train_loader:
                data, target = data.to(self.device), target.to(self.device)
                
                optimizer.zero_grad()
                output = model(data)
                loss = criterion(output, target)
                loss.backward()
                optimizer.step()
                
                train_loss += loss.item()
                pred = output.argmax(dim=1, keepdim=True)
                train_correct += pred.eq(target.view_as(pred)).sum().item()
                train_total += target.size(0)
            
            # Validation
            model.eval()
            val_loss = 0.0
            val_correct = 0
            val_total = 0
            
            with torch.no_grad():
                for data, target in val_loader:
                    data, target = data.to(self.device), target.to(self.device)
                    
                    output = model(data)
                    loss = criterion(output, target)
                    
                    val_loss += loss.item()
                    pred = output.argmax(dim=1)
                    val_correct += pred.eq(target).sum().item()
                    val_total += target.size(0)
            
            train_acc = 100. * train_correct / train_total
            val_acc = 100. * val_correct / val_total
            
            if val_acc > best_val_acc:
                best_val_acc = val_acc
        
        return {
            'train_accuracy': train_acc,
            'val_accuracy': best_val_acc,
            'train_loss': train_loss / len(train_loader),
            'val_loss': val_loss / len(val_loader)
        }
    
    def evaluate_neural_model(self, model: nn.Module, test_loader: DataLoader) -> Dict[str, float]:
        """
        Evaluate a neural network model.
        
        Args:
            model: Neural network model
            test_loader: Test data loader
            
        Returns:
            Evaluation metrics
        """
        model.eval()
        all_predictions = []
        all_targets = []
        
        with torch.no_grad():
            for data, target in test_loader:
                data, target = data.to(self.device), target.to(self.device)
                
                output = model(data)
                predictions = output.argmax(dim=1)
                
                all_predictions.extend(predictions.cpu().numpy())
                all_targets.extend(target.cpu().numpy())
        
        # Calculate metrics
        accuracy = accuracy_score(all_targets, all_predictions)
        f1 = f1_score(all_targets, all_predictions, average='weighted')
        precision = precision_score(all_targets, all_predictions, average='weighted')
        recall = recall_score(all_targets, all_predictions, average='weighted')
        
        return {
            'accuracy': accuracy,
            'f1_score': f1,
            'precision': precision,
            'recall': recall,
            'predictions': all_predictions,
            'targets': all_targets
        }
    
    def train_traditional_ml(self, X_train: np.ndarray, y_train: np.ndarray, 
                           X_val: np.ndarray, y_val: np.ndarray) -> Dict[str, Any]:
        """
        Train traditional ML models.
        
        Args:
            X_train: Training features
            y_train: Training labels
            X_val: Validation features
            y_val: Validation labels
            
        Returns:
            Dictionary of trained models and results
        """
        models = {
            'random_forest': RandomForestClassifier(n_estimators=100, random_state=42),
            'gradient_boosting': GradientBoostingClassifier(n_estimators=100, random_state=42),
            'logistic_regression': LogisticRegression(random_state=42, max_iter=1000),
            'svm': SVC(random_state=42, probability=True)
        }
        
        results = {}
        
        for name, model in models.items():
            app_logger.info(f"Training {name}...")
            
            try:
                # Train model
                model.fit(X_train, y_train)
                
                # Predict on validation set
                val_predictions = model.predict(X_val)
                val_accuracy = accuracy_score(y_val, val_predictions)
                val_f1 = f1_score(y_val, val_predictions, average='weighted')
                
                results[name] = {
                    'model': model,
                    'val_accuracy': val_accuracy,
                    'val_f1': val_f1
                }
                
                app_logger.info(f"{name}: Val Acc = {val_accuracy:.4f}, Val F1 = {val_f1:.4f}")
                
            except Exception as e:
                app_logger.error(f"Error training {name}: {e}")
                results[name] = None
        
        return results
    
    def evaluate_traditional_ml(self, models: Dict[str, Any], X_test: np.ndarray, 
                              y_test: np.ndarray) -> Dict[str, Dict[str, float]]:
        """
        Evaluate traditional ML models.
        
        Args:
            models: Dictionary of trained models
            X_test: Test features
            y_test: Test labels
            
        Returns:
            Evaluation results for each model
        """
        results = {}
        
        for name, model_info in models.items():
            if model_info is None:
                continue
            
            model = model_info['model']
            
            try:
                # Predict on test set
                predictions = model.predict(X_test)
                
                # Calculate metrics
                accuracy = accuracy_score(y_test, predictions)
                f1 = f1_score(y_test, predictions, average='weighted')
                precision = precision_score(y_test, predictions, average='weighted')
                recall = recall_score(y_test, predictions, average='weighted')
                
                results[name] = {
                    'accuracy': accuracy,
                    'f1_score': f1,
                    'precision': precision,
                    'recall': recall,
                    'predictions': predictions,
                    'targets': y_test
                }
                
            except Exception as e:
                app_logger.error(f"Error evaluating {name}: {e}")
                results[name] = None
        
        return results
    
    def compare_models(self, train_loader: DataLoader, val_loader: DataLoader, 
                      test_loader: DataLoader, X_train: np.ndarray, y_train: np.ndarray,
                      X_val: np.ndarray, y_val: np.ndarray, X_test: np.ndarray, y_test: np.ndarray) -> Dict[str, Any]:
        """
        Compare different models.
        
        Args:
            train_loader: Training data loader
            val_loader: Validation data loader
            test_loader: Test data loader
            X_train: Training features (numpy)
            y_train: Training labels (numpy)
            X_val: Validation features (numpy)
            y_val: Validation labels (numpy)
            X_test: Test features (numpy)
            y_test: Test labels (numpy)
            
        Returns:
            Comparison results
        """
        app_logger.info("Starting model comparison...")
        
        input_dim = X_train.shape[1]
        comparison_results = {}
        
        # 1. Compare neural network architectures
        app_logger.info("Comparing neural network architectures...")
        architectures = self.define_neural_architectures()
        
        neural_results = {}
        for name, architecture in architectures.items():
            app_logger.info(f"Testing {name}: {architecture['description']}")
            
            try:
                # Create and train model
                model = self.create_neural_model(architecture, input_dim)
                train_results = self.train_neural_model(model, train_loader, val_loader)
                test_results = self.evaluate_neural_model(model, test_loader)
                
                neural_results[name] = {
                    'architecture': architecture,
                    'train_results': train_results,
                    'test_results': test_results
                }
                
                app_logger.info(f"{name}: Test Acc = {test_results['accuracy']:.4f}")
                
            except Exception as e:
                app_logger.error(f"Error with {name}: {e}")
                neural_results[name] = None
        
        comparison_results['neural_networks'] = neural_results
        
        # 2. Compare traditional ML models
        app_logger.info("Comparing traditional ML models...")
        traditional_models = self.train_traditional_ml(X_train, y_train, X_val, y_val)
        traditional_results = self.evaluate_traditional_ml(traditional_models, X_test, y_test)
        
        comparison_results['traditional_ml'] = traditional_results
        
        # 3. Analyze results
        analysis = self.analyze_comparison(comparison_results)
        comparison_results['analysis'] = analysis
        
        return comparison_results
    
    def analyze_comparison(self, comparison_results: Dict[str, Any]) -> Dict[str, Any]:
        """
        Analyze model comparison results.
        
        Args:
            comparison_results: Comparison results
            
        Returns:
            Analysis results
        """
        app_logger.info("Analyzing model comparison results...")
        
        analysis = {
            'best_neural': None,
            'best_traditional': None,
            'overall_best': None,
            'performance_summary': {},
            'recommendations': []
        }
        
        # Find best neural network
        neural_results = comparison_results.get('neural_networks', {})
        best_neural_acc = 0.0
        best_neural_name = None
        
        for name, result in neural_results.items():
            if result is not None:
                acc = result['test_results']['accuracy']
                if acc > best_neural_acc:
                    best_neural_acc = acc
                    best_neural_name = name
        
        if best_neural_name:
            analysis['best_neural'] = {
                'name': best_neural_name,
                'accuracy': best_neural_acc,
                'architecture': neural_results[best_neural_name]['architecture']
            }
        
        # Find best traditional ML model
        traditional_results = comparison_results.get('traditional_ml', {})
        best_traditional_acc = 0.0
        best_traditional_name = None
        
        for name, result in traditional_results.items():
            if result is not None:
                acc = result['accuracy']
                if acc > best_traditional_acc:
                    best_traditional_acc = acc
                    best_traditional_name = name
        
        if best_traditional_name:
            analysis['best_traditional'] = {
                'name': best_traditional_name,
                'accuracy': best_traditional_acc
            }
        
        # Overall best
        if best_neural_acc > best_traditional_acc:
            analysis['overall_best'] = 'neural_network'
            analysis['best_model'] = analysis['best_neural']
        else:
            analysis['overall_best'] = 'traditional_ml'
            analysis['best_model'] = analysis['best_traditional']
        
        # Generate recommendations
        if best_neural_acc > best_traditional_acc:
            analysis['recommendations'].append("Neural networks perform better than traditional ML")
        else:
            analysis['recommendations'].append("Traditional ML performs better than neural networks")
        
        if best_neural_acc > 0.8:
            analysis['recommendations'].append("Neural network performance is excellent")
        elif best_neural_acc > 0.7:
            analysis['recommendations'].append("Neural network performance is good")
        else:
            analysis['recommendations'].append("Neural network performance needs improvement")
        
        return analysis
    
    def create_comparison_plots(self, comparison_results: Dict[str, Any], 
                               output_dir: str = 'data/models/comparison_plots'):
        """
        Create comparison plots.
        
        Args:
            comparison_results: Comparison results
            output_dir: Output directory for plots
        """
        os.makedirs(output_dir, exist_ok=True)
        
        # 1. Accuracy comparison plot
        plt.figure(figsize=(12, 6))
        
        # Neural networks
        neural_results = comparison_results.get('neural_networks', {})
        neural_names = []
        neural_accuracies = []
        
        for name, result in neural_results.items():
            if result is not None:
                neural_names.append(name)
                neural_accuracies.append(result['test_results']['accuracy'])
        
        # Traditional ML
        traditional_results = comparison_results.get('traditional_ml', {})
        traditional_names = []
        traditional_accuracies = []
        
        for name, result in traditional_results.items():
            if result is not None:
                traditional_names.append(name)
                traditional_accuracies.append(result['accuracy'])
        
        # Plot
        x_pos = np.arange(len(neural_names) + len(traditional_names))
        all_names = neural_names + traditional_names
        all_accuracies = neural_accuracies + traditional_accuracies
        
        colors = ['blue'] * len(neural_names) + ['red'] * len(traditional_names)
        
        plt.bar(x_pos, all_accuracies, color=colors, alpha=0.7)
        plt.xlabel('Models')
        plt.ylabel('Accuracy')
        plt.title('Model Accuracy Comparison')
        plt.xticks(x_pos, all_names, rotation=45, ha='right')
        plt.legend(['Neural Networks', 'Traditional ML'])
        plt.tight_layout()
        
        plt.savefig(os.path.join(output_dir, 'accuracy_comparison.png'), dpi=300, bbox_inches='tight')
        plt.close()
        
        # 2. F1-score comparison
        plt.figure(figsize=(12, 6))
        
        neural_f1 = [neural_results[name]['test_results']['f1_score'] for name in neural_names if neural_results[name] is not None]
        traditional_f1 = [traditional_results[name]['f1_score'] for name in traditional_names if traditional_results[name] is not None]
        
        all_f1 = neural_f1 + traditional_f1
        
        plt.bar(x_pos, all_f1, color=colors, alpha=0.7)
        plt.xlabel('Models')
        plt.ylabel('F1 Score')
        plt.title('Model F1 Score Comparison')
        plt.xticks(x_pos, all_names, rotation=45, ha='right')
        plt.legend(['Neural Networks', 'Traditional ML'])
        plt.tight_layout()
        
        plt.savefig(os.path.join(output_dir, 'f1_comparison.png'), dpi=300, bbox_inches='tight')
        plt.close()
        
        app_logger.info(f"Comparison plots saved to {output_dir}")
    
    def save_comparison_results(self, comparison_results: Dict[str, Any], 
                               output_dir: str = 'data/models/model_comparison'):
        """
        Save comparison results.
        
        Args:
            comparison_results: Comparison results
            output_dir: Output directory
        """
        os.makedirs(output_dir, exist_ok=True)
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        
        # Save detailed results
        results_file = os.path.join(output_dir, f'comparison_results_{timestamp}.json')
        with open(results_file, 'w') as f:
            json.dump(comparison_results, f, indent=2, default=str)
        
        # Save analysis
        analysis_file = os.path.join(output_dir, f'analysis_{timestamp}.json')
        with open(analysis_file, 'w') as f:
            json.dump(comparison_results['analysis'], f, indent=2, default=str)
        
        # Create comparison plots
        self.create_comparison_plots(comparison_results, output_dir)
        
        app_logger.info(f"Comparison results saved to {output_dir}")
        
        return {
            'results_file': results_file,
            'analysis_file': analysis_file,
            'plots_dir': output_dir
        } 