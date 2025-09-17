require('dotenv').config();

async function testGemini20Flash() {
  console.log('🧪 Testing Gemini 2.0 Flash API...\n');
  
  try {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    console.log('✅ GoogleGenerativeAI imported successfully');
    console.log('🔑 API Key:', process.env.GEMINI_API_KEY ? 'Configured' : 'Not configured');
    
    // Test the Gemini 2.0 Flash model
    const modelName = "gemini-2.0-flash";
    console.log(`\n🔄 Testing Gemini 2.0 Flash with model: ${modelName}`);
    
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      
      const result = await model.generateContent("Hello, I'm testing Gemini 2.0 Flash. Can you confirm you're working?");
      const response = await result.response;
      const text = response.text();
      
      console.log(`✅ Gemini 2.0 Flash is working!`);
      console.log(`📝 Response: ${text}`);
      console.log(`\n🎉 Success! Your Gemini 2.0 Flash API is working correctly.`);
      console.log(`⚡ Flash model provides faster responses and better efficiency.`);
      
    } catch (error) {
      if (error.message.includes('429') || error.message.includes('quota')) {
        console.log(`⚠️  Rate limited: ${error.message}`);
        console.log('💡 This means your API key is working, but you\'ve hit the rate limit.');
        console.log('   Pro users: Check your billing status.');
        console.log('   Free tier: Wait for quota reset.');
      } else if (error.message.includes('404') || error.message.includes('not found')) {
        console.log(`❌ Model not found: ${error.message}`);
        console.log('💡 The model name might be different in the current API version.');
        console.log('🔄 Trying alternative Flash models...');
        
        // Try alternative Flash models
        const alternativeModels = ['gemini-1.5-flash', 'gemini-2.0-flash', 'gemini-1.5-pro'];
        for (const altModel of alternativeModels) {
          try {
            console.log(`\n🔄 Trying: ${altModel}`);
            const altModelInstance = genAI.getGenerativeModel({ model: altModel });
            const altResult = await altModelInstance.generateContent("Hello");
            const altResponse = await altResult.response;
            console.log(`✅ ${altModel} - WORKS!`);
            console.log(`📝 Sample: ${altResponse.text().substring(0, 50)}...`);
            break;
          } catch (altError) {
            console.log(`❌ ${altModel} - Failed`);
          }
        }
      } else {
        console.log(`❌ Error: ${error.message}`);
      }
    }
    
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

testGemini20Flash().catch(console.error);
