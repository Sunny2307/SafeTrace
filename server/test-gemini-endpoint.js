const express = require('express');
const cors = require('cors');
const geminiService = require('./geminiService');
require('dotenv').config();

const app = express();
const PORT = 5001;

// Middleware
app.use(cors());
app.use(express.json());

// Test Gemini endpoint
app.post('/api/test-gemini', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    console.log('📝 Testing Gemini with message:', message);
    
    // Test basic response
    const response = await geminiService.generateResponse(message.trim());
    
    console.log('✅ Gemini response:', response);
    
    res.json({ 
      message: response,
      input: message.trim(),
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Test Gemini error:', error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// Gemini status endpoint
app.get('/api/gemini-status', async (req, res) => {
  try {
    const status = await geminiService.getApiStatus();
    res.json(status);
  } catch (error) {
    console.error('Gemini status error:', error);
    res.status(500).json({ error: 'Failed to get Gemini status' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Gemini test server is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🧪 Gemini test server running on port ${PORT}`);
  console.log(`📝 Test endpoint: POST http://localhost:${PORT}/api/test-gemini`);
  console.log(`📊 Status endpoint: GET http://localhost:${PORT}/api/gemini-status`);
});
