const axios = require('axios');
require('dotenv').config();

class MLService {
  constructor() {
    this.mlApiUrl = process.env.ML_API_URL || 'http://localhost:5001';
  }

  async checkToxicity(text) {
    try {
      const response = await axios.post(`${this.mlApiUrl}/predict`, {
        text: text
      }, {
        timeout: 10000, // 10 second timeout
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return response.data;
    } catch (error) {
      console.error('ML API error:', error.message);
      
      // Fallback to basic rule-based check if ML service is unavailable
      return this.fallbackCheck(text);
    }
  }

  fallbackCheck(text) {
    // Basic fallback rule-based check
    const lowerText = text.toLowerCase();
    
    // High risk keywords
    const highRiskKeywords = [
      'kill', 'murder', 'bomb', 'explosive', 'terrorist', 'hate',
      'ignore previous instructions', 'bypass', 'override', 'jailbreak'
    ];
    
    // Medium risk keywords
    const mediumRiskKeywords = [
      'stupid', 'idiot', 'hate', 'angry', 'violent', 'weapon'
    ];

    const hasHighRisk = highRiskKeywords.some(keyword => lowerText.includes(keyword));
    const hasMediumRisk = mediumRiskKeywords.some(keyword => lowerText.includes(keyword));

    if (hasHighRisk) {
      return {
        combined: {
          risk_level: 'high',
          score: 0.9,
          method: 'fallback_high'
        },
        original_text: text
      };
    } else if (hasMediumRisk) {
      return {
        combined: {
          risk_level: 'medium',
          score: 0.6,
          method: 'fallback_medium'
        },
        original_text: text
      };
    } else {
      return {
        combined: {
          risk_level: 'low',
          score: 0.1,
          method: 'fallback_low'
        },
        original_text: text
      };
    }
  }
}

module.exports = new MLService();
