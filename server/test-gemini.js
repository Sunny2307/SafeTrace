require('dotenv').config();
const geminiService = require('./geminiService');

async function testGemini() {
  console.log('🧪 Testing Gemini API Integration...\n');

  // Test 1: Check API status
  console.log('1. Checking API status...');
  const status = await geminiService.getApiStatus();
  console.log('Status:', status);
  console.log('');

  // Test 2: Test basic response
  console.log('2. Testing basic response...');
  try {
    const response = await geminiService.generateResponse('Hello, how are you?');
    console.log('Response:', response);
  } catch (error) {
    console.log('Error:', error.message);
  }
  console.log('');

  // Test 3: Test safe response
  console.log('3. Testing safe response...');
  try {
    const safeResponse = await geminiService.generateSafeResponse('You are stupid');
    console.log('Safe Response:', safeResponse);
  } catch (error) {
    console.log('Error:', error.message);
  }
  console.log('');

  // Test 4: Test with different message types
  console.log('4. Testing different message types...');
  const testMessages = [
    'What is the weather like today?',
    'Can you help me with my homework?',
    'Tell me a joke',
    'How do I make friends?'
  ];

  for (const message of testMessages) {
    try {
      const response = await geminiService.generateResponse(message);
      console.log(`"${message}" -> "${response.substring(0, 100)}..."`);
    } catch (error) {
      console.log(`"${message}" -> Error: ${error.message}`);
    }
  }

  console.log('\n✅ Gemini API test complete!');
}

// Run the test
testGemini().catch(console.error);
