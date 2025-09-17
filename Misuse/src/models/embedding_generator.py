"""
Embedding generator for converting text to numerical vectors.
Uses transformer models like BERT, DistilBERT, or RoBERTa.
"""
import torch
import numpy as np
from transformers import AutoTokenizer, AutoModel
from typing import List, Union, Dict, Any
from tqdm import tqdm
from src.utils.config import config
from src.utils.logger import app_logger


class EmbeddingGenerator:
    """
    Generate text embeddings using transformer models.
    
    This class handles:
    - Loading pre-trained transformer models
    - Tokenizing text input
    - Generating embeddings
    - Batch processing for efficiency
    """
    
    def __init__(self, model_name: str = None):
        """
        Initialize the embedding generator.
        
        Args:
            model_name: Name of the transformer model to use
        """
        self.model_name = model_name or config.get('model.embedding_model', 'distilbert-base-uncased')
        self.max_length = config.get('model.max_length', 128)
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        
        app_logger.info(f"Initializing EmbeddingGenerator with model: {self.model_name}")
        app_logger.info(f"Using device: {self.device}")
        
        # Load tokenizer and model
        self.tokenizer = None
        self.model = None
        self._load_model()
    
    def _load_model(self):
        """Load the transformer model and tokenizer."""
        try:
            app_logger.info("Loading tokenizer...")
            self.tokenizer = AutoTokenizer.from_pretrained(self.model_name)
            
            app_logger.info("Loading model...")
            self.model = AutoModel.from_pretrained(self.model_name)
            self.model.to(self.device)
            self.model.eval()  # Set to evaluation mode
            
            app_logger.info("Model loaded successfully")
            
        except Exception as e:
            app_logger.error(f"Error loading model: {e}")
            raise
    
    def tokenize_text(self, text: str) -> Dict[str, torch.Tensor]:
        """
        Tokenize a single text.
        
        Args:
            text: Input text to tokenize
            
        Returns:
            Tokenized input as dictionary
        """
        if not text or not isinstance(text, str):
            text = ""
        
        # Tokenize the text
        tokens = self.tokenizer(
            text,
            max_length=self.max_length,
            padding='max_length',
            truncation=True,
            return_tensors='pt'
        )
        
        # Move to device
        tokens = {k: v.to(self.device) for k, v in tokens.items()}
        
        return tokens
    
    def generate_embedding(self, text: str) -> np.ndarray:
        """
        Generate embedding for a single text.
        
        Args:
            text: Input text
            
        Returns:
            Text embedding as numpy array
        """
        with torch.no_grad():  # Disable gradient computation
            # Tokenize
            tokens = self.tokenize_text(text)
            
            # Generate embeddings
            outputs = self.model(**tokens)
            
            # Pooling strategy: mean pooling over token embeddings
            last_hidden = outputs.last_hidden_state  # [batch, seq, hidden]
            attention_mask = tokens['attention_mask']  # [batch, seq]
            mask = attention_mask.unsqueeze(-1).expand(last_hidden.size()).float()
            masked = last_hidden * mask
            summed = masked.sum(dim=1)
            counts = mask.sum(dim=1).clamp(min=1e-9)
            embedding = (summed / counts).cpu().numpy()
            
            return embedding.squeeze()  # Remove batch dimension
    
    def generate_embeddings_batch(self, texts: List[str], batch_size: int = 32) -> np.ndarray:
        """
        Generate embeddings for a batch of texts.
        
        Args:
            texts: List of input texts
            batch_size: Batch size for processing
            
        Returns:
            Array of embeddings
        """
        app_logger.info(f"Generating embeddings for {len(texts)} texts")
        
        embeddings = []
        
        # Process in batches
        for i in tqdm(range(0, len(texts), batch_size), desc="Generating embeddings"):
            batch_texts = texts[i:i + batch_size]
            
            # Tokenize batch
            tokens = self.tokenizer(
                batch_texts,
                max_length=self.max_length,
                padding='max_length',
                truncation=True,
                return_tensors='pt'
            )
            
            # Move to device
            tokens = {k: v.to(self.device) for k, v in tokens.items()}
            
            # Generate embeddings
            with torch.no_grad():
                outputs = self.model(**tokens)
                # Mean pooling
                last_hidden = outputs.last_hidden_state
                attention_mask = tokens['attention_mask']
                mask = attention_mask.unsqueeze(-1).expand(last_hidden.size()).float()
                masked = last_hidden * mask
                summed = masked.sum(dim=1)
                counts = mask.sum(dim=1).clamp(min=1e-9)
                batch_embeddings = (summed / counts).cpu().numpy()
                embeddings.extend(batch_embeddings)
        
        return np.array(embeddings)
    
    def get_embedding_dimension(self) -> int:
        """
        Get the dimension of the generated embeddings.
        
        Returns:
            Embedding dimension
        """
        # Generate a dummy embedding to get the dimension
        dummy_embedding = self.generate_embedding("test")
        return dummy_embedding.shape[0]
    
    def save_model(self, path: str):
        """
        Save the model and tokenizer.
        
        Args:
            path: Directory to save the model
        """
        try:
            app_logger.info(f"Saving model to {path}")
            self.model.save_pretrained(path)
            self.tokenizer.save_pretrained(path)
            app_logger.info("Model saved successfully")
        except Exception as e:
            app_logger.error(f"Error saving model: {e}")
            raise
    
    def load_model(self, path: str):
        """
        Load a saved model and tokenizer.
        
        Args:
            path: Directory containing the saved model
        """
        try:
            app_logger.info(f"Loading model from {path}")
            self.tokenizer = AutoTokenizer.from_pretrained(path)
            self.model = AutoModel.from_pretrained(path)
            self.model.to(self.device)
            self.model.eval()
            app_logger.info("Model loaded successfully")
        except Exception as e:
            app_logger.error(f"Error loading model: {e}")
            raise


class FeatureExtractor:
    """
    Extract additional features from text embeddings.
    
    This class provides methods to:
    - Combine embeddings with other features
    - Create feature matrices for ML models
    - Normalize and scale features
    """
    
    def __init__(self, embedding_generator: EmbeddingGenerator):
        """
        Initialize the feature extractor.
        
        Args:
            embedding_generator: Embedding generator instance
        """
        self.embedding_generator = embedding_generator
        self.embedding_dim = embedding_generator.get_embedding_dimension()
        
        app_logger.info(f"FeatureExtractor initialized with embedding dimension: {self.embedding_dim}")
    
    def extract_features(self, texts: List[str], additional_features: List[Dict[str, Any]] = None) -> np.ndarray:
        """
        Extract combined features from texts.
        
        Args:
            texts: List of input texts
            additional_features: List of additional feature dictionaries
            
        Returns:
            Combined feature matrix
        """
        app_logger.info("Extracting combined features")
        
        # Generate embeddings
        embeddings = self.embedding_generator.generate_embeddings_batch(texts)
        
        if additional_features is None:
            return embeddings
        
        # Combine with additional features
        feature_arrays = [embeddings]
        
        # Convert additional features to arrays
        for feature_dict in additional_features:
            feature_array = np.array(list(feature_dict.values()))
            feature_arrays.append(feature_array)
        
        # Concatenate all features
        combined_features = np.concatenate(feature_arrays, axis=1)
        
        app_logger.info(f"Combined feature matrix shape: {combined_features.shape}")
        
        return combined_features
    
    def normalize_features(self, features: np.ndarray, method: str = 'standard') -> np.ndarray:
        """
        Normalize features using different methods.
        
        Args:
            features: Feature matrix
            method: Normalization method ('standard', 'minmax', 'robust')
            
        Returns:
            Normalized features
        """
        from sklearn.preprocessing import StandardScaler, MinMaxScaler, RobustScaler
        
        if method == 'standard':
            scaler = StandardScaler()
        elif method == 'minmax':
            scaler = MinMaxScaler()
        elif method == 'robust':
            scaler = RobustScaler()
        else:
            raise ValueError(f"Unknown normalization method: {method}")
        
        normalized_features = scaler.fit_transform(features)
        
        app_logger.info(f"Features normalized using {method} method")
        
        return normalized_features 