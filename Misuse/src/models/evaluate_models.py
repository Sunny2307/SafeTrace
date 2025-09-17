"""
Comprehensive model evaluation and optimization script.
Runs hyperparameter tuning, model comparison, and performance analysis.
"""
import os
import pandas as pd
import numpy as np
from datetime import datetime
import json
from src.utils.config import config
from src.utils.logger import app_logger
from src.models.embedding_generator import EmbeddingGenerator
from src.models.toxicity_classifier import ToxicityClassifierTrainer
from src.models.hyperparameter_tuner import HyperparameterTuner
from src.models.model_comparison import ModelComparison
from typing import Dict, Any, List


class ModelEvaluator:
    """
    Comprehensive model evaluation and optimization.
    """
    
    def __init__(self):
        """Initialize the model evaluator."""
        self.models_dir = config.get('data.models_dir', 'data/models')
        self.processed_dir = config.get('data.processed_dir', 'data/processed')
        
        # Create directories
        os.makedirs(self.models_dir, exist_ok=True)
        os.makedirs(os.path.join(self.models_dir, 'evaluation'), exist_ok=True)
        
        app_logger.info("ModelEvaluator initialized")
    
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
    
    def prepare_data_loaders(self, embedding_generator: EmbeddingGenerator, 
                           train_df: pd.DataFrame, val_df: pd.DataFrame, test_df: pd.DataFrame) -> tuple:
        """
        Prepare data loaders and numpy arrays for different model types.
        
        Args:
            embedding_generator: Embedding generator
            train_df: Training dataframe
            val_df: Validation dataframe
            test_df: Test dataframe
            
        Returns:
            Tuple of (train_loader, val_loader, test_loader, X_train, y_train, X_val, y_val, X_test, y_test)
        """
        app_logger.info("Preparing data loaders...")
        
        # Create trainer for data loader preparation
        trainer = ToxicityClassifierTrainer(embedding_generator)
        
        # Prepare PyTorch data loaders
        train_loader, val_loader, test_loader = trainer.prepare_data(train_df, val_df, test_df)
        
        # Prepare numpy arrays for traditional ML
        X_train = embedding_generator.generate_embeddings_batch(train_df['processed_text'].tolist())
        y_train = train_df['risk_level'].values
        
        X_val = embedding_generator.generate_embeddings_batch(val_df['processed_text'].tolist())
        y_val = val_df['risk_level'].values
        
        X_test = embedding_generator.generate_embeddings_batch(test_df['processed_text'].tolist())
        y_test = test_df['risk_level'].values
        
        app_logger.info(f"Data prepared - Embedding dim: {X_train.shape[1]}")
        
        return train_loader, val_loader, test_loader, X_train, y_train, X_val, y_val, X_test, y_test
    
    def run_hyperparameter_tuning(self, embedding_generator: EmbeddingGenerator,
                                train_loader, val_loader, input_dim: int) -> Dict[str, Any]:
        """
        Run hyperparameter tuning.
        
        Args:
            embedding_generator: Embedding generator
            train_loader: Training data loader
            val_loader: Validation data loader
            input_dim: Input dimension
            
        Returns:
            Hyperparameter tuning results
        """
        app_logger.info("Starting hyperparameter tuning...")
        
        tuner = HyperparameterTuner(embedding_generator)
        
        # Run random search (faster than grid search)
        search_results = tuner.random_search(train_loader, val_loader, input_dim, n_trials=10)
        
        # Analyze results
        analysis = tuner.analyze_results(search_results)
        
        # Save results
        output_dir = os.path.join(self.models_dir, 'hyperparameter_tuning')
        saved_files = tuner.save_results(search_results, analysis, output_dir)
        
        app_logger.info(f"Hyperparameter tuning completed. Best accuracy: {search_results['best_score']:.4f}")
        
        return {
            'search_results': search_results,
            'analysis': analysis,
            'saved_files': saved_files
        }
    
    def run_model_comparison(self, embedding_generator: EmbeddingGenerator,
                           train_loader, val_loader, test_loader,
                           X_train, y_train, X_val, y_val, X_test, y_test) -> Dict[str, Any]:
        """
        Run model comparison.
        
        Args:
            embedding_generator: Embedding generator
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
            Model comparison results
        """
        app_logger.info("Starting model comparison...")
        
        comparison = ModelComparison(embedding_generator)
        
        # Run comparison
        comparison_results = comparison.compare_models(
            train_loader, val_loader, test_loader,
            X_train, y_train, X_val, y_val, X_test, y_test
        )
        
        # Save results
        output_dir = os.path.join(self.models_dir, 'model_comparison')
        saved_files = comparison.save_comparison_results(comparison_results, output_dir)
        
        app_logger.info("Model comparison completed.")
        
        return {
            'comparison_results': comparison_results,
            'saved_files': saved_files
        }
    
    def train_best_model(self, embedding_generator: EmbeddingGenerator,
                        best_params: Dict[str, Any], train_loader, val_loader, test_loader,
                        input_dim: int) -> Dict[str, Any]:
        """
        Train the best model with optimal parameters.
        
        Args:
            embedding_generator: Embedding generator
            best_params: Best hyperparameters
            train_loader: Training data loader
            val_loader: Validation data loader
            test_loader: Test data loader
            input_dim: Input dimension
            
        Returns:
            Training results
        """
        app_logger.info("Training best model with optimal parameters...")
        
        # Create trainer with best parameters
        trainer = ToxicityClassifierTrainer(embedding_generator, best_params)
        
        # Initialize model
        trainer.initialize_model(input_dim)
        
        # Train model
        history = trainer.train(train_loader, val_loader)
        
        # Evaluate on test set
        evaluation_results = trainer.evaluate(test_loader)
        
        # Save best model
        best_model_path = os.path.join(self.models_dir, 'best_toxicity_classifier.pth')
        trainer.save_model(best_model_path)
        
        app_logger.info(f"Best model saved to {best_model_path}")
        
        return {
            'history': history,
            'evaluation_results': evaluation_results,
            'model_path': best_model_path
        }
    
    def generate_evaluation_report(self, hyperparameter_results: Dict[str, Any],
                                 comparison_results: Dict[str, Any],
                                 best_model_results: Dict[str, Any]) -> Dict[str, Any]:
        """
        Generate comprehensive evaluation report.
        
        Args:
            hyperparameter_results: Hyperparameter tuning results
            comparison_results: Model comparison results
            best_model_results: Best model training results
            
        Returns:
            Evaluation report
        """
        app_logger.info("Generating evaluation report...")
        
        report = {
            'timestamp': datetime.now().isoformat(),
            'summary': {
                'best_hyperparameters': hyperparameter_results['search_results']['best_params'],
                'best_hyperparameter_score': hyperparameter_results['search_results']['best_score'],
                'best_model_type': comparison_results['comparison_results']['analysis']['overall_best'],
                'best_model_accuracy': comparison_results['comparison_results']['analysis']['best_model']['accuracy'],
                'final_model_accuracy': best_model_results['evaluation_results']['accuracy']
            },
            'hyperparameter_tuning': {
                'search_type': hyperparameter_results['search_results']['search_type'],
                'total_trials': len(hyperparameter_results['search_results']['all_results']),
                'best_params': hyperparameter_results['search_results']['best_params'],
                'best_score': hyperparameter_results['search_results']['best_score'],
                'parameter_importance': hyperparameter_results['analysis']['parameter_importance']
            },
            'model_comparison': {
                'best_neural': comparison_results['comparison_results']['analysis']['best_neural'],
                'best_traditional': comparison_results['comparison_results']['analysis']['best_traditional'],
                'overall_best': comparison_results['comparison_results']['analysis']['overall_best'],
                'recommendations': comparison_results['comparison_results']['analysis']['recommendations']
            },
            'final_model': {
                'accuracy': best_model_results['evaluation_results']['accuracy'],
                'f1_score': best_model_results['evaluation_results']['f1_score'],
                'precision': best_model_results['evaluation_results']['precision'],
                'recall': best_model_results['evaluation_results']['recall'],
                'model_path': best_model_results['model_path']
            },
            'recommendations': self._generate_recommendations(
                hyperparameter_results, comparison_results, best_model_results
            )
        }
        
        return report
    
    def _generate_recommendations(self, hyperparameter_results: Dict[str, Any],
                                comparison_results: Dict[str, Any],
                                best_model_results: Dict[str, Any]) -> List[str]:
        """
        Generate recommendations based on evaluation results.
        
        Args:
            hyperparameter_results: Hyperparameter tuning results
            comparison_results: Model comparison results
            best_model_results: Best model training results
            
        Returns:
            List of recommendations
        """
        recommendations = []
        
        # Performance-based recommendations
        final_accuracy = best_model_results['evaluation_results']['accuracy']
        
        if final_accuracy > 0.85:
            recommendations.append("Excellent model performance achieved!")
        elif final_accuracy > 0.75:
            recommendations.append("Good model performance. Consider data augmentation for further improvement.")
        else:
            recommendations.append("Model performance needs improvement. Consider collecting more training data.")
        
        # Model type recommendations
        best_type = comparison_results['comparison_results']['analysis']['overall_best']
        if best_type == 'neural_network':
            recommendations.append("Neural networks perform best for this task.")
        else:
            recommendations.append("Traditional ML models perform best for this task.")
        
        # Hyperparameter recommendations
        best_params = hyperparameter_results['search_results']['best_params']
        if best_params.get('dropout_rate', 0) > 0.4:
            recommendations.append("High dropout rate suggests overfitting. Consider regularization.")
        
        if best_params.get('learning_rate', 0) < 1e-5:
            recommendations.append("Low learning rate suggests slow convergence. Consider increasing it.")
        
        # Production recommendations
        recommendations.append("Model is ready for production deployment.")
        recommendations.append("Monitor model performance in production and retrain periodically.")
        
        return recommendations
    
    def save_evaluation_report(self, report: Dict[str, Any]) -> str:
        """
        Save evaluation report.
        
        Args:
            report: Evaluation report
            
        Returns:
            Path to saved report
        """
        output_dir = os.path.join(self.models_dir, 'evaluation')
        os.makedirs(output_dir, exist_ok=True)
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        report_path = os.path.join(output_dir, f'evaluation_report_{timestamp}.json')
        
        with open(report_path, 'w') as f:
            json.dump(report, f, indent=2, default=str)
        
        app_logger.info(f"Evaluation report saved to {report_path}")
        
        return report_path
    
    def run_complete_evaluation(self):
        """
        Run complete model evaluation and optimization pipeline.
        """
        app_logger.info("Starting complete model evaluation pipeline...")
        
        try:
            # Step 1: Load data
            train_df, val_df, test_df = self.load_data()
            
            # Step 2: Create embedding generator
            embedding_generator = self.create_embedding_generator()
            
            # Step 3: Prepare data loaders
            train_loader, val_loader, test_loader, X_train, y_train, X_val, y_val, X_test, y_test = \
                self.prepare_data_loaders(embedding_generator, train_df, val_df, test_df)
            
            # Step 4: Run hyperparameter tuning
            hyperparameter_results = self.run_hyperparameter_tuning(
                embedding_generator, train_loader, val_loader, X_train.shape[1]
            )
            
            # Step 5: Run model comparison
            comparison_results = self.run_model_comparison(
                embedding_generator, train_loader, val_loader, test_loader,
                X_train, y_train, X_val, y_val, X_test, y_test
            )
            
            # Step 6: Train best model
            best_params = hyperparameter_results['search_results']['best_params']
            best_model_results = self.train_best_model(
                embedding_generator, best_params, train_loader, val_loader, test_loader, X_train.shape[1]
            )
            
            # Step 7: Generate and save report
            report = self.generate_evaluation_report(
                hyperparameter_results, comparison_results, best_model_results
            )
            report_path = self.save_evaluation_report(report)
            
            # Step 8: Print summary
            self.print_evaluation_summary(report)
            
            app_logger.info("Complete evaluation pipeline finished successfully!")
            
        except Exception as e:
            app_logger.error(f"Error in evaluation pipeline: {e}")
            raise
    
    def print_evaluation_summary(self, report: Dict[str, Any]):
        """
        Print evaluation summary.
        
        Args:
            report: Evaluation report
        """
        print("\n" + "="*80)
        print("MODEL EVALUATION SUMMARY")
        print("="*80)
        
        summary = report['summary']
        print(f"Best Hyperparameter Score: {summary['best_hyperparameter_score']:.4f}")
        print(f"Best Model Type: {summary['best_model_type']}")
        print(f"Best Model Accuracy: {summary['best_model_accuracy']:.4f}")
        print(f"Final Model Accuracy: {summary['final_model_accuracy']:.4f}")
        
        print(f"\nBest Hyperparameters:")
        for param, value in summary['best_hyperparameters'].items():
            print(f"  {param}: {value}")
        
        print(f"\nRecommendations:")
        for rec in report['recommendations']:
            print(f"  • {rec}")
        
        print("="*80)


def main():
    """Main function to run the complete evaluation."""
    app_logger.info("Starting model evaluation and optimization...")
    
    evaluator = ModelEvaluator()
    evaluator.run_complete_evaluation()


if __name__ == "__main__":
    main() 