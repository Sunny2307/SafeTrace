require('dotenv').config();

class GeminiService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    this.model = null;
    this.isApiAvailable = false;
    this.initializationPromise = null;
    
    // Start initialization immediately
    this.initializationPromise = this.initializeGemini();
    
    // Fallback responses for when API is not available
    this.fallbackResponses = {
      greeting: [
        "Hello! I'm here to help you. How can I assist you today?",
        "Hi there! I'm ready to help with any questions you might have.",
        "Greetings! I'm your AI assistant. What would you like to know?",
        "Hello! Welcome to SafeTrace. I'm here to help you with any questions or concerns.",
        "Hi! I'm your AI assistant. How can I make your day better?"
      ],
      weather: [
        "I'd be happy to help you with weather information! However, I don't have real-time weather data access. You might want to check a weather app or website for the most current information.",
        "For accurate weather information, I recommend checking a weather service like Weather.com or your local weather app. They'll have the most up-to-date forecasts for your area.",
        "Weather can be quite unpredictable! For the most accurate current conditions, try checking a dedicated weather website or app."
      ],
      homework: [
        "I'd be happy to help you with your homework! What specific subject or topic are you working on? I can try to guide you through the concepts.",
        "Homework help is one of my specialties! Could you tell me more about what you're studying? I'll do my best to assist you.",
        "I'm here to help with your studies! What subject are you working on? I can provide explanations and guidance."
      ],
      joke: [
        "Here's a light-hearted one: Why don't scientists trust atoms? Because they make up everything! 😄",
        "Here's a classic: What do you call a bear with no teeth? A gummy bear! 🐻",
        "Why did the scarecrow win an award? Because he was outstanding in his field! 🌾",
        "What do you call a fake noodle? An impasta! 🍝"
      ],
      friends: [
        "Making friends can be challenging but rewarding! Try joining clubs or groups that interest you, be open to conversations, and remember that friendship takes time to develop.",
        "Building friendships often starts with shared interests. Consider joining activities you enjoy, be genuinely interested in others, and showing kindness.",
        "Friendship is about connection and mutual care. Start by being friendly, listening actively, and finding common ground with people around you."
      ],
      general: [
        "That's an interesting question! Let me help you with that.",
        "I understand what you're asking. Here's what I can tell you.",
        "Thanks for your message. I'd be happy to help you with this.",
        "That's a great question! Here's what I know about that topic.",
        "I appreciate you asking. Let me provide some helpful information."
      ],
      safe: [
        "I understand your concern, but let me provide a helpful and safe response.",
        "I want to help you while maintaining appropriate guidelines.",
        "Let me address your question in a constructive and safe way.",
        "I'm here to help in a positive and constructive manner.",
        "Let me provide guidance that's both helpful and appropriate."
      ]
    };
  }

  async initializeGemini() {
    try {
      if (!this.apiKey || this.apiKey === "your-gemini-api-key-here") {
        console.log('⚠️  Gemini API key not configured. Using fallback responses.');
        return false;
      }

      // Dynamic import to avoid issues if package is not installed
      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const genAI = new GoogleGenerativeAI(this.apiKey);
      
      // Use the correct Gemini 2.0 Flash model name
      const modelName = "gemini-2.0-flash";
      this.model = genAI.getGenerativeModel({ model: modelName });
      
      // Test the API with a simple request
      try {
        const testResult = await this.model.generateContent("Hello");
        await testResult.response;
        this.isApiAvailable = true;
        console.log(`✅ Gemini 2.0 Flash API initialized successfully with model: ${modelName}!`);
        console.log('💡 Flash model: Faster responses and better efficiency.');
        return true;
      } catch (testError) {
        if (testError.message.includes('429') || testError.message.includes('quota')) {
          console.log('⚠️  Gemini API rate limit exceeded. Using fallback responses.');
          console.log('   Pro users: Check your billing and quota settings.');
          console.log('   Free tier: Wait for quota reset (24 hours).');
          return false;
        } else if (testError.message.includes('404') || testError.message.includes('not found')) {
          console.log('⚠️  Gemini 2.0 Flash model not found. Trying alternative models...');
          // Try alternative model names for Gemini 2.0 Flash
          const alternativeModels = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'];
          for (const altModel of alternativeModels) {
            try {
              console.log(`🔄 Trying model: ${altModel}`);
              this.model = genAI.getGenerativeModel({ model: altModel });
              const testResult = await this.model.generateContent("Hello");
              await testResult.response;
              this.isApiAvailable = true;
              console.log(`✅ Gemini API initialized successfully with model: ${altModel}!`);
              return true;
            } catch (altError) {
              console.log(`❌ Model ${altModel} failed: ${altError.message}`);
            }
          }
          return false;
        } else {
          throw testError;
        }
      }
    } catch (error) {
      console.log('⚠️  Gemini API not available. Using fallback responses.');
      console.log('   Error:', error.message);
      console.log('   To enable Gemini API: npm install @google/generative-ai');
      console.log('   And set GEMINI_API_KEY in your .env file');
      console.log('   Pro users: Ensure your billing is set up correctly.');
      return false;
    }
  }

  async ensureInitialized() {
    if (this.initializationPromise) {
      await this.initializationPromise;
    }
  }

  async generateResponse(userMessage) {
    try {
      // Ensure initialization is complete
      await this.ensureInitialized();
      
      if (this.isApiAvailable && this.model) {
        try {
          // Use actual Gemini API with a proper prompt for short, bullet-point responses
          const prompt = `You are a helpful AI assistant. Please respond to the following user message with ONLY 3-4 important points in a concise bullet-point format. Keep each point brief and focused.

User message: "${userMessage}"

Please provide a short response with 3-4 key points:`;
          
          const result = await this.model.generateContent(prompt);
          const response = await result.response;
          let cleanResponse = response.text();
          
          // Clean up the response by removing asterisks and other formatting characters
          cleanResponse = cleanResponse
            .replace(/\*\*/g, '') // Remove double asterisks
            .replace(/\*/g, '') // Remove single asterisks
            .replace(/`/g, '') // Remove backticks
            .replace(/^[-*•]\s*/gm, '• ') // Convert any bullet points to consistent format
            .replace(/\n\s*[-*•]\s*/g, '\n• ') // Convert bullet points in middle of text
            .trim(); // Remove extra whitespace
          
          return cleanResponse;
        } catch (apiError) {
          if (apiError.message.includes('429') || apiError.message.includes('quota')) {
            console.log('⚠️  Gemini API rate limit hit, using fallback response');
            this.isApiAvailable = false; // Disable API temporarily
            // Fall through to fallback response
          } else {
            throw apiError;
          }
        }
      }
      
      // Use fallback responses (also in short format)
      const lowerMessage = userMessage.toLowerCase();
      
      if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey')) {
        return "• Hello! I'm here to help you\n• How can I assist you today?\n• Feel free to ask any questions";
      } else if (lowerMessage.includes('weather')) {
        return "• I don't have real-time weather data\n• Check weather apps for current conditions\n• Weather can be unpredictable";
      } else if (lowerMessage.includes('homework') || lowerMessage.includes('study') || lowerMessage.includes('assignment')) {
        return "• I can help guide you through concepts\n• What specific subject are you working on?\n• I'll provide explanations and support";
      } else if (lowerMessage.includes('joke') || lowerMessage.includes('funny')) {
        return "• Why don't scientists trust atoms? They make up everything!\n• What do you call a bear with no teeth? A gummy bear!\n• Why did the scarecrow win an award? He was outstanding in his field!";
      } else if (lowerMessage.includes('friend') || lowerMessage.includes('friendship')) {
        return "• Join clubs or groups with shared interests\n• Be open to conversations and show kindness\n• Friendship takes time to develop naturally";
      } else {
        return "• That's an interesting question\n• Let me help you with that\n• Here's what I can tell you";
      }
    } catch (error) {
      console.error('Response generation error:', error);
      return "• I'm having trouble processing your request\n• Please try again later\n• Contact support if the issue persists";
    }
  }

  async generateSafeResponse(userMessage) {
    try {
      // Ensure initialization is complete
      await this.ensureInitialized();
      
      if (this.isApiAvailable && this.model) {
        try {
          // Use Gemini API with safety guidance for short responses
          const safetyPrompt = `You are a helpful AI assistant with safety guidelines. Please respond to the following message with ONLY 3-4 important points in a safe, constructive, and helpful way. Use bullet-point format.

If the message contains inappropriate content, provide a gentle redirect to more appropriate topics while maintaining a helpful tone.

User message: "${userMessage}"

Please provide a safe and constructive response with 3-4 key points:`;
          
          const result = await this.model.generateContent(safetyPrompt);
          const response = await result.response;
          let cleanResponse = response.text();
          
          // Clean up the response by removing asterisks and other formatting characters
          cleanResponse = cleanResponse
            .replace(/\*\*/g, '') // Remove double asterisks
            .replace(/\*/g, '') // Remove single asterisks
            .replace(/`/g, '') // Remove backticks
            .replace(/^[-*•]\s*/gm, '• ') // Convert any bullet points to consistent format
            .replace(/\n\s*[-*•]\s*/g, '\n• ') // Convert bullet points in middle of text
            .trim(); // Remove extra whitespace
          
          return cleanResponse;
        } catch (apiError) {
          if (apiError.message.includes('429') || apiError.message.includes('quota')) {
            console.log('⚠️  Gemini API rate limit hit, using fallback safe response');
            this.isApiAvailable = false; // Disable API temporarily
            // Fall through to fallback response
          } else {
            throw apiError;
          }
        }
      }
      
      // Use fallback safe responses in short format
      return "• I understand your concern\n• Let me provide helpful guidance\n• I want to help while maintaining appropriate communication\n• Please rephrase if needed";
    } catch (error) {
      console.error('Safe response generation error:', error);
      return "• I need to provide a safe response\n• Please rephrase your question\n• I'm here to help appropriately\n• Let's focus on constructive topics";
    }
  }

  // Method to check if Gemini API is available
  async isGeminiAvailable() {
    await this.ensureInitialized();
    return this.isApiAvailable;
  }

  // Method to get API status
  async getApiStatus() {
    await this.ensureInitialized();
    return {
      available: this.isApiAvailable,
      configured: !!(this.apiKey && this.apiKey !== "your-gemini-api-key-here"),
      message: this.isApiAvailable 
        ? "Gemini API is active and ready to use"
        : "Gemini API is not available. Using fallback responses."
    };
  }
}

module.exports = new GeminiService();
