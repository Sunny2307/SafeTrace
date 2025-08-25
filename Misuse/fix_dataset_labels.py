"""
Fix Dataset Labels Script
Ensures consistent numeric labeling for training.
"""
import pandas as pd
import numpy as np
from src.utils.logger import app_logger

def fix_dataset_labels():
    """Fix dataset labels to ensure consistent numeric labeling."""
    app_logger.info("Fixing dataset labels...")
    
    # Load datasets
    train_df = pd.read_csv('data/processed/train_balanced.csv')
    val_df = pd.read_csv('data/processed/val_balanced.csv')
    test_df = pd.read_csv('data/processed/test_balanced.csv')
    
    # Define label mapping
    label_mapping = {
        'low_risk': 0,
        'medium_risk': 1,
        'high_risk': 2,
        0: 0,
        1: 1,
        2: 2,
        '0': 0,
        '1': 1,
        '2': 2
    }
    
    def convert_labels(df):
        """Convert risk_level to numeric labels."""
        # Convert to string first to handle mixed types
        df['risk_level'] = df['risk_level'].astype(str)
        
        # Map labels
        df['label'] = df['risk_level'].map(label_mapping)
        
        # Fill any missing values with 0 (low risk)
        df['label'] = df['label'].fillna(0).astype(int)
        
        return df
    
    # Fix labels for all datasets
    train_df = convert_labels(train_df)
    val_df = convert_labels(val_df)
    test_df = convert_labels(test_df)
    
    # Verify the conversion
    print("Train dataset labels:", train_df['label'].value_counts().sort_index().to_dict())
    print("Val dataset labels:", val_df['label'].value_counts().sort_index().to_dict())
    print("Test dataset labels:", test_df['label'].value_counts().sort_index().to_dict())
    
    # Save fixed datasets
    train_df.to_csv('data/processed/train_balanced_fixed.csv', index=False)
    val_df.to_csv('data/processed/val_balanced_fixed.csv', index=False)
    test_df.to_csv('data/processed/test_balanced_fixed.csv', index=False)
    
    app_logger.info("Dataset labels fixed and saved!")
    
    return train_df, val_df, test_df

if __name__ == "__main__":
    fix_dataset_labels()
