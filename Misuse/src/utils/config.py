"""
Configuration utility for loading and managing project settings.
"""
import yaml
import os
from pathlib import Path
from typing import Dict, Any, Optional

class Config:
    """Configuration manager for the AI Misuse Detection System."""
    
    def __init__(self, config_path: str = "config.yaml"):
        """
        Initialize configuration from YAML file with fallback defaults.
        
        Args:
            config_path: Path to the configuration file
        """
        self.config_path = config_path
        self.config = self._load_config()
        
    def _load_config(self) -> Dict[str, Any]:
        """Load configuration from YAML file with fallback defaults."""
        default_config = {
            'data': {
                'raw_dir': 'data/raw',
                'models_dir': 'data/models'
            }
        }
        
        try:
            with open(self.config_path, 'r', encoding='utf-8') as file:
                config = yaml.safe_load(file) or {}
            # Merge default config with loaded config, prioritizing loaded values
            return {**default_config, **config}
        except FileNotFoundError:
            print(f"Warning: Configuration file not found: {self.config_path}. Using default settings.")
            return default_config
        except yaml.YAMLError as e:
            print(f"Warning: Error parsing configuration file: {e}. Using default settings.")
            return default_config
    
    def get(self, key: str, default: Any = None) -> Any:
        """
        Get configuration value using dot notation.
        
        Args:
            key: Configuration key (e.g., 'model.max_length')
            default: Default value if key not found
            
        Returns:
            Configuration value
        """
        keys = key.split('.')
        value = self.config
        
        try:
            for k in keys:
                value = value[k]
            return value
        except (KeyError, TypeError):
            return default
    
    def get_data_path(self, subpath: str = "") -> str:
        """
        Get data directory path.
        
        Args:
            subpath: Subdirectory within data folder
            
        Returns:
            Full path to data directory
        """
        base_path = self.get('data.raw_dir', 'data/raw')
        if subpath:
            return os.path.join(base_path, subpath)
        return base_path
    
    def get_model_path(self, filename: str = "") -> str:
        """
        Get model directory path.
        
        Args:
            filename: Model filename
            
        Returns:
            Full path to model file or directory
        """
        base_path = self.get('data.models_dir', 'data/models')
        if filename:
            return os.path.join(base_path, filename)
        return base_path


# Global configuration instance
config = Config()