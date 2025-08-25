# SafeTrace - GitHub Setup Guide

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL database
- npm or yarn package manager

### Environment Variables Setup

Create a `.env` file in the root directory with the following variables:

```env
# Database Configuration
DATABASE_URL="postgresql://username:password@localhost:5432/safetrace_db"

# JWT Configuration
JWT_SECRET="your-super-secret-jwt-key-here"

# Email Configuration (for OTP)
EMAIL_USER="your-email@gmail.com"
EMAIL_PASS="your-app-password"

# Gemini API Configuration
GEMINI_API_KEY="your-gemini-api-key"

# Server Configuration
PORT=5000

# ML Service Configuration (if using external ML service)
ML_SERVICE_URL="http://localhost:5001"

# Client Configuration
REACT_APP_API_URL="http://localhost:5000"
```

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd SafeTrace
   ```

2. **Install dependencies**
   ```bash
   # Install server dependencies
   cd server
   npm install
   
   # Install client dependencies
   cd ../client
   npm install
   ```

3. **Set up the database**
   ```bash
   cd ../server
   npx prisma generate
   npx prisma db push
   ```

4. **Start the development servers**
   ```bash
   # Start server (in server directory)
   npm start
   
   # Start client (in client directory)
   npm run dev
   ```

### Important Notes

- **Never commit `.env` files** - They contain sensitive information
- **Database setup**: Make sure PostgreSQL is running and the database exists
- **Email setup**: Use Gmail App Password for EMAIL_PASS
- **API Keys**: Get your Gemini API key from Google AI Studio

### Deployment

For production deployment, make sure to:
1. Set up environment variables on your hosting platform
2. Configure the database connection string
3. Set up proper CORS settings
4. Configure SSL certificates

## 📁 Project Structure

```
SafeTrace/
├── client/                 # React frontend
│   ├── src/
│   ├── public/
│   └── package.json
├── server/                 # Node.js backend
│   ├── prisma/
│   ├── index.js
│   └── package.json
├── .gitignore             # Git ignore rules
├── README.md              # Main documentation
└── SETUP_GITHUB.md        # This file
```

## 🔧 Development

- **Frontend**: React with Vite
- **Backend**: Node.js with Express
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT tokens
- **AI Integration**: Google Gemini API
- **ML Service**: Custom toxicity detection

## 📝 License

This project is licensed under the MIT License.
