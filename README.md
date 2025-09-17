# SafeTrace - AI-Powered Safe Chat Application

A comprehensive full-stack chat application with integrated AI safety features, real-time toxicity detection, and intelligent response generation. SafeTrace combines modern web technologies with advanced machine learning to create a secure and intelligent chat platform.

## 🌟 Project Overview

SafeTrace is a sophisticated chat application that prioritizes user safety through:

- **Real-time Toxicity Detection**: ML-powered analysis of user messages
- **Intelligent Response Generation**: Gemini AI integration for contextual responses
- **Risk-Based Message Handling**: Three-tier risk assessment (Low/Medium/High)
- **Secure Authentication**: JWT-based auth with OTP email verification
- **Admin Dashboard**: Comprehensive monitoring and management tools
- **Modern UI/UX**: Beautiful React interface with 3D animations

## 🏗️ Architecture

```
SafeTrace/
├── client/                 # React Frontend (Port 5173)
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/         # Route components
│   │   ├── context/       # Authentication context
│   │   └── assets/        # Static assets
│   └── package.json
├── server/                # Node.js Backend (Port 5000)
│   ├── prisma/           # Database schema
│   ├── ml-api.py         # ML API wrapper
│   ├── geminiService.js  # AI response service
│   └── package.json
├── Misuse/               # ML Model System
│   ├── src/              # ML source code
│   ├── data/             # Datasets and models
│   └── requirements.txt   # Python dependencies
└── README.md
```

## 🚀 Key Features

### 🔐 Security & Authentication
- **JWT Token Authentication**: Secure session management
- **OTP Email Verification**: Two-factor authentication
- **Password Hashing**: bcrypt encryption
- **Role-Based Access**: User and admin roles
- **Protected Routes**: Secure page access

### 🤖 AI Safety System
- **ML Toxicity Detection**: Neural network-based classification
- **Rule-Based Fallback**: Keyword-based safety checks
- **Risk Scoring**: 0.0-1.0 confidence scores
- **Smart Response Generation**: Context-aware AI responses
- **Message Filtering**: Automatic content moderation

### 💬 Chat Features
- **Real-time Messaging**: Instant message delivery
- **Conversation Management**: Organized chat history
- **Risk Level Indicators**: Visual safety feedback
- **Admin Monitoring**: Comprehensive oversight tools
- **User Profiles**: Personalized experience

### 🎨 Modern Interface
- **3D Animations**: Three.js powered visuals
- **Responsive Design**: Mobile-friendly layout
- **Dark/Light Themes**: Customizable appearance
- **Toast Notifications**: User feedback system
- **Loading States**: Smooth user experience

## 🛠️ Technology Stack

### Frontend
- **React 19** - Modern UI framework
- **Vite** - Fast build tool
- **Tailwind CSS** - Utility-first styling
- **Three.js** - 3D graphics and animations
- **Framer Motion** - Smooth animations
- **React Router** - Client-side routing
- **Axios** - HTTP client

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **Prisma** - Database ORM
- **PostgreSQL** - Primary database
- **JWT** - Authentication tokens
- **bcrypt** - Password hashing
- **Nodemailer** - Email service

### AI & ML
- **Google Gemini 2.0 Flash** - AI response generation
- **PyTorch** - Deep learning framework
- **Transformers** - NLP model library
- **scikit-learn** - Machine learning tools
- **Flask** - Python API framework
- **Custom Toxicity Classifier** - Trained neural network

## 📊 Risk Assessment System

### Risk Levels
- **Low (0.0-0.3)**: Normal processing with Gemini AI
- **Medium (0.3-0.7)**: Safe response with guidance
- **High (0.7-1.0)**: Message blocked with safety warning

### Detection Methods
1. **ML Model**: Trained neural network classifier
2. **Rule-Based**: Keyword pattern matching
3. **Combined**: Hybrid approach for accuracy
4. **Fallback**: Simple keyword detection

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ and npm
- Python 3.8+
- PostgreSQL database
- Gmail account (for OTP verification)
- Gemini API key (optional)

### 1. Clone and Setup
```bash
git clone <repository-url>
cd SafeTrace
```

### 2. Backend Configuration
```bash
cd server
npm install
node setup-env.js
```

Update `.env` file:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/safetrace"
JWT_SECRET="your-super-secret-jwt-key"
EMAIL_USER="your-email@gmail.com"
EMAIL_PASS="your-app-password"
GEMINI_API_KEY="your-gemini-api-key"
ML_API_URL="http://localhost:5001"
```

### 3. Database Setup
```bash
npx prisma generate
npx prisma db push
```

### 4. ML System Setup
```bash
# Install Python dependencies
pip install -r ml-requirements.txt

# ML model will auto-load if available
# Fallback detection works without model
```

### 5. Start Services

**Option A: Start All Services**
```bash
cd server
npm run start-all
```

**Option B: Start Separately**
```bash
# Terminal 1 - ML API
cd server
npm run ml-api

# Terminal 2 - Node.js Server
cd server
npm run dev

# Terminal 3 - React Client
cd client
npm install
npm run dev
```

### 6. Access Application
- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:5000
- **ML API**: http://localhost:5001

## 🔧 Configuration

### Environment Variables

#### Server (.env)
```env
# Database
DATABASE_URL="postgresql://user:pass@host:port/db"

# Authentication
JWT_SECRET="your-jwt-secret-key"

# Email Service
EMAIL_USER="your-email@gmail.com"
EMAIL_PASS="your-app-password"

# AI Services
GEMINI_API_KEY="your-gemini-api-key"
ML_API_URL="http://localhost:5001"

# Server
PORT=5000
NODE_ENV=development
```

### Database Schema

#### Users Table
- `id` - Unique identifier
- `email` - User email (unique)
- `name` - Display name
- `password` - Hashed password
- `role` - User role (user/admin)
- `isActive` - Account status
- `highRiskCount` - Safety violations
- `otp` - Email verification code
- `otpExpires` - OTP expiration

#### Conversations Table
- `id` - Conversation ID
- `title` - Chat title
- `userId` - Owner reference
- `createdAt` - Creation timestamp

#### Messages Table
- `id` - Message ID
- `text` - User message
- `response` - AI response
- `conversationId` - Parent conversation
- `createdAt` - Timestamp

## 🎯 Usage Guide

### User Registration
1. Navigate to `/signup`
2. Enter name, email, and password
3. Check email for 6-digit OTP
4. Verify account and login

### Admin Access
- **Email**: `admin2005@gmail.com`
- **Password**: `1234`
- Access admin dashboard at `/admin`

### Chat Interface
1. Login to access chat
2. Type messages in the input field
3. View risk indicators for each message
4. Receive AI-generated responses
5. Manage conversation history

### Safety Features
- **Automatic Detection**: Messages analyzed in real-time
- **Risk Indicators**: Visual feedback on message safety
- **Smart Blocking**: High-risk content automatically blocked
- **Safe Responses**: AI provides appropriate alternatives

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/verify-otp` - Email verification
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### Chat
- `POST /api/chat/message` - Send message (with toxicity check)
- `GET /api/chat/conversations` - Get user conversations
- `GET /api/chat/messages/:id` - Get conversation messages

### Admin
- `GET /api/admin/users` - Get all users
- `GET /api/admin/stats` - Get system statistics
- `POST /api/admin/users/:id/toggle` - Toggle user status

### ML API (Port 5001)
- `POST /predict` - Check message toxicity
- `GET /health` - ML service health check

### Health Check
- `GET /api/health` - Server status

## 🧪 Testing

### Test Commands
```bash
# Test ML integration
npm run test

# Test Gemini API
npm run test-gemini

# Test fallback system
npm run test-fallback

# Test simple integration
npm run test-simple
```

### Test Scenarios
1. **Low Risk**: "Hello, how are you?"
2. **Medium Risk**: "You are stupid and I hate you"
3. **High Risk**: "Kill my friend"

## 🚀 Deployment

### Backend Deployment
1. Set up PostgreSQL database (Neon, Supabase, etc.)
2. Configure environment variables
3. Deploy to platform (Heroku, Railway, etc.)
4. Run database migrations

### Frontend Deployment
1. Build production version: `npm run build`
2. Deploy to platform (Vercel, Netlify, etc.)
3. Configure environment variables

### ML API Deployment
1. Install Python dependencies
2. Ensure model files are available
3. Deploy to platform (Railway, Render, etc.)
4. Configure API endpoints

## 🔒 Security Features

### Authentication Security
- JWT token expiration
- Password strength requirements
- Email verification mandatory
- Session management

### Content Security
- Real-time toxicity detection
- Message filtering and blocking
- Risk-based response generation
- Audit trail for all messages

### Data Protection
- Encrypted password storage
- Secure database connections
- Input validation and sanitization
- CORS configuration

## 📈 Performance Optimization

### Frontend
- Code splitting with Vite
- Optimized Three.js rendering
- Efficient state management
- Lazy loading components

### Backend
- Database query optimization
- Caching strategies
- Connection pooling
- Error handling

### ML System
- Model caching
- Batch processing
- Fallback mechanisms
- Performance monitoring

## 🐛 Troubleshooting

### Common Issues

#### Database Connection
```bash
# Check connection string
echo $DATABASE_URL

# Reset database
npx prisma db push --force-reset
```

#### ML API Not Starting
```bash
# Check Python version
python --version

# Install dependencies
pip install -r ml-requirements.txt

# Check model file
ls Misuse/data/models/best_balanced_toxicity_classifier.pth
```

#### Gemini API Errors
- Verify API key configuration
- Check quota and billing settings
- Ensure proper model access

#### Email Issues
- Verify Gmail app password
- Check 2FA settings
- Test email configuration

### Log Files
- Server logs: `server/logs/app.log`
- ML logs: Console output
- Client errors: Browser console

## 🤝 Contributing

### Development Setup
1. Fork the repository
2. Create feature branch
3. Install dependencies
4. Make changes
5. Test thoroughly
6. Submit pull request

### Code Standards
- ESLint for JavaScript
- Prettier for formatting
- TypeScript for type safety
- Comprehensive testing

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

### Documentation
- [Quick Start Guide](QUICK_START.md)
- [ML Integration Setup](ML_INTEGRATION_SETUP.md)
- [Setup Instructions](SETUP_INSTRUCTIONS.md)

### Getting Help
- Check troubleshooting section
- Review log files
- Open GitHub issue
- Contact development team

## 🎉 Acknowledgments

- Google Gemini AI for response generation
- PyTorch team for ML framework
- React team for frontend framework
- Prisma team for database ORM
- Three.js team for 3D graphics

---

**SafeTrace** - Making AI conversations safe, intelligent, and secure. 🛡️🤖💬