"""
Text preprocessing module for AI Misuse Detection System.
Handles text cleaning, normalization, and feature extraction.
"""
import re
import string
import nltk
from typing import List, Dict, Any, Optional
from nltk.corpus import stopwords
from nltk.stem import PorterStemmer, WordNetLemmatizer
from nltk.tokenize import word_tokenize, sent_tokenize
import emoji
from src.utils.config import config
from src.utils.logger import app_logger

# Download required NLTK data
try:
    nltk.data.find('tokenizers/punkt')
except LookupError:
    nltk.download('punkt')

try:
    nltk.data.find('corpora/stopwords')
except LookupError:
    nltk.download('stopwords')

try:
    nltk.data.find('corpora/wordnet')
except LookupError:
    nltk.download('wordnet')


class TextPreprocessor:
    """
    Text preprocessing pipeline for AI misuse detection.
    
    This class handles:
    - Text cleaning and normalization
    - Tokenization
    - Stop word removal
    - Stemming/lemmatization
    - Feature extraction
    """
    
    def __init__(self):
        """Initialize the text preprocessor."""
        self.stop_words = set(stopwords.words('english'))
        self.stemmer = PorterStemmer()
        self.lemmatizer = WordNetLemmatizer()
        
        # Load configuration
        self.max_length = config.get('model.max_length', 512)
        self.lowercase = config.get('model.lowercase', True)
        self.remove_stopwords = config.get('model.remove_stopwords', True)
        self.remove_punctuation = config.get('model.remove_punctuation', True)
        
        app_logger.info("TextPreprocessor initialized")
    
    def clean_text(self, text: str) -> str:
        """
        Clean and normalize text.
        
        Args:
            text: Input text to clean
            
        Returns:
            Cleaned text
        """
        if not text or not isinstance(text, str):
            return ""
        
        # Convert to lowercase if configured
        if self.lowercase:
            text = text.lower()
        
        # Remove emojis
        text = emoji.replace_emoji(text, '')
        
        # Remove extra whitespace
        text = re.sub(r'\s+', ' ', text)
        
        # Remove special characters but keep basic punctuation
        if self.remove_punctuation:
            text = re.sub(r'[^\w\s]', '', text)
        
        # Strip leading/trailing whitespace
        text = text.strip()
        
        return text
    
    def tokenize_text(self, text: str) -> List[str]:
        """
        Tokenize text into words.
        
        Args:
            text: Input text
            
        Returns:
            List of tokens
        """
        return word_tokenize(text)
    
    def remove_stop_words(self, tokens: List[str]) -> List[str]:
        """
        Remove stop words from token list.
        
        Args:
            tokens: List of tokens
            
        Returns:
            Tokens with stop words removed
        """
        if not self.remove_stopwords:
            return tokens
        
        return [token for token in tokens if token.lower() not in self.stop_words]
    
    def stem_tokens(self, tokens: List[str]) -> List[str]:
        """
        Apply stemming to tokens.
        
        Args:
            tokens: List of tokens
            
        Returns:
            Stemmed tokens
        """
        return [self.stemmer.stem(token) for token in tokens]
    
    def lemmatize_tokens(self, tokens: List[str]) -> List[str]:
        """
        Apply lemmatization to tokens.
        
        Args:
            tokens: List of tokens
            
        Returns:
            Lemmatized tokens
        """
        return [self.lemmatizer.lemmatize(token) for token in tokens]
    
    def preprocess_text(self, text: str, use_stemming: bool = False, use_lemmatization: bool = True) -> str:
        """
        Complete text preprocessing pipeline.
        
        Args:
            text: Input text
            use_stemming: Whether to use stemming
            use_lemmatization: Whether to use lemmatization
            
        Returns:
            Preprocessed text
        """
        # Clean text
        cleaned_text = self.clean_text(text)
        
        # Tokenize
        tokens = self.tokenize_text(cleaned_text)
        
        # Remove stop words
        tokens = self.remove_stop_words(tokens)
        
        # Apply stemming or lemmatization
        if use_stemming:
            tokens = self.stem_tokens(tokens)
        elif use_lemmatization:
            tokens = self.lemmatize_tokens(tokens)
        
        # Join tokens back into text
        processed_text = ' '.join(tokens)
        
        # Truncate if too long
        if len(processed_text) > self.max_length:
            processed_text = processed_text[:self.max_length]
        
        return processed_text
    
    def extract_features(self, text: str) -> Dict[str, Any]:
        """
        Extract text features for analysis.
        
        Args:
            text: Input text
            
        Returns:
            Dictionary of extracted features
        """
        features = {}
        
        # Basic statistics
        features['length'] = len(text)
        features['word_count'] = len(text.split())
        features['sentence_count'] = len(sent_tokenize(text))
        
        # Character statistics
        features['uppercase_count'] = sum(1 for c in text if c.isupper())
        features['lowercase_count'] = sum(1 for c in text if c.islower())
        features['digit_count'] = sum(1 for c in text if c.isdigit())
        features['punctuation_count'] = sum(1 for c in text if c in string.punctuation)
        
        # Average word length
        words = text.split()
        if words:
            features['avg_word_length'] = sum(len(word) for word in words) / len(words)
        else:
            features['avg_word_length'] = 0
        
        # Emoji count
        try:
            features['emoji_count'] = len(emoji.emoji_list(text))
        except Exception:
            features['emoji_count'] = 0
        
        return features
    
    def batch_preprocess(self, texts: List[str]) -> List[str]:
        """
        Preprocess a batch of texts.
        
        Args:
            texts: List of input texts
            
        Returns:
            List of preprocessed texts
        """
        processed_texts = []
        
        for i, text in enumerate(texts):
            try:
                processed_text = self.preprocess_text(text)
                processed_texts.append(processed_text)
                
                if (i + 1) % 100 == 0:
                    app_logger.info(f"Processed {i + 1}/{len(texts)} texts")
                    
            except Exception as e:
                app_logger.error(f"Error preprocessing text {i}: {e}")
                processed_texts.append("")
        
        return processed_texts 