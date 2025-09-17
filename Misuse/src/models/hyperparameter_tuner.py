"""
Hyperparameter tuning for the toxicity classifier.
Uses grid search and random search to find optimal parameters.
"""
import itertools
import random
import numpy as np
import pandas as pd
from typing import Dict, List, Any, Tuple, Optional
from sklearn.model_selection import KFold, cross_val_score
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
import json
import os
from datetime import datetime
from tqdm import tqdm
from src.utils.config import config
from src.utils.logger import app_logger
from src.models.embedding_generator import EmbeddingGenerator
from src.models.toxicity_classifier import ToxicityClassifier, ToxicityClassifierTrainer


class HyperparameterTuner:
    """
    Hyperparameter tuning for the toxicity classifier.
    
    Supports:
    - Grid search: Exhaustive search over parameter space
    - Random search: Random sampling of parameter space
    - Cross-validation: Robust evaluation
    - Result analysis: Best parameter selection
    """
    
    def __init__(self, embedding_generator: EmbeddingGenerator):
        """
        Initialize the hyperparameter tuner.
        
        Args:
            embedding_generator: Embedding generator for text processing
        """
        self.embedding_generator = embedding_generator
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        self.results = []
        
        app_logger.info("HyperparameterTuner initialized")
    
    def define_parameter_space(self) -> Dict[str, List[Any]]:
        """
        Define the hyperparameter search space.
        
        Returns:
            Dictionary of parameter names and their possible values
        """
        parameter_space = {
            # Model architecture
            'hidden_dims': [
                [256, 128],
                [512, 256, 128],
                [512, 256],
                [256, 128, 64],
                [1024, 512, 256, 128]
            ],
            
            # Training parameters
            'learning_rate': [1e-5, 2e-5, 5e-5, 1e-4, 2e-4],
            'batch_size': [16, 32, 64],
            'dropout_rate': [0.1, 0.2, 0.3, 0.4, 0.5],
            
            # Optimization
            'weight_decay': [0.0, 1e-5, 1e-4, 1e-3],
            'optimizer': ['adam', 'adamw', 'sgd'],
            
            # Training duration
            'epochs': [3, 5, 10]
        }
        
        return parameter_space
    
    def generate_grid_search_params(self, parameter_space: Dict[str, List[Any]]) -> List[Dict[str, Any]]:
        """
        Generate all combinations for grid search.
        
        Args:
            parameter_space: Parameter search space
            
        Returns:
            List of parameter combinations
        """
        # Get all parameter names and their values
        param_names = list(parameter_space.keys())
        param_values = list(parameter_space.values())
        
        # Generate all combinations
        combinations = list(itertools.product(*param_values))
        
        # Convert to list of dictionaries
        param_combinations = []
        for combo in combinations:
            param_dict = dict(zip(param_names, combo))
            param_combinations.append(param_dict)
        
        app_logger.info(f"Generated {len(param_combinations)} parameter combinations for grid search")
        
        return param_combinations
    
    def generate_random_search_params(self, parameter_space: Dict[str, List[Any]], n_trials: int = 20) -> List[Dict[str, Any]]:
        """
        Generate random parameter combinations.
        
        Args:
            parameter_space: Parameter search space
            n_trials: Number of random trials
            
        Returns:
            List of random parameter combinations
        """
        param_combinations = []
        
        for _ in range(n_trials):
            param_dict = {}
            for param_name, param_values in parameter_space.items():
                param_dict[param_name] = random.choice(param_values)
            param_combinations.append(param_dict)
        
        app_logger.info(f"Generated {len(param_combinations)} random parameter combinations")
        
        return param_combinations
    
    def create_model_with_params(self, params: Dict[str, Any], input_dim: int) -> ToxicityClassifier:
        """
        Create a model with given parameters.
        
        Args:
            params: Model parameters
            input_dim: Input dimension
            
        Returns:
            Toxicity classifier with specified parameters
        """
        hidden_dims = params.get('hidden_dims', [512, 256, 128])
        dropout_rate = params.get('dropout_rate', 0.3)
        
        model = ToxicityClassifier(
            input_dim=input_dim,
            hidden_dims=hidden_dims,
            num_classes=3,
            dropout_rate=dropout_rate
        ).to(self.device)
        
        return model
    
    def create_optimizer_with_params(self, model: nn.Module, params: Dict[str, Any]) -> torch.optim.Optimizer:
        """
        Create optimizer with given parameters.
        
        Args:
            model: Neural network model
            params: Optimizer parameters
            
        Returns:
            Optimizer instance
        """
        learning_rate = params.get('learning_rate', 2e-5)
        weight_decay = params.get('weight_decay', 0.0)
        optimizer_name = params.get('optimizer', 'adamw')
        
        if optimizer_name == 'adam':
            optimizer = torch.optim.Adam(model.parameters(), lr=learning_rate, weight_decay=weight_decay)
        elif optimizer_name == 'adamw':
            optimizer = torch.optim.AdamW(model.parameters(), lr=learning_rate, weight_decay=weight_decay)
        elif optimizer_name == 'sgd':
            optimizer = torch.optim.SGD(model.parameters(), lr=learning_rate, weight_decay=weight_decay)
        else:
            raise ValueError(f"Unknown optimizer: {optimizer_name}")
        
        return optimizer
    
    def train_and_evaluate(self, train_loader: DataLoader, val_loader: DataLoader, 
                          params: Dict[str, Any], input_dim: int, n_epochs: int = 3) -> Dict[str, float]:
        """
        Train and evaluate a model with given parameters.
        
        Args:
            train_loader: Training data loader
            val_loader: Validation data loader
            params: Model parameters
            input_dim: Input dimension
            n_epochs: Number of training epochs
            
        Returns:
            Dictionary of evaluation metrics
        """
        # Create model and optimizer
        model = self.create_model_with_params(params, input_dim)
        optimizer = self.create_optimizer_with_params(model, params)
        criterion = nn.CrossEntropyLoss()
        
        # Training loop
        best_val_acc = 0.0
        
        for epoch in range(n_epochs):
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
            all_predictions = []
            all_targets = []
            
            with torch.no_grad():
                for data, target in val_loader:
                    data, target = data.to(self.device), target.to(self.device)
                    
                    output = model(data)
                    loss = criterion(output, target)
                    
                    val_loss += loss.item()
                    pred = output.argmax(dim=1)
                    val_correct += pred.eq(target).sum().item()
                    val_total += target.size(0)
                    
                    all_predictions.extend(pred.cpu().numpy())
                    all_targets.extend(target.cpu().numpy())
            
            # Calculate metrics
            train_acc = 100. * train_correct / train_total
            val_acc = 100. * val_correct / val_total
            
            # Calculate additional metrics
            val_f1 = f1_score(all_targets, all_predictions, average='weighted')
            val_precision = precision_score(all_targets, all_predictions, average='weighted')
            val_recall = recall_score(all_targets, all_predictions, average='weighted')
            
            if val_acc > best_val_acc:
                best_val_acc = val_acc
        
        return {
            'train_accuracy': train_acc,
            'val_accuracy': best_val_acc,
            'val_f1': val_f1,
            'val_precision': val_precision,
            'val_recall': val_recall,
            'train_loss': train_loss / len(train_loader),
            'val_loss': val_loss / len(val_loader)
        }
    
    def grid_search(self, train_loader: DataLoader, val_loader: DataLoader, 
                   input_dim: int, max_combinations: int = 50) -> Dict[str, Any]:
        """
        Perform grid search over hyperparameters.
        
        Args:
            train_loader: Training data loader
            val_loader: Validation data loader
            input_dim: Input dimension
            max_combinations: Maximum number of combinations to try
            
        Returns:
            Best parameters and results
        """
        app_logger.info("Starting grid search...")
        
        parameter_space = self.define_parameter_space()
        param_combinations = self.generate_grid_search_params(parameter_space)
        
        # Limit combinations if too many
        if len(param_combinations) > max_combinations:
            param_combinations = random.sample(param_combinations, max_combinations)
            app_logger.info(f"Limited to {max_combinations} random combinations")
        
        best_params = None
        best_score = 0.0
        results = []
        
        for i, params in enumerate(tqdm(param_combinations, desc="Grid Search")):
            try:
                # Train and evaluate
                metrics = self.train_and_evaluate(train_loader, val_loader, params, input_dim)
                
                # Store results
                result = {
                    'trial': i + 1,
                    'params': params,
                    'metrics': metrics
                }
                results.append(result)
                
                # Update best
                if metrics['val_accuracy'] > best_score:
                    best_score = metrics['val_accuracy']
                    best_params = params
                
                app_logger.info(f"Trial {i+1}: Val Acc = {metrics['val_accuracy']:.2f}%")
                
            except Exception as e:
                app_logger.error(f"Error in trial {i+1}: {e}")
                continue
        
        return {
            'best_params': best_params,
            'best_score': best_score,
            'all_results': results,
            'search_type': 'grid_search'
        }
    
    def random_search(self, train_loader: DataLoader, val_loader: DataLoader, 
                     input_dim: int, n_trials: int = 20) -> Dict[str, Any]:
        """
        Perform random search over hyperparameters.
        
        Args:
            train_loader: Training data loader
            val_loader: Validation data loader
            input_dim: Input dimension
            n_trials: Number of random trials
            
        Returns:
            Best parameters and results
        """
        app_logger.info(f"Starting random search with {n_trials} trials...")
        
        parameter_space = self.define_parameter_space()
        param_combinations = self.generate_random_search_params(parameter_space, n_trials)
        
        best_params = None
        best_score = 0.0
        results = []
        
        for i, params in enumerate(tqdm(param_combinations, desc="Random Search")):
            try:
                # Train and evaluate
                metrics = self.train_and_evaluate(train_loader, val_loader, params, input_dim)
                
                # Store results
                result = {
                    'trial': i + 1,
                    'params': params,
                    'metrics': metrics
                }
                results.append(result)
                
                # Update best
                if metrics['val_accuracy'] > best_score:
                    best_score = metrics['val_accuracy']
                    best_params = params
                
                app_logger.info(f"Trial {i+1}: Val Acc = {metrics['val_accuracy']:.2f}%")
                
            except Exception as e:
                app_logger.error(f"Error in trial {i+1}: {e}")
                continue
        
        return {
            'best_params': best_params,
            'best_score': best_score,
            'all_results': results,
            'search_type': 'random_search'
        }
    
    def analyze_results(self, search_results: Dict[str, Any]) -> Dict[str, Any]:
        """
        Analyze hyperparameter search results.
        
        Args:
            search_results: Results from hyperparameter search
            
        Returns:
            Analysis results
        """
        app_logger.info("Analyzing hyperparameter search results...")
        
        results = search_results['all_results']
        
        # Extract metrics
        val_accuracies = [r['metrics']['val_accuracy'] for r in results]
        val_f1_scores = [r['metrics']['val_f1'] for r in results]
        
        # Statistical analysis
        analysis = {
            'search_type': search_results['search_type'],
            'total_trials': len(results),
            'best_accuracy': search_results['best_score'],
            'best_params': search_results['best_params'],
            'mean_accuracy': np.mean(val_accuracies),
            'std_accuracy': np.std(val_accuracies),
            'mean_f1': np.mean(val_f1_scores),
            'std_f1': np.std(val_f1_scores),
            'top_5_accuracies': sorted(val_accuracies, reverse=True)[:5],
            'parameter_importance': self._analyze_parameter_importance(results)
        }
        
        return analysis
    
    def _analyze_parameter_importance(self, results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analyze the importance of different parameters.
        
        Args:
            results: Search results
            
        Returns:
            Parameter importance analysis
        """
        # Group results by parameter values
        param_analysis = {}
        
        for param_name in ['learning_rate', 'dropout_rate', 'batch_size']:
            param_values = []
            accuracies = []
            
            for result in results:
                param_value = result['params'].get(param_name)
                accuracy = result['metrics']['val_accuracy']
                
                param_values.append(param_value)
                accuracies.append(accuracy)
            
            # Calculate correlation
            if len(set(param_values)) > 1:
                correlation = np.corrcoef(param_values, accuracies)[0, 1]
                param_analysis[param_name] = {
                    'correlation': correlation,
                    'best_value': param_values[np.argmax(accuracies)],
                    'value_range': [min(param_values), max(param_values)]
                }
        
        return param_analysis
    
    def save_results(self, search_results: Dict[str, Any], analysis: Dict[str, Any], 
                    output_dir: str = 'data/models/hyperparameter_tuning'):
        """
        Save hyperparameter search results.
        
        Args:
            search_results: Search results
            analysis: Analysis results
            output_dir: Output directory
        """
        os.makedirs(output_dir, exist_ok=True)
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        
        # Save detailed results
        results_file = os.path.join(output_dir, f'search_results_{timestamp}.json')
        with open(results_file, 'w') as f:
            json.dump(search_results, f, indent=2, default=str)
        
        # Save analysis
        analysis_file = os.path.join(output_dir, f'analysis_{timestamp}.json')
        with open(analysis_file, 'w') as f:
            json.dump(analysis, f, indent=2, default=str)
        
        # Save summary
        summary = {
            'timestamp': timestamp,
            'search_type': search_results['search_type'],
            'best_accuracy': search_results['best_score'],
            'best_params': search_results['best_params'],
            'total_trials': len(search_results['all_results'])
        }
        
        summary_file = os.path.join(output_dir, f'summary_{timestamp}.json')
        with open(summary_file, 'w') as f:
            json.dump(summary, f, indent=2, default=str)
        
        app_logger.info(f"Results saved to {output_dir}")
        
        return {
            'results_file': results_file,
            'analysis_file': analysis_file,
            'summary_file': summary_file
        } 