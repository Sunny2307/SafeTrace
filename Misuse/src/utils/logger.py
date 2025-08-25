"""
Logging utility for the AI Misuse Detection System.
"""
import logging
import os
from pathlib import Path
from loguru import logger
from src.utils.config import config


def setup_logger():
    """
    Setup logging configuration for the application.
    """
    # Remove default logger
    logger.remove()
    
    # Get log level from config
    log_level = config.get('logging.level', 'INFO')
    log_file = config.get('logging.file', 'logs/app.log')
    
    # Create logs directory if it doesn't exist
    log_dir = Path(log_file).parent
    log_dir.mkdir(parents=True, exist_ok=True)
    
    # Add console handler
    logger.add(
        lambda msg: print(msg, end=""),
        level=log_level,
        format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - <level>{message}</level>"
    )
    
    # Add file handler
    logger.add(
        log_file,
        level=log_level,
        format="{time:YYYY-MM-DD HH:mm:ss} | {level: <8} | {name}:{function}:{line} - {message}",
        rotation="10 MB",
        retention="7 days"
    )
    
    return logger


# Initialize logger
app_logger = setup_logger() 