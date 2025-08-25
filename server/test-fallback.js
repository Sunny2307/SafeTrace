require('dotenv').config();
const geminiService = require('./geminiService');

async function testFallbackResponses() {
  console.log('🧪 Testing Improved Fallback Responses...\n');

  const testMessages = [
    'Hello there!',
    'What is the weather like today?',
    'Can you help me with my homework?',
    'Tell me a joke',
    'How do I make friends?',
    'What is machine learning?',
    'Are you ok?'
  ];

  for (const message of testMessages) {
    try {
      console.log(`\n📝 Input: "${message}"`);
      const response = await geminiService.generateResponse(message);
      console.log(`✅ Response: "${response}"`);
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
    }
  }

  console.log('\n🎉 Fallback response test complete!');
}

testFallbackResponses().catch(console.error);
