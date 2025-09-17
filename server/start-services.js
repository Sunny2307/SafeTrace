const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting SafeTrace Services...\n');

// Start ML API
console.log('📊 Starting ML API...');
const mlApi = spawn('python', ['ml-api.py'], {
  cwd: __dirname,
  stdio: 'inherit'
});

mlApi.on('error', (error) => {
  console.error('❌ Failed to start ML API:', error.message);
  console.log('💡 Make sure Python and required packages are installed');
  console.log('   Run: pip install -r ml-requirements.txt');
});

// Start Node.js server after a short delay
setTimeout(() => {
  console.log('\n🌐 Starting Node.js server...');
  const nodeServer = spawn('node', ['index.js'], {
    cwd: __dirname,
    stdio: 'inherit'
  });

  nodeServer.on('error', (error) => {
    console.error('❌ Failed to start Node.js server:', error.message);
  });
}, 3000);

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down services...');
  mlApi.kill();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down services...');
  mlApi.kill();
  process.exit(0);
});
