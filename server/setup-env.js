const fs = require('fs');
const path = require('path');

const envContent = `# Database Configuration
DATABASE_URL="postgresql://username:password@localhost:5432/safetrace?schema=public"

# JWT Configuration
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"

# Email Configuration (for OTP verification)
EMAIL_USER="your-email@gmail.com"
EMAIL_PASS="your-app-password"

# Server Configuration
PORT=5000
NODE_ENV=development

# ML Model Configuration
ML_API_URL="http://localhost:5001"

# Gemini AI Configuration
GEMINI_API_KEY="your-gemini-api-key-here"
`;

const envPath = path.join(__dirname, '.env');

try {
  fs.writeFileSync(envPath, envContent);
  console.log('✅ .env file created successfully!');
  console.log('📝 Please update the following variables in .env:');
  console.log('   - DATABASE_URL: Your PostgreSQL connection string');
  console.log('   - JWT_SECRET: A secure random string for JWT signing');
  console.log('   - EMAIL_USER: Your Gmail address');
  console.log('   - EMAIL_PASS: Your Gmail app password');
  console.log('');
  console.log('🔗 For Gmail setup, visit: https://support.google.com/accounts/answer/185833');
} catch (error) {
  console.error('❌ Error creating .env file:', error.message);
}
