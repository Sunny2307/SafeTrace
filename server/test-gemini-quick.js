require('dotenv').config();

// Set the API key directly for testing
process.env.GEMINI_API_KEY = "AIzaSyBQ95RQbBjEou8mjwxSKNe9jStrLXJEtDg";

const geminiService = require('./geminiService');

async function testGemini() {
  console.log('🧪 Testing Gemini Service...\n');
  
  try {
    // Test the service
    const response = await geminiService.generateResponse("Hello, how are you?");
    console.log('✅ Gemini Service Response:');
    console.log(response);
    
    // Test API status
    const status = await geminiService.getApiStatus();
    console.log('\n📊 API Status:');
    console.log(status);
    
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

testGemini().catch(console.error);
