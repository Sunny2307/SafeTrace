"""
Training script for the toxicity classifier.
Orchestrates the complete ML training pipeline.
"""
import os
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from datetime import datetime
import json
from src.utils.config import config
from src.utils.logger import app_logger
from src.models.embedding_generator import EmbeddingGenerator
from src.models.toxicity_classifier import ToxicityClassifierTrainer


class ModelTrainer:
    """
    Complete model training pipeline.
    """
    
    def __init__(self):
        """Initialize the model trainer."""
        self.models_dir = config.get('data.models_dir', 'data/models')
        self.processed_dir = config.get('data.processed_dir', 'data/processed')
        
        # Create directories
        os.makedirs(self.models_dir, exist_ok=True)
        
        app_logger.info("ModelTrainer initialized")
    
    def load_data(self) -> tuple:
        """
        Load processed datasets.
        
        Returns:
            Tuple of (train_df, val_df, test_df)
        """
        app_logger.info("Loading processed datasets...")
        
        try:
            train_df = pd.read_csv(os.path.join(self.processed_dir, 'train.csv'))
            val_df = pd.read_csv(os.path.join(self.processed_dir, 'val.csv'))
            test_df = pd.read_csv(os.path.join(self.processed_dir, 'test.csv'))
            
            app_logger.info(f"Data loaded - Train: {len(train_df)}, Val: {len(val_df)}, Test: {len(test_df)}")
            
            return train_df, val_df, test_df
            
        except FileNotFoundError:
            app_logger.error("Processed datasets not found. Please run data preparation first.")
            raise
    
    def create_embedding_generator(self) -> EmbeddingGenerator:
        """
        Create and initialize the embedding generator.
        
        Returns:
            Initialized embedding generator
        """
        app_logger.info("Creating embedding generator...")
        
        model_name = config.get('model.embedding_model', 'distilbert-base-uncased')
        embedding_generator = EmbeddingGenerator(model_name=model_name)
        
        return embedding_generator
    
    def create_trainer(self, embedding_generator: EmbeddingGenerator) -> ToxicityClassifierTrainer:
        """
        Create the toxicity classifier trainer.
        
        Args:
            embedding_generator: Embedding generator instance
            
        Returns:
            Toxicity classifier trainer
        """
        app_logger.info("Creating toxicity classifier trainer...")
        
        # Model configuration
        model_config = {
            'batch_size': config.get('model.batch_size', 8),
            'learning_rate': config.get('model.learning_rate', 2e-5),
            'epochs': config.get('model.epochs', 3),
            'num_classes': config.get('model.num_classes', 3)
        }
        
        trainer = ToxicityClassifierTrainer(embedding_generator, model_config)
        
        return trainer
    
    def train_model(self, trainer: ToxicityClassifierTrainer, train_loader, val_loader) -> dict:
        """
        Train the model and return training history.
        
        Args:
            trainer: Toxicity classifier trainer
            train_loader: Training data loader
            val_loader: Validation data loader
            
        Returns:
            Training history
        """
        app_logger.info("Starting model training...")
        
        # Initialize model
        input_dim = trainer.embedding_generator.get_embedding_dimension()
        trainer.initialize_model(input_dim)
        
        # Train model
        history = trainer.train(train_loader, val_loader)
        
        return history
    
    def evaluate_model(self, trainer: ToxicityClassifierTrainer, test_loader) -> dict:
        """
        Evaluate the trained model.
        
        Args:
            trainer: Toxicity classifier trainer
            test_loader: Test data loader
            
        Returns:
            Evaluation results
        """
        app_logger.info("Evaluating model...")
        
        results = trainer.evaluate(test_loader)
        
        return results
    
    def save_results(self, history: dict, evaluation_results: dict, model_path: str):
        """
        Save training and evaluation results.
        
        Args:
            history: Training history
            evaluation_results: Evaluation results
            model_path: Path to saved model
        """
        app_logger.info("Saving results...")
        
        # Create results directory
        results_dir = os.path.join(self.models_dir, 'results')
        os.makedirs(results_dir, exist_ok=True)
        
        # Save training history
        history_path = os.path.join(results_dir, 'training_history.json')
        with open(history_path, 'w') as f:
            json.dump(history, f, indent=2)
        
        # Save evaluation results
        eval_path = os.path.join(results_dir, 'evaluation_results.json')
        
        # Convert numpy arrays and numpy scalar types to native Python for JSON serialization
        def to_py_list(arr):
            try:
                return [int(x) for x in arr]
            except Exception:
                try:
                    return arr.tolist()
                except Exception:
                    return arr
        
        eval_results_json = {
            'accuracy': float(evaluation_results['accuracy']),
            'classification_report': evaluation_results['classification_report'],
            'confusion_matrix': evaluation_results['confusion_matrix'].tolist(),
            'predictions': to_py_list(evaluation_results['predictions']),
            'targets': to_py_list(evaluation_results['targets'])
        }
        
        with open(eval_path, 'w') as f:
            json.dump(eval_results_json, f, indent=2)
        
        # Save model info
        model_info = {
            'model_path': model_path,
            'training_date': datetime.now().isoformat(),
            'config': {
                'embedding_model': config.get('model.embedding_model'),
                'batch_size': config.get('model.batch_size'),
                'learning_rate': config.get('model.learning_rate', 2e-5),
                'epochs': config.get('model.epochs'),
                'num_classes': config.get('model.num_classes')
            }
        }
        
        info_path = os.path.join(results_dir, 'model_info.json')
        with open(info_path, 'w') as f:
            json.dump(model_info, f, indent=2)
        
        app_logger.info(f"Results saved to {results_dir}")
    
    def plot_training_history(self, history: dict, save_path: str = None):
        """
        Plot training history.
        
        Args:
            history: Training history
            save_path: Path to save the plot
        """
        app_logger.info("Creating training history plots...")
        
        fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 5))
        
        # Plot loss
        ax1.plot(history['train_loss'], label='Train Loss')
        ax1.plot(history['val_loss'], label='Validation Loss')
        ax1.set_title('Training and Validation Loss')
        ax1.set_xlabel('Epoch')
        ax1.set_ylabel('Loss')
        ax1.legend()
        ax1.grid(True)
        
        # Plot accuracy
        ax2.plot(history['train_acc'], label='Train Accuracy')
        ax2.plot(history['val_acc'], label='Validation Accuracy')
        ax2.set_title('Training and Validation Accuracy')
        ax2.set_xlabel('Epoch')
        ax2.set_ylabel('Accuracy (%)')
        ax2.legend()
        ax2.grid(True)
        
        plt.tight_layout()
        
        if save_path:
            plt.savefig(save_path, dpi=300, bbox_inches='tight')
            app_logger.info(f"Training history plot saved to {save_path}")
        
        plt.show()
    
    def plot_confusion_matrix(self, confusion_matrix: np.ndarray, save_path: str = None):
        """
        Plot confusion matrix.
        
        Args:
            confusion_matrix: Confusion matrix
            save_path: Path to save the plot
        """
        app_logger.info("Creating confusion matrix plot...")
        
        plt.figure(figsize=(8, 6))
        
        # Create heatmap
        sns.heatmap(
            confusion_matrix,
            annot=True,
            fmt='d',
            cmap='Blues',
            xticklabels=['Low', 'Medium', 'High'],
            yticklabels=['Low', 'Medium', 'High']
        )
        
        plt.title('Confusion Matrix')
        plt.xlabel('Predicted')
        plt.ylabel('Actual')
        
        if save_path:
            plt.savefig(save_path, dpi=300, bbox_inches='tight')
            app_logger.info(f"Confusion matrix plot saved to {save_path}")
        
        plt.show()
    
    def run_complete_training(self):
        """
        Run the complete training pipeline.
        """
        app_logger.info("Starting complete training pipeline...")
        
        try:
            # Step 1: Load data
            train_df, val_df, test_df = self.load_data()
            
            # Step 2: Create embedding generator
            embedding_generator = self.create_embedding_generator()
            
            # Step 3: Create trainer
            trainer = self.create_trainer(embedding_generator)
            
            # Step 4: Prepare data loaders
            train_loader, val_loader, test_loader = trainer.prepare_data(train_df, val_df, test_df)
            
            # Step 5: Train model
            history = self.train_model(trainer, train_loader, val_loader)
            
            # Step 6: Evaluate model
            evaluation_results = self.evaluate_model(trainer, test_loader)
            
            # Step 7: Save results
            model_path = os.path.join(self.models_dir, 'toxicity_classifier.pth')
            self.save_results(history, evaluation_results, model_path)
            
            # Step 8: Create plots
            plots_dir = os.path.join(self.models_dir, 'plots')
            os.makedirs(plots_dir, exist_ok=True)
            
            self.plot_training_history(
                history, 
                os.path.join(plots_dir, 'training_history.png')
            )
            
            self.plot_confusion_matrix(
                evaluation_results['confusion_matrix'],
                os.path.join(plots_dir, 'confusion_matrix.png')
            )
            
            # Step 9: Print summary
            self.print_training_summary(evaluation_results)
            
            app_logger.info("Training pipeline completed successfully!")
            
        except Exception as e:
            app_logger.error(f"Error in training pipeline: {e}")
            raise
    
    def print_training_summary(self, evaluation_results: dict):
        """
        Print a summary of training results.
        
        Args:
            evaluation_results: Evaluation results
        """
        print("\n" + "="*60)
        print("TRAINING SUMMARY")
        print("="*60)
        
        print(f"Test Accuracy: {evaluation_results['accuracy']:.4f}")
        
        print("\nClassification Report:")
        report = evaluation_results['classification_report']
        for class_name, metrics in report.items():
            if isinstance(metrics, dict):
                print(f"\n{class_name}:")
                print(f"  Precision: {metrics.get('precision', 0):.4f}")
                print(f"  Recall: {metrics.get('recall', 0):.4f}")
                print(f"  F1-Score: {metrics.get('f1-score', 0):.4f}")
                print(f"  Support: {metrics.get('support', 0)}")
        
        print(f"\nModel saved to: {self.models_dir}")
        print(f"Results saved to: {os.path.join(self.models_dir, 'results')}")
        print(f"Plots saved to: {os.path.join(self.models_dir, 'plots')}")
        
        print("="*60)


def main():
    """Main function to run the training pipeline."""
    app_logger.info("Starting toxicity classifier training...")
    
    trainer = ModelTrainer()
    trainer.run_complete_training()


if __name__ == "__main__":
    main() 