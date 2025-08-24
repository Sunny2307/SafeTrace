# SafeTrace Chat Application

A complete full-stack chat application built with React, Node.js, Express, PostgreSQL, and Prisma. Features user authentication with OTP email verification and a special admin role.

## 🚀 Features

- **User Authentication**: Sign up, login, and email verification with OTP
- **Admin Dashboard**: Special admin role with dedicated dashboard
- **Real-time Chat Interface**: Send and receive messages
- **Secure Authentication**: JWT tokens and bcrypt password hashing
- **Email Verification**: OTP-based email verification system
- **Modern UI**: Built with React and Tailwind CSS
- **Database**: PostgreSQL with Prisma ORM

## 🛠️ Technology Stack

### Frontend
- React.js (Vite)
- Tailwind CSS
- React Router
- Axios
- Context API for state management

### Backend
- Node.js
- Express.js
- JWT for authentication
- bcrypt for password hashing
- Nodemailer for email sending
- Prisma ORM
- PostgreSQL database

## 📁 Project Structure

```
SafeTrace/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── context/       # Authentication context
│   │   └── App.jsx        # Main app component
│   └── package.json
├── server/                # Node.js backend
│   ├── prisma/           # Database schema and migrations
│   ├── index.js          # Express server
│   └── package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v16 or higher)
- PostgreSQL database
- Email service (Gmail recommended)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd SafeTrace
   ```

2. **Set up the backend**
   ```bash
   cd server
   npm install
   ```

3. **Configure environment variables**
   Create a `.env` file in the `server` directory:
   ```env
   DATABASE_URL="postgresql://username:password@host:port/database"
   JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
   EMAIL_USER="your-email@gmail.com"
   EMAIL_PASS="your-email-app-password"
   ```

4. **Set up the database**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Set up the frontend**
   ```bash
   cd ../client
   npm install
   ```

### Running the Application

1. **Start the backend server**
   ```bash
   cd server
   npm run dev
   ```
   The server will run on `http://localhost:5000`

2. **Start the frontend development server**
   ```bash
   cd client
   npm run dev
   ```
   The frontend will run on `http://localhost:5173`

## 🔐 Authentication

### User Registration
1. Navigate to `/signup`
2. Fill in name, email, and password
3. Check your email for OTP verification code
4. Enter the 6-digit OTP on the verification page
5. Account is created and you're logged in

### User Login
1. Navigate to `/login`
2. Enter email and password
3. You'll be redirected to the chat interface

### Admin Access
- **Email**: `admin2005@gmail.com`
- **Password**: `1234`
- Admin users get access to the admin dashboard at `/admin`

## 📱 Pages

- **Home (`/`)**: Main chat interface
- **Login (`/login`)**: User login page
- **Signup (`/signup`)**: User registration page
- **Verify OTP (`/verify-otp`)**: Email verification page
- **Admin Dashboard (`/admin`)**: Admin-only dashboard

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/verify-otp` - Email verification
- `POST /api/auth/login` - User login

### Chat
- `POST /api/chat/message` - Send chat message (protected)

### Health Check
- `GET /api/health` - Server health check

## 🎨 UI Components

- **Header**: Navigation and user status
- **ChatInterface**: Main chat functionality
- **Authentication Forms**: Login and signup forms
- **AdminDashboard**: Admin-specific features

## 🔒 Security Features

- JWT token-based authentication
- bcrypt password hashing
- Email verification with OTP
- Protected routes
- CORS configuration
- Input validation

## 📧 Email Configuration

To enable email verification, configure your email service in the `.env` file:

```env
EMAIL_USER="your-email@gmail.com"
EMAIL_PASS="your-app-password"
```

For Gmail, you'll need to:
1. Enable 2-factor authentication
2. Generate an app password
3. Use the app password in the EMAIL_PASS field

## 🗄️ Database Schema

The application uses a single `User` table with the following fields:
- `id` (String, Primary Key)
- `email` (String, Unique)
- `name` (String)
- `password` (String, Hashed)
- `otp` (String, Optional)
- `otpExpires` (DateTime, Optional)
- `createdAt` (DateTime)
- `updatedAt` (DateTime)

## 🚀 Deployment

### Backend Deployment
1. Set up a PostgreSQL database (e.g., Neon, Supabase)
2. Configure environment variables
3. Deploy to your preferred platform (Heroku, Railway, etc.)

### Frontend Deployment
1. Build the production version: `npm run build`
2. Deploy to your preferred platform (Vercel, Netlify, etc.)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

If you encounter any issues or have questions, please open an issue in the repository.
