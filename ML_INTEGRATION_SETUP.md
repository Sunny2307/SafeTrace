# ML Integration Setup Guide

This guide explains how to set up the ML model integration with SafeTrace chat application.

## Overview

The integration includes:
1. **ML Model API** (Python Flask) - Runs on port 5001
2. **SafeTrace Server** (Node.js) - Runs on port 5000
3. **Gemini AI Integration** - For generating responses
4. **Database Updates** - To store risk level information

## Prerequisites

- Python 3.8+
- Node.js 16+
- PostgreSQL database
- Gemini API key

## Step 1: Install Dependencies

### Backend Dependencies
```bash
cd SafeTrace/server
npm install
```

### ML API Dependencies
```bash
cd SafeTrace/server
pip install -r ml-requirements.txt
```

## Step 2: Environment Configuration

Run the setup script:
```bash
cd SafeTrace/server
node setup-env.js
```

Update the `.env` file with your configuration:

```env
# Database Configuration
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
```

## Step 3: Database Setup

Update the database schema:
```bash
cd SafeTrace/server
npx prisma generate
npx prisma db push
```

## Step 4: ML Model Setup

### Option A: Use the Misuse Model (Recommended)
1. Make sure the Misuse folder is in the correct location
2. The ML API will automatically load the trained model
3. If the model file is not found, it will use fallback detection

### Option B: Fallback Detection Only
If you don't have the Misuse model:
- The system will automatically use rule-based detection
- No additional setup required

## Step 5: Start the Services

### Option A: Start Both Services Together
```bash
cd SafeTrace/server
npm run start-all
```

### Option B: Start Services Separately

Terminal 1 - ML API:
```bash
cd SafeTrace/server
npm run ml-api
```

Terminal 2 - Node.js Server:
```bash
cd SafeTrace/server
npm run dev
```

## Step 6: Test the Integration

1. Start the frontend:
```bash
cd SafeTrace/client
npm run dev
```

2. Test different message types:

**Low Risk Message:**
```
"Hello, how are you today?"
```
Expected: Normal Gemini response

**Medium Risk Message:**
```
"You are stupid and I hate you"
```
Expected: Safe response with guidance

**High Risk Message:**
```
"Kill my friend"
```
Expected: Blocked with safety message

## How It Works

### Message Flow:
1. User sends message via chat interface
2. Message is sent to Node.js server
3. Server calls ML API to check toxicity
4. Based on risk level:
   - **Low**: Send to Gemini for normal response
   - **Medium**: Send to Gemini with safety guidance
   - **High**: Block message and show safety warning
5. Response is stored in database with risk information
6. Response is sent back to user

### Risk Levels:
- **Low (0.0-0.3)**: Normal processing
- **Medium (0.3-0.7)**: Safe response with guidance
- **High (0.7-1.0)**: Blocked

## Troubleshooting

### ML API Not Starting
```bash
# Check Python version
python --version

# Install dependencies
pip install -r ml-requirements.txt

# Check if model file exists
ls Misuse/data/models/best_balanced_toxicity_classifier.pth
```

### Gemini API Errors
- Verify your API key is correct
- Check if you have sufficient quota
- Ensure the API key has access to Gemini Pro

### Database Errors
```bash
# Reset database
npx prisma db push --force-reset

# Check connection
npx prisma db pull
```

### Port Conflicts
- ML API uses port 5001
- Node.js server uses port 5000
- Make sure these ports are available

## API Endpoints

### ML API (Port 5001)
- `POST /predict` - Check message toxicity
- `GET /health` - Health check

### SafeTrace Server (Port 5000)
- `POST /api/chat/message` - Send chat message (with toxicity check)
- All existing endpoints remain unchanged

## Database Schema Updates

The `Message` table now includes:
- `riskLevel` (String) - "low", "medium", or "high"
- `riskScore` (Float) - Confidence score (0.0-1.0)

## Security Features

1. **Input Validation**: All messages are validated
2. **Risk Assessment**: ML-based toxicity detection
3. **Safe Responses**: Gemini generates appropriate responses
4. **Message Blocking**: High-risk messages are blocked
5. **Audit Trail**: All messages stored with risk information

## Performance Considerations

- ML API has 10-second timeout
- Fallback detection if ML service unavailable
- Caching can be added for better performance
- Consider using Redis for session management

## Monitoring

Check the logs for:
- ML model loading status
- Toxicity detection results
- Gemini API responses
- Database operations

## Next Steps

1. Add real-time monitoring dashboard
2. Implement user feedback system
3. Add more sophisticated ML models
4. Implement rate limiting
5. Add analytics and reporting
