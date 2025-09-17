# SafeTrace Setup Instructions

## Issues Fixed

This guide addresses the following issues you encountered:

1. ✅ **React Router warnings** - Added future flags to suppress v7 warnings
2. ✅ **WebGL Context Loss** - Optimized Three.js Canvas configuration and reduced geometry complexity
3. ✅ **Server 500 Error** - Created environment setup and database connection handling

## Quick Setup

### 1. Environment Configuration

Run the setup script to create your `.env` file:

```bash
cd SafeTrace/server
node setup-env.js
```

### 2. Update Environment Variables

Edit `SafeTrace/server/.env` and update these values:

```env
# Database Configuration
DATABASE_URL="postgresql://your_username:your_password@localhost:5432/safetrace?schema=public"

# JWT Configuration  
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"

# Email Configuration (for OTP verification)
EMAIL_USER="your-email@gmail.com"
EMAIL_PASS="your-app-password"

# Server Configuration
PORT=5000
NODE_ENV=development
```

### 3. Database Setup

#### Option A: PostgreSQL (Recommended)
1. Install PostgreSQL
2. Create a database named `safetrace`
3. Update `DATABASE_URL` in `.env`
4. Run database migrations:
   ```bash
   cd SafeTrace/server
   npx prisma generate
   npx prisma db push
   ```

#### Option B: SQLite (Quick Start)
If you don't have PostgreSQL, you can use SQLite:

1. Update `SafeTrace/server/prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "sqlite"
     url      = "file:./dev.db"
   }
   ```

2. Run migrations:
   ```bash
   cd SafeTrace/server
   npx prisma generate
   npx prisma db push
   ```

### 4. Email Setup (Optional)

For OTP verification to work:

1. Enable 2-factor authentication on your Gmail account
2. Generate an App Password: https://support.google.com/accounts/answer/185833
3. Update `EMAIL_USER` and `EMAIL_PASS` in `.env`

### 5. Start the Application

#### Start the Server
```bash
cd SafeTrace/server
npm install
npm run dev
```

#### Start the Client
```bash
cd SafeTrace/client
npm install
npm run dev
```

## Technical Details

### React Router Warnings Fixed
- Added `future={{ v7_startTransition: true, v7_relativeSplatPath: true }}` to Router
- This suppresses warnings about upcoming v7 changes

### WebGL Context Loss Fixed
- Added proper WebGL context configuration
- Reduced geometry complexity (spheres: 32→16 segments, particles: 8→4)
- Added proper cleanup for animation frames
- Set `powerPreference: "high-performance"` and `failIfMajorPerformanceCaveat: false`

### Server Error Fixed
- Added database connection testing
- Created environment setup script
- Added proper error handling for missing environment variables

## Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Check your `DATABASE_URL` format
- Run `npx prisma db push` to create tables

### WebGL Issues
- Try refreshing the page
- Check if your GPU drivers are up to date
- The optimized Three.js setup should handle most GPU configurations

### Email Issues
- OTP verification is optional for basic functionality
- Admin login (admin2005@gmail.com / 1234) works without email setup

## Default Admin Account
- Email: `admin2005@gmail.com`
- Password: `1234`

## File Structure
```
SafeTrace/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/         # Page components
│   │   └── context/       # Auth context
├── server/                # Express backend
│   ├── prisma/           # Database schema
│   ├── .env              # Environment variables
│   └── setup-env.js      # Environment setup script
└── SETUP_INSTRUCTIONS.md # This file
```

## Next Steps

1. Update the `.env` file with your actual database credentials
2. Start both server and client
3. Test the application functionality
4. Customize the email settings if needed

The application should now run without the previous errors!
