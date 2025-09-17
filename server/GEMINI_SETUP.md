# Gemini API Integration Guide

This guide will help you set up and use the Gemini API integration in your SafeTrace application.

## 🚀 Quick Setup

### 1. Install Dependencies
```bash
cd SafeTrace/server
npm install @google/generative-ai
```

### 2. Get Your API Key
1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the generated API key

### 3. Configure Environment
Update your `.env` file:
```env
GEMINI_API_KEY="your-actual-api-key-here"
```

### 4. Test the Integration
```bash
npm run test-gemini
```

## 🔧 Detailed Setup

### Option A: Automated Setup
```bash
npm run setup-gemini
```

### Option B: Manual Setup
1. **Install the package:**
   ```bash
   npm install @google/generative-ai
   ```

2. **Configure your API key:**
   - Open `.env` file
   - Replace `your-gemini-api-key-here` with your actual API key

3. **Start the server:**
   ```bash
   npm run dev
   ```

## 🧪 Testing

### Test API Status
```bash
curl http://localhost:5000/api/gemini-status
```

### Test Chat Integration
```bash
curl -X POST http://localhost:5000/api/test-chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello, how are you?"}'
```

### Run Full Test Suite
```bash
npm run test-gemini
```

## 📋 API Endpoints

### GET /api/gemini-status
Returns the status of the Gemini API integration.

**Response:**
```json
{
  "available": true,
  "configured": true,
  "message": "Gemini API is active and ready to use"
}
```

### POST /api/test-chat
Test the complete chat flow with toxicity detection and Gemini responses.

**Request:**
```json
{
  "message": "Your message here"
}
```

**Response:**
```json
{
  "message": "AI response",
  "savedMessage": {
    "id": "test-id",
    "text": "Your message",
    "response": "AI response",
    "riskLevel": "low",
    "riskScore": 0.1,
    "timestamp": "2024-01-01T00:00:00.000Z"
  },
  "toxicityCheck": {
    "riskLevel": "low",
    "riskScore": 0.1,
    "blocked": false
  }
}
```

## 🔄 How It Works

### Message Flow
1. **User Input** → Message sent to server
2. **Toxicity Check** → ML model analyzes risk level
3. **Risk Assessment**:
   - **Low Risk (0.0-0.3)**: Normal Gemini response
   - **Medium Risk (0.3-0.7)**: Safe response with guidance
   - **High Risk (0.7-1.0)**: Message blocked
4. **Response Generation** → Gemini API generates appropriate response
5. **Database Storage** → Message and response saved
6. **User Output** → Response sent back to user

### Fallback System
If the Gemini API is not available:
- Uses predefined fallback responses
- Maintains functionality without external API
- Logs warnings for debugging

## 🛠️ Troubleshooting

### Common Issues

#### 1. "Gemini API not available"
**Cause:** Missing API key or package not installed
**Solution:**
```bash
npm install @google/generative-ai
# Then update your .env file with the API key
```

#### 2. "Invalid API key"
**Cause:** Incorrect or expired API key
**Solution:**
- Verify your API key at [Google AI Studio](https://makersuite.google.com/app/apikey)
- Make sure the key has access to Gemini Pro model

#### 3. "Rate limit exceeded"
**Cause:** Too many API calls
**Solution:**
- Wait a few minutes before making more requests
- Consider implementing rate limiting in your application

#### 4. "Network error"
**Cause:** Internet connection or API service issues
**Solution:**
- Check your internet connection
- Verify Google AI services are available in your region

### Debug Mode
Enable detailed logging by setting:
```env
NODE_ENV=development
```

## 📊 Monitoring

### Check API Status
```bash
curl http://localhost:5000/api/gemini-status
```

### View Server Logs
The server logs will show:
- ✅ Gemini API initialized successfully
- ⚠️ Gemini API key not configured
- ❌ Gemini API errors

### Health Check
```bash
curl http://localhost:5000/api/health
```

## 🔒 Security Considerations

1. **API Key Protection:**
   - Never commit API keys to version control
   - Use environment variables
   - Rotate keys regularly

2. **Rate Limiting:**
   - Implement rate limiting for production
   - Monitor API usage

3. **Content Filtering:**
   - The system includes built-in safety measures
   - High-risk messages are automatically blocked

## 📈 Performance

### Response Times
- **With Gemini API**: ~1-3 seconds
- **Fallback mode**: <100ms

### Cost Optimization
- Gemini API has usage-based pricing
- Consider implementing caching for common queries
- Monitor usage in Google AI Studio dashboard

## 🆘 Support

If you encounter issues:

1. Check the troubleshooting section above
2. Verify your API key is valid
3. Test with the provided test scripts
4. Check server logs for detailed error messages
5. Ensure all dependencies are installed

## 📚 Additional Resources

- [Google AI Studio Documentation](https://ai.google.dev/docs)
- [Gemini API Reference](https://ai.google.dev/api/gemini-api)
- [SafeTrace ML Integration Guide](../ML_INTEGRATION_SETUP.md)
