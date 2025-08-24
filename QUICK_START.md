# 🚀 Quick Start Guide

Get SafeTrace Chat Application running in minutes!

## Prerequisites

- Node.js (v16 or higher)
- PostgreSQL database (Neon, Supabase, or local)
- Gmail account for email verification

## Step 1: Database Setup

1. Create a PostgreSQL database (recommended: [Neon](https://neon.tech) or [Supabase](https://supabase.com))
2. Get your database connection string

## Step 2: Backend Setup

```bash
cd server

# Create .env file with your configuration
echo 'DATABASE_URL="your-postgresql-connection-string"' > .env
echo 'JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"' >> .env
echo 'EMAIL_USER="your-email@gmail.com"' >> .env
echo 'EMAIL_PASS="your-gmail-app-password"' >> .env

# Run setup script
npm run setup

# Start the server
npm run dev
```

## Step 3: Frontend Setup

```bash
cd client

# Install dependencies
npm install

# Start the development server
npm run dev
```

## Step 4: Access the Application

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

## Step 5: Test the Application

1. **Register a new user:**
   - Go to http://localhost:5173/signup
   - Fill in your details
   - Check your email for OTP
   - Verify your email

2. **Login as admin:**
   - Go to http://localhost:5173/login
   - Email: `admin2005@gmail.com`
   - Password: `1234`

3. **Start chatting:**
   - After login, you'll see the chat interface
   - Type messages and see the server response

## Email Configuration

For Gmail:
1. Enable 2-factor authentication
2. Go to Google Account settings
3. Generate an app password
4. Use the app password in EMAIL_PASS

## Troubleshooting

- **Database connection issues**: Check your DATABASE_URL in .env
- **Email not sending**: Verify EMAIL_USER and EMAIL_PASS
- **Frontend not loading**: Make sure both servers are running

## Next Steps

- Customize the UI with Tailwind CSS
- Add more chat features
- Implement real-time messaging
- Add user profiles and settings

Happy coding! 🎉
