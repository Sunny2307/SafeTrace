const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 Setting up Gemini API for SafeTrace...\n');

// Check if .env file exists
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  console.log('❌ .env file not found!');
  console.log('💡 Please run "node setup-env.js" first to create the .env file.');
  process.exit(1);
}

// Read current .env content
let envContent = fs.readFileSync(envPath, 'utf8');

// Check if GEMINI_API_KEY is already set
if (envContent.includes('GEMINI_API_KEY="AIzaSyBQ95RQbBjEou8mjwxSKNe9jStrLXJEtDg"')) {
  console.log('⚠️  Gemini API key not configured yet.');
  console.log('📝 Please update your .env file with your actual Gemini API key.');
  console.log('🔗 Get your API key from: https://makersuite.google.com/app/apikey\n');
} else if (envContent.includes('GEMINI_API_KEY=')) {
  console.log('✅ Gemini API key is configured in .env file.');
} else {
  console.log('❌ GEMINI_API_KEY not found in .env file.');
  console.log('💡 Please run "node setup-env.js" to create the .env file.');
  process.exit(1);
}

// Check if @google/generative-ai is installed
try {
  require('@google/generative-ai');
  console.log('✅ Google Generative AI package is installed.');
} catch (error) {
  console.log('📦 Installing Google Generative AI package...');
  try {
    execSync('npm install @google/generative-ai', { stdio: 'inherit' });
    console.log('✅ Google Generative AI package installed successfully!');
  } catch (installError) {
    console.log('❌ Failed to install Google Generative AI package.');
    console.log('💡 Please run "npm install @google/generative-ai" manually.');
  }
}

console.log('\n🎉 Gemini API setup complete!');
console.log('\n📋 Next steps:');
console.log('1. Get your Gemini API key from: https://makersuite.google.com/app/apikey');
console.log('2. Update GEMINI_API_KEY in your .env file');
console.log('3. Start your server: npm run dev');
console.log('4. Test the API: GET /api/gemini-status');
console.log('\n🔧 If you need help, check the ML_INTEGRATION_SETUP.md file.');
