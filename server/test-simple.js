const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const app = express();
const prisma = new PrismaClient();
const PORT = 5002; // Use different port for testing

// Middleware
app.use(cors());
app.use(express.json());

// Test database connection
app.get('/test-db', async (req, res) => {
  try {
    await prisma.$connect();
    res.json({ status: 'OK', message: 'Database connected successfully' });
  } catch (error) {
    res.status(500).json({ status: 'ERROR', message: error.message });
  }
});

// Test ML API connection
app.get('/test-ml', async (req, res) => {
  try {
    const axios = require('axios');
    const response = await axios.get('http://localhost:5001/health', { timeout: 5000 });
    res.json({ status: 'OK', message: 'ML API connected', data: response.data });
  } catch (error) {
    res.status(500).json({ status: 'ERROR', message: error.message });
  }
});

// Simple chat endpoint without ML
app.post('/test-chat', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Simple response without ML or database
    const response = `You said: "${message}". This is a test response.`;
    
    res.json({ 
      message: response,
      savedMessage: {
        id: 'test-id',
        text: message,
        response: response,
        riskLevel: 'low',
        riskScore: 0.1,
        timestamp: new Date()
      },
      toxicityCheck: {
        riskLevel: 'low',
        riskScore: 0.1,
        blocked: false
      }
    });

  } catch (error) {
    console.error('Test chat error:', error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Test server is running' });
});

app.listen(PORT, () => {
  console.log(`Test server running on port ${PORT}`);
  console.log(`Test endpoints:`);
  console.log(`  GET  /health - Health check`);
  console.log(`  GET  /test-db - Test database connection`);
  console.log(`  GET  /test-ml - Test ML API connection`);
  console.log(`  POST /test-chat - Test chat without ML`);
});
