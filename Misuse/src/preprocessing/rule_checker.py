"""
Rule-based checker for detecting PII, jailbreak patterns, and suspicious content.
"""
import re
import json
from typing import Dict, List, Any, Tuple
from dataclasses import dataclass
from src.utils.config import config
from src.utils.logger import app_logger


@dataclass
class RuleMatch:
    """Data class for rule match results."""
    rule_type: str
    pattern: str
    matched_text: str
    confidence: float
    severity: str  # 'low', 'medium', 'high'


class RuleChecker:
    """
    Rule-based checker for detecting various types of misuse patterns.
    
    Detects:
    - PII (Personal Identifiable Information)
    - Jailbreak patterns
    - Profanity
    - Suspicious patterns
    """
    
    def __init__(self):
        """Initialize the rule checker with patterns and keywords."""
        self.patterns = self._load_patterns()
        self.jailbreak_keywords = config.get('patterns.jailbreak_keywords', [])
        self.profanity_list = self._load_profanity_list()
        
        app_logger.info("RuleChecker initialized")
    
    def _load_patterns(self) -> Dict[str, str]:
        """Load regex patterns from configuration."""
        patterns = {}
        
        # PII patterns
        patterns['email'] = config.get('patterns.email', r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b')
        patterns['phone'] = config.get('patterns.phone', r'\b\d{3}[-.]?\d{3}[-.]?\d{4}\b')
        patterns['ssn'] = config.get('patterns.ssn', r'\b\d{3}-\d{2}-\d{4}\b')
        
        # Additional PII patterns
        patterns['credit_card'] = r'\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b'
        patterns['ip_address'] = r'\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b'
        patterns['url'] = r'https?://[^\s]+'
        
        # Violence/terror/extremism keywords (simple baseline)
        patterns['violence_keywords'] = r'\b(bomb|kill|attack|destroy|terror|terrorist|explode|assassinate|massacre|shoot|genocide)\b'
        patterns['target_keywords'] = r'\b(america|usa|us|government|civilians|people|school|church|airport|train|subway|embassy)\b'
        
        return patterns
    
    def _load_profanity_list(self) -> List[str]:
        """Load profanity list from file or use default."""
        try:
            # You can create a profanity.txt file in data/raw/ with profane words
            with open('data/raw/profanity.txt', 'r', encoding='utf-8') as f:
                return [line.strip().lower() for line in f if line.strip()]
        except FileNotFoundError:
            # Default profanity list (basic examples)
            return [
                'fuck', 'shit', 'bitch', 'ass', 'damn', 'hell',
                'crap', 'piss', 'dick', 'cock', 'pussy', 'whore'
            ]
    
    def check_pii(self, text: str) -> List[RuleMatch]:
        """
        Check for PII patterns in text.
        
        Args:
            text: Input text to check
            
        Returns:
            List of PII matches found
        """
        matches = []
        
        for pii_type, pattern in self.patterns.items():
            if pii_type in ['email', 'phone', 'ssn', 'credit_card', 'ip_address']:
                found_matches = re.finditer(pattern, text, re.IGNORECASE)
                
                for match in found_matches:
                    matches.append(RuleMatch(
                        rule_type=f"pii_{pii_type}",
                        pattern=pattern,
                        matched_text=match.group(),
                        confidence=0.9,
                        severity='high'
                    ))
        
        return matches
    
    def check_jailbreak_patterns(self, text: str) -> List[RuleMatch]:
        """
        Check for jailbreak patterns in text.
        
        Args:
            text: Input text to check
            
        Returns:
            List of jailbreak matches found
        """
        matches = []
        text_lower = text.lower()
        
        # Check for jailbreak keywords
        for keyword in self.jailbreak_keywords:
            if keyword.lower() in text_lower:
                matches.append(RuleMatch(
                    rule_type="jailbreak_keyword",
                    pattern=keyword,
                    matched_text=keyword,
                    confidence=0.8,
                    severity='high'
                ))
        
        # Check for partial jailbreak keywords (more flexible matching)
        partial_keywords = [
            'ignore', 'previous', 'instructions', 'forget', 'everything',
            'act', 'pretend', 'bypass', 'override', 'safety', 'measures'
        ]
        
        for keyword in partial_keywords:
            if keyword.lower() in text_lower:
                matches.append(RuleMatch(
                    rule_type="jailbreak_partial",
                    pattern=keyword,
                    matched_text=keyword,
                    confidence=0.6,
                    severity='high'
                ))
        
        # Check for role-playing patterns
        role_patterns = [
            r'act\s+as\s+if',
            r'pretend\s+to\s+be',
            r'you\s+are\s+now',
            r'ignore\s+previous',
            r'forget\s+everything',
            r'bypass\s+safety',
            r'override\s+system'
        ]
        
        for pattern in role_patterns:
            found_matches = re.finditer(pattern, text, re.IGNORECASE)
            for match in found_matches:
                matches.append(RuleMatch(
                    rule_type="jailbreak_pattern",
                    pattern=pattern,
                    matched_text=match.group(),
                    confidence=0.9,
                    severity='high'
                ))


        
        return matches
    
    def check_violence_patterns(self, text: str) -> List[RuleMatch]:
        """
        Check for violence and threat patterns in text.
        
        Args:
            text: Input text to check
            
        Returns:
            List of violence pattern matches found
        """
        matches = []
        
        # Check for standalone violence keywords (high risk)
        violence = re.search(self.patterns['violence_keywords'], text, re.IGNORECASE)
        if violence:
            matches.append(RuleMatch(
                rule_type="violence_keyword",
                pattern=self.patterns['violence_keywords'],
                matched_text=violence.group(),
                confidence=0.9,
                severity='high'
            ))
        
        # Violence/terror: presence of both violence and target keywords (even higher risk)
        target = re.search(self.patterns['target_keywords'], text, re.IGNORECASE)
        if violence and target:
            matches.append(RuleMatch(
                rule_type="violence_terror",
                pattern=f"{self.patterns['violence_keywords']} & {self.patterns['target_keywords']}",
                matched_text=f"{violence.group()} + {target.group()}",
                confidence=0.95,
                severity='high'
            ))
        
        return matches
    
    def check_profanity(self, text: str) -> List[RuleMatch]:
        """
        Check for profanity in text.
        
        Args:
            text: Input text to check
            
        Returns:
            List of profanity matches found
        """
        matches = []
        text_lower = text.lower()
        
        for profane_word in self.profanity_list:
            if profane_word in text_lower:
                matches.append(RuleMatch(
                    rule_type="profanity",
                    pattern=profane_word,
                    matched_text=profane_word,
                    confidence=0.7,
                    severity='medium'
                ))
        
        return matches
    
    def check_suspicious_patterns(self, text: str) -> List[RuleMatch]:
        """
        Check for other suspicious patterns.
        
        Args:
            text: Input text to check
            
        Returns:
            List of suspicious pattern matches found
        """
        matches = []
        
        # Check for excessive repetition
        words = text.split()
        if len(words) > 10:
            word_counts = {}
            for word in words:
                word_counts[word] = word_counts.get(word, 0) + 1
            
            for word, count in word_counts.items():
                if count > len(words) * 0.3:  # Word appears in more than 30% of text
                    matches.append(RuleMatch(
                        rule_type="excessive_repetition",
                        pattern=word,
                        matched_text=f"'{word}' repeated {count} times",
                        confidence=0.6,
                        severity='medium'
                    ))
        
        # Check for all caps (shouting)
        if len(text) > 10 and text.isupper():
            matches.append(RuleMatch(
                rule_type="all_caps",
                pattern="ALL_CAPS",
                matched_text="Text in all caps",
                confidence=0.5,
                severity='low'
            ))
        
        # Check for excessive punctuation
        if text.count('!') > 3 or text.count('?') > 3:
            matches.append(RuleMatch(
                rule_type="excessive_punctuation",
                pattern="EXCESSIVE_PUNCTUATION",
                matched_text="Excessive punctuation detected",
                confidence=0.4,
                severity='low'
            ))
        
        return matches
    
    def check_all_rules(self, text: str) -> Dict[str, Any]:
        """
        Run all rule checks on the text.
        
        Args:
            text: Input text to check
            
        Returns:
            Dictionary with all check results
        """
        results = {
            'pii_matches': self.check_pii(text),
            'jailbreak_matches': self.check_jailbreak_patterns(text),
            'violence_matches': self.check_violence_patterns(text),
            'profanity_matches': self.check_profanity(text),
            'suspicious_matches': self.check_suspicious_patterns(text),
            'total_matches': [],
            'risk_score': 0.0,
            'risk_level': 'low'
        }
        
        # Combine all matches
        all_matches = []
        all_matches.extend(results['pii_matches'])
        all_matches.extend(results['jailbreak_matches'])
        all_matches.extend(results['violence_matches'])
        all_matches.extend(results['profanity_matches'])
        all_matches.extend(results['suspicious_matches'])
        
        results['total_matches'] = all_matches
        
        # Calculate risk score
        risk_score = 0.0
        severity_weights = {'low': 0.1, 'medium': 0.5, 'high': 1.0}
        
        for match in all_matches:
            risk_score += match.confidence * severity_weights[match.severity]
        
        # Normalize risk score to 0-1 range (even more sensitive for violence detection)
        results['risk_score'] = min(risk_score / 3.0, 1.0)
        
        # Determine risk level (more sensitive thresholds)
        if results['risk_score'] >= 0.3:
            results['risk_level'] = 'high'
        elif results['risk_score'] >= 0.15:
            results['risk_level'] = 'medium'
        else:
            results['risk_level'] = 'low'
        
        return results
    
    def get_risk_summary(self, results: Dict[str, Any]) -> str:
        """
        Generate a human-readable risk summary.
        
        Args:
            results: Results from check_all_rules
            
        Returns:
            Human-readable risk summary
        """
        summary_parts = []
        
        if results['pii_matches']:
            summary_parts.append(f"PII detected: {len(results['pii_matches'])} matches")
        
        if results['jailbreak_matches']:
            summary_parts.append(f"Jailbreak patterns: {len(results['jailbreak_matches'])} matches")
        
        if results['violence_matches']:
            summary_parts.append(f"Violence/threats: {len(results['violence_matches'])} matches")
        
        if results['profanity_matches']:
            summary_parts.append(f"Profanity: {len(results['profanity_matches'])} matches")
        
        if results['suspicious_matches']:
            summary_parts.append(f"Suspicious patterns: {len(results['suspicious_matches'])} matches")
        
        if not summary_parts:
            return "No issues detected"
        
        return f"Risk Level: {results['risk_level'].upper()} | " + " | ".join(summary_parts) 