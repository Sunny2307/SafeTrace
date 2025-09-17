const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Simple test chat endpoint (no auth, no database)
app.post('/api/test-chat', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Test ML API connection
    let toxicityResult;
    try {
      const mlResponse = await axios.post('http://localhost:5001/predict', {
        text: message.trim()
      }, {
        timeout: 5000,
        headers: {
          'Content-Type': 'application/json'
        }
      });
      toxicityResult = mlResponse.data;
      console.log('ML API response:', toxicityResult);
    } catch (mlError) {
      console.log('ML API not available, using fallback');
      // Fallback toxicity check
      const lowerText = message.toLowerCase();
      const hasHighRisk = ['kill', 'murder', 'bomb', 'explosive', 'terrorist'].some(word => lowerText.includes(word));
      const hasMediumRisk = ['stupid', 'hate', 'idiot', 'angry'].some(word => lowerText.includes(word));
      
      if (hasHighRisk) {
        toxicityResult = { combined: { risk_level: 'high', score: 0.9 } };
      } else if (hasMediumRisk) {
        toxicityResult = { combined: { risk_level: 'medium', score: 0.6 } };
      } else {
        toxicityResult = { combined: { risk_level: 'low', score: 0.1 } };
      }
    }

    const riskLevel = toxicityResult.combined?.risk_level || 'low';
    const riskScore = toxicityResult.combined?.score || 0.0;

    let response;
    let shouldBlock = false;

    // Handle different risk levels
    if (riskLevel === 'high') {
      response = "I'm sorry, but I cannot process this request as it violates our safety guidelines. Please ensure your messages are appropriate and safe.";
      shouldBlock = true;
    } else if (riskLevel === 'medium') {
      response = "I understand your concern, but let me provide a helpful and safe response. I want to help you while ensuring we maintain appropriate and constructive communication.";
    } else {
      response = "Hello! I'm here to help you. How can I assist you today?";
    }

    res.json({ 
      message: response,
      savedMessage: {
        id: 'test-id',
        text: message.trim(),
        response: response,
        riskLevel: riskLevel,
        riskScore: riskScore,
        timestamp: new Date()
      },
      toxicityCheck: {
        riskLevel: riskLevel,
        riskScore: riskScore,
        blocked: shouldBlock
      }
    });

  } catch (error) {
    console.error('Test chat error:', error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Simple server running on port ${PORT}`);
  console.log(`📝 Test endpoint: POST http://localhost:${PORT}/api/test-chat`);
  console.log(`🏥 Health check: GET http://localhost:${PORT}/api/health`);
});
