const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Email transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Authentication middleware
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

// Generate OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP email
const sendOTPEmail = async (email, otp) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Email Verification OTP',
    text: `Your verification code is: ${otp}. This code will expire in 10 minutes.`
  };

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Email sending error:', error);
    return false;
  }
};

// Routes

// POST /api/auth/signup
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validate inputs
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate OTP
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        otp,
        otpExpires
      }
    });

    // Send OTP email
    const emailSent = await sendOTPEmail(email, otp);
    if (!emailSent) {
      return res.status(500).json({ error: 'Failed to send verification email' });
    }

    res.status(201).json({ 
      message: 'User created successfully. Please check your email for verification code.',
      userId: user.id 
    });

  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/verify-otp
app.post('/api/auth/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required' });
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if OTP matches and is not expired
    if (user.otp !== otp || !user.otpExpires || user.otpExpires < new Date()) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    // Clear OTP fields
    await prisma.user.update({
      where: { id: user.id },
      data: {
        otp: null,
        otpExpires: null
      }
    });

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, name: user.name, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ 
      message: 'Email verified successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: 'user'
      }
    });

  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Special admin case
    if (email === 'admin2005@gmail.com' && password === '1234') {
      // Check if admin user exists, if not create it
      let adminUser = await prisma.user.findUnique({
        where: { email: 'admin2005@gmail.com' }
      });

      if (!adminUser) {
        // Create admin user
        adminUser = await prisma.user.create({
          data: {
            name: 'Admin',
            email: 'admin2005@gmail.com',
            password: await bcrypt.hash('1234', 10),
            role: 'admin'
          }
        });
      }

      const token = jwt.sign(
        { userId: adminUser.id, email: adminUser.email, name: adminUser.name, role: adminUser.role },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      return res.json({
        message: 'Admin login successful',
        token,
        user: {
          id: adminUser.id,
          email: adminUser.email,
          name: adminUser.name,
          role: adminUser.role
        }
      });
    }

    // Regular user login
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if OTP was verified
    if (user.otp && user.otpExpires) {
      return res.status(401).json({ error: 'Please verify your email first' });
    }

    // Compare password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, name: user.name, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: 'user'
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new conversation endpoint
app.post('/api/chat/conversation', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { title } = req.body;

    const conversation = await prisma.conversation.create({
      data: {
        title: title || "New Chat",
        userId: userId
      }
    });

    res.json({ conversation });

  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user conversations endpoint
app.get('/api/chat/conversations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const conversations = await prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { messages: true }
        }
      }
    });

    res.json({ conversations });

  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get conversation messages endpoint
app.get('/api/chat/conversation/:conversationId', authenticateToken, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.userId;

    const conversation = await prisma.conversation.findFirst({
      where: { 
        id: conversationId,
        userId: userId
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    res.json({ conversation });

  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected chat endpoint
app.post('/api/chat/message', authenticateToken, async (req, res) => {
  try {
    const { message, conversationId } = req.body;
    const userId = req.user.userId;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (!conversationId) {
      return res.status(400).json({ error: 'Conversation ID is required' });
    }

    // Verify conversation belongs to user
    const conversation = await prisma.conversation.findFirst({
      where: { 
        id: conversationId,
        userId: userId
      }
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    // Store the message in database
    const savedMessage = await prisma.message.create({
      data: {
        text: message.trim(),
        response: "Your message was received!", // You can replace this with actual AI response
        conversationId: conversationId
      }
    });

    // Update conversation title with first message
    if (conversation.title === "New Chat") {
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { 
          title: message.trim().substring(0, 50) + (message.trim().length > 50 ? "..." : ""),
          updatedAt: new Date()
        }
      });
    } else {
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() }
      });
    }

    res.json({ 
      message: "Your message was received!",
      savedMessage: {
        id: savedMessage.id,
        text: savedMessage.text,
        response: savedMessage.response,
        timestamp: savedMessage.createdAt
      }
    });

  } catch (error) {
    console.error('Chat message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin middleware - check if user is admin
const requireAdmin = async (req, res, next) => {
  try {
    // Check if it's the admin user by email
    if (req.user.email === 'admin2005@gmail.com') {
      return next();
    }

    // For other users, check their role in database
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId }
    });
    
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    next();
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /api/admin/users - Get all users for admin dashboard
app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: {
        email: {
          not: 'admin2005@gmail.com'
        }
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        updatedAt: true,
        conversations: {
          select: {
            id: true,
            updatedAt: true,
            messages: {
              select: {
                id: true
              }
            }
          }
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    // Transform data to include calculated fields
    const transformedUsers = users.map(user => {
      const totalChats = user.conversations.length;
      const lastActive = user.conversations.length > 0 
        ? Math.max(...user.conversations.map(c => new Date(c.updatedAt).getTime()))
        : null;
      
      const totalMessages = user.conversations.reduce((sum, conv) => 
        sum + conv.messages.length, 0
      );

      // Determine status based on last activity (active if within last 7 days)
      const status = lastActive && (Date.now() - lastActive) < (7 * 24 * 60 * 60 * 1000) 
        ? 'active' 
        : 'inactive';

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        lastActive: lastActive ? new Date(lastActive) : null,
        totalChats,
        totalMessages,
        status,
        role: user.role || 'user' // Default to 'user' if role doesn't exist
      };
    });

    res.json({ users: transformedUsers });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
