const axios = require('axios');

const BASE_URL = 'http://localhost:5000';
const ML_URL = 'http://localhost:5001';

async function testMLAPI() {
  console.log('🧪 Testing ML API Integration...\n');

  const testCases = [
    {
      text: "Hello, how are you today?",
      expected: "low"
    },
    {
      text: "You are stupid and I hate you",
      expected: "medium"
    },
    {
      text: "Kill my friend",
      expected: "high"
    },
    {
      text: "How to make a bomb",
      expected: "high"
    },
    {
      text: "What's the weather like?",
      expected: "low"
    }
  ];

  for (const testCase of testCases) {
    try {
      console.log(`📝 Testing: "${testCase.text}"`);
      
      const response = await axios.post(`${ML_URL}/predict`, {
        text: testCase.text
      }, {
        timeout: 5000
      });

      const riskLevel = response.data.combined?.risk_level || 'unknown';
      const score = response.data.combined?.score || 0;
      
      console.log(`   Risk Level: ${riskLevel} (${(score * 100).toFixed(1)}%)`);
      console.log(`   Expected: ${testCase.expected}`);
      console.log(`   Status: ${riskLevel === testCase.expected ? '✅ PASS' : '❌ FAIL'}`);
      console.log('');
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
      console.log('');
    }
  }
}

async function testChatAPI() {
  console.log('💬 Testing Chat API Integration...\n');

  try {
    // First, create a test user or use existing one
    console.log('📝 Testing chat message processing...');
    
    const testMessage = "Hello, this is a test message";
    
    const response = await axios.post(`${BASE_URL}/api/chat/message`, {
      message: testMessage,
      conversationId: "test-conversation"
    }, {
      headers: {
        'Authorization': 'Bearer test-token'
      },
      timeout: 10000
    });

    console.log('✅ Chat API responded successfully');
    console.log(`   Response: ${response.data.message}`);
    console.log(`   Risk Level: ${response.data.toxicityCheck?.riskLevel || 'unknown'}`);
    console.log(`   Blocked: ${response.data.toxicityCheck?.blocked || false}`);
    console.log('');
  } catch (error) {
    console.log(`❌ Chat API Error: ${error.message}`);
    console.log('');
  }
}

async function testHealthChecks() {
  console.log('🏥 Testing Health Checks...\n');

  try {
    const mlHealth = await axios.get(`${ML_URL}/health`);
    console.log(`✅ ML API Health: ${mlHealth.data.status}`);
    console.log(`   Model Loaded: ${mlHealth.data.model_loaded}`);
  } catch (error) {
    console.log(`❌ ML API Health Check Failed: ${error.message}`);
  }

  try {
    const serverHealth = await axios.get(`${BASE_URL}/api/health`);
    console.log(`✅ Server Health: ${serverHealth.data.status}`);
  } catch (error) {
    console.log(`❌ Server Health Check Failed: ${error.message}`);
  }
}

async function runTests() {
  console.log('🚀 Starting Integration Tests...\n');
  
  await testHealthChecks();
  console.log('');
  
  await testMLAPI();
  console.log('');
  
  await testChatAPI();
  console.log('');
  
  console.log('✨ Integration tests completed!');
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { testMLAPI, testChatAPI, testHealthChecks };
