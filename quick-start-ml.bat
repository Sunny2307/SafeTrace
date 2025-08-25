@echo off
echo 🚀 SafeTrace ML Integration Quick Start
echo ======================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python is not installed. Please install Python 3.8+ first.
    pause
    exit /b 1
)

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed. Please install Node.js 16+ first.
    pause
    exit /b 1
)

echo ✅ Python and Node.js are installed
echo.

REM Navigate to server directory
cd server

echo 📦 Installing Node.js dependencies...
npm install

echo.
echo 📦 Installing Python dependencies...
pip install -r ml-requirements.txt

echo.
echo ⚙️  Setting up environment...
node setup-env.js

echo.
echo 🗄️  Setting up database...
npx prisma generate
npx prisma db push

echo.
echo 🎯 Setup complete!
echo.
echo Next steps:
echo 1. Update the .env file with your configuration:
echo    - DATABASE_URL: Your PostgreSQL connection string
echo    - GEMINI_API_KEY: Your Gemini API key
echo    - EMAIL_USER and EMAIL_PASS: For email verification
echo.
echo 2. Start the services:
echo    npm run start-all
echo.
echo 3. In another terminal, start the frontend:
echo    cd ../client ^&^& npm run dev
echo.
echo 4. Test the integration:
echo    npm test
echo.
echo 🌐 Access the application at:
echo    Frontend: http://localhost:5173
echo    Backend: http://localhost:5000
echo    ML API: http://localhost:5001
echo.
pause
