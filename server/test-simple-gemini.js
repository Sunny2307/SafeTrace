require('dotenv').config();

async function testGeminiSimple() {
  console.log('🧪 Testing Gemini 2.5 Pro API...\n');
  
  try {
    // Test the API key directly
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    console.log('✅ GoogleGenerativeAI imported successfully');
    console.log('🔑 API Key:', process.env.GEMINI_API_KEY ? 'Configured' : 'Not configured');
    
    // Try Gemini 2.5 Pro models first
    const models = ['gemini-2.0-pro', 'gemini-1.5-pro', 'gemini-pro'];
    
    for (const modelName of models) {
      try {
        console.log(`\n🔄 Testing model: ${modelName}`);
        const model = genAI.getGenerativeModel({ model: modelName });
        
        const result = await model.generateContent("Hello, how are you?");
        const response = await result.response;
        const text = response.text();
        
        console.log(`✅ Model ${modelName} works!`);
        console.log(`📝 Response: ${text.substring(0, 100)}...`);
        
        // If we get here, the model works
        console.log(`\n🎉 Success! Using model: ${modelName}`);
        return modelName;
      } catch (error) {
        if (error.message.includes('429') || error.message.includes('quota')) {
          console.log(`⚠️  Model ${modelName} rate limited: ${error.message}`);
          console.log('   This is expected for free tier. Pro users should have higher limits.');
        } else if (error.message.includes('404') || error.message.includes('not found')) {
          console.log(`❌ Model ${modelName} not found: ${error.message}`);
        } else {
          console.log(`❌ Model ${modelName} failed: ${error.message}`);
        }
      }
    }
    
    console.log('\n❌ No working models found. Check your API key and plan.');
    
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

testGeminiSimple().catch(console.error);
