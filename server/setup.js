const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up SafeTrace Chat Application...\n');

// Check if .env file exists
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  console.log('❌ .env file not found!');
  console.log('Please create a .env file with the following variables:');
  console.log('DATABASE_URL="postgresql://username:password@host:port/database"');
  console.log('JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"');
  console.log('EMAIL_USER="your-email@gmail.com"');
  console.log('EMAIL_PASS="your-email-app-password"');
  process.exit(1);
}

try {
  console.log('📦 Installing dependencies...');
  execSync('npm install', { stdio: 'inherit' });
  
  console.log('🗄️  Generating Prisma client...');
  execSync('npx prisma generate', { stdio: 'inherit' });
  
  console.log('🔄 Pushing database schema...');
  execSync('npx prisma db push', { stdio: 'inherit' });
  
  console.log('✅ Setup completed successfully!');
  console.log('\n🎉 You can now start the server with: npm run dev');
  
} catch (error) {
  console.error('❌ Setup failed:', error.message);
  process.exit(1);
}
