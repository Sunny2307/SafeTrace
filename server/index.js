const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const { PrismaClient } = require('@prisma/client');
const geminiService = require('./geminiService');
const mlService = require('./mlService');
require('dotenv').config();
const axios = require('axios'); // Added axios for ML API connection

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

// Test database connection
prisma.$connect()
  .then(() => {
    console.log('✅ Database connected successfully');
  })
  .catch((error) => {
    console.error('❌ Database connection failed:', error.message);
    console.log('💡 Make sure your database is running and DATABASE_URL is correct in .env');
  });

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
    
    // Check if user is still active in database
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    });

    if (!user || !user.isActive) {
      return res.status(403).json({ error: 'Your account has been deactivated due to multiple violations of our safety guidelines. You can no longer access this service.' });
    }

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
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>SafeTrace Email Verification</title>
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }
            
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
            }
            
            .email-container {
                max-width: 500px;
                width: 100%;
                background: white;
                border-radius: 20px;
                box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
                overflow: hidden;
            }
            
            .header {
                background: linear-gradient(135deg, #06B6D4 0%, #0891B2 100%);
                padding: 40px 30px;
                text-align: center;
                color: white;
            }
            
            .logo {
                font-size: 28px;
                font-weight: bold;
                margin-bottom: 10px;
                letter-spacing: 1px;
            }
            
            .subtitle {
                font-size: 16px;
                opacity: 0.9;
                font-weight: 300;
            }
            
            .content {
                padding: 40px 30px;
                text-align: center;
            }
            
            .title {
                font-size: 24px;
                color: #1F2937;
                margin-bottom: 20px;
                font-weight: 600;
            }
            
            .description {
                font-size: 16px;
                color: #6B7280;
                line-height: 1.6;
                margin-bottom: 30px;
            }
            
            .otp-container {
                background: linear-gradient(135deg, #F3F4F6 0%, #E5E7EB 100%);
                border-radius: 15px;
                padding: 30px;
                margin: 30px 0;
                border: 2px solid #E5E7EB;
            }
            
            .otp-code {
                font-size: 36px;
                font-weight: bold;
                color: #06B6D4;
                letter-spacing: 8px;
                margin: 20px 0;
                font-family: 'Courier New', monospace;
                text-shadow: 0 2px 4px rgba(6, 182, 212, 0.1);
            }
            
            .otp-label {
                font-size: 14px;
                color: #6B7280;
                text-transform: uppercase;
                letter-spacing: 1px;
                font-weight: 500;
            }
            
            .warning {
                background: #FEF3C7;
                border: 1px solid #F59E0B;
                border-radius: 10px;
                padding: 15px;
                margin: 20px 0;
                text-align: left;
            }
            
            .warning-icon {
                color: #F59E0B;
                font-size: 16px;
                margin-right: 8px;
            }
            
            .warning-text {
                color: #92400E;
                font-size: 14px;
                line-height: 1.5;
            }
            
            .footer {
                background: #F9FAFB;
                padding: 30px;
                text-align: center;
                border-top: 1px solid #E5E7EB;
            }
            
            .footer-text {
                color: #6B7280;
                font-size: 14px;
                line-height: 1.5;
            }
            
            .social-links {
                margin-top: 20px;
            }
            
            .social-link {
                display: inline-block;
                margin: 0 10px;
                color: #06B6D4;
                text-decoration: none;
                font-weight: 500;
            }
            
            .social-link:hover {
                color: #0891B2;
            }
            
            @media (max-width: 600px) {
                .email-container {
                    margin: 10px;
                    border-radius: 15px;
                }
                
                .header, .content, .footer {
                    padding: 30px 20px;
                }
                
                .otp-code {
                    font-size: 28px;
                    letter-spacing: 6px;
                }
                
                .title {
                    font-size: 20px;
                }
            }
        </style>
    </head>
    <body>
        <div class="email-container">
            <div class="header">
                <div class="logo">🔒 SafeTrace</div>
                <div class="subtitle">Secure AI Chat Platform</div>
            </div>
            
            <div class="content">
                <h1 class="title">Email Verification Required</h1>
                <p class="description">
                    Thank you for signing up with SafeTrace! To complete your registration and start using our secure AI chat platform, please verify your email address using the verification code below.
                </p>
                
                <div class="otp-container">
                    <div class="otp-label">Your Verification Code</div>
                    <div class="otp-code">${otp}</div>
                    <div class="otp-label">Enter this code in the verification form</div>
                </div>
                
                <div class="warning">
                    <span class="warning-icon">⚠️</span>
                    <span class="warning-text">
                        <strong>Important:</strong> This verification code will expire in 10 minutes for security reasons. If you didn't request this code, please ignore this email.
                    </span>
                </div>
            </div>
            
            <div class="footer">
                <p class="footer-text">
                    This email was sent to verify your SafeTrace account. If you have any questions or need assistance, please don't hesitate to contact our support team.
                </p>
                <div class="social-links">
                    <a href="#" class="social-link">Privacy Policy</a>
                    <a href="#" class="social-link">Terms of Service</a>
                    <a href="#" class="social-link">Support</a>
                </div>
            </div>
        </div>
    </body>
    </html>
  `;

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: '🔒 SafeTrace - Email Verification Code',
    html: htmlContent,
    text: `Your SafeTrace verification code is: ${otp}. This code will expire in 10 minutes.`
  };

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Email sending error:', error);
    return false;
  }
};

// Send warning email for 3 violations
const sendWarningEmail = async (email, userName, violationCount) => {
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>SafeTrace - Account Warning</title>
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }
            
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
            }
            
            .email-container {
                max-width: 500px;
                width: 100%;
                background: white;
                border-radius: 20px;
                box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
                overflow: hidden;
            }
            
            .header {
                background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%);
                padding: 40px 30px;
                text-align: center;
                color: white;
            }
            
            .logo {
                font-size: 28px;
                font-weight: bold;
                margin-bottom: 10px;
                letter-spacing: 1px;
            }
            
            .subtitle {
                font-size: 16px;
                opacity: 0.9;
                font-weight: 300;
            }
            
            .content {
                padding: 40px 30px;
                text-align: center;
            }
            
            .title {
                font-size: 24px;
                color: #1F2937;
                margin-bottom: 20px;
                font-weight: 600;
            }
            
            .description {
                font-size: 16px;
                color: #6B7280;
                line-height: 1.6;
                margin-bottom: 30px;
            }
            
            .warning-container {
                background: linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%);
                border: 2px solid #F59E0B;
                border-radius: 15px;
                padding: 30px;
                margin: 30px 0;
            }
            
            .warning-icon {
                font-size: 48px;
                margin-bottom: 20px;
            }
            
            .warning-title {
                font-size: 20px;
                color: #92400E;
                font-weight: 600;
                margin-bottom: 15px;
            }
            
            .warning-text {
                color: #92400E;
                font-size: 16px;
                line-height: 1.6;
                margin-bottom: 20px;
            }
            
            .violation-count {
                background: #F59E0B;
                color: white;
                padding: 10px 20px;
                border-radius: 25px;
                font-size: 18px;
                font-weight: bold;
                display: inline-block;
                margin: 15px 0;
            }
            
            .action-required {
                background: #F3F4F6;
                border: 1px solid #E5E7EB;
                border-radius: 10px;
                padding: 20px;
                margin: 20px 0;
                text-align: left;
            }
            
            .action-title {
                color: #1F2937;
                font-size: 16px;
                font-weight: 600;
                margin-bottom: 10px;
            }
            
            .action-text {
                color: #6B7280;
                font-size: 14px;
                line-height: 1.5;
            }
            
            .footer {
                background: #F9FAFB;
                padding: 30px;
                text-align: center;
                border-top: 1px solid #E5E7EB;
            }
            
            .footer-text {
                color: #6B7280;
                font-size: 14px;
                line-height: 1.5;
            }
            
            .contact-info {
                margin-top: 20px;
                padding: 15px;
                background: #EFF6FF;
                border-radius: 10px;
                border: 1px solid #DBEAFE;
            }
            
            .contact-title {
                color: #1E40AF;
                font-size: 14px;
                font-weight: 600;
                margin-bottom: 8px;
            }
            
            .contact-text {
                color: #374151;
                font-size: 13px;
                line-height: 1.4;
            }
            
            @media (max-width: 600px) {
                .email-container {
                    margin: 10px;
                    border-radius: 15px;
                }
                
                .header, .content, .footer {
                    padding: 30px 20px;
                }
                
                .title {
                    font-size: 20px;
                }
            }
        </style>
    </head>
    <body>
        <div class="email-container">
            <div class="header">
                <div class="logo">⚠️ SafeTrace</div>
                <div class="subtitle">Account Warning Notice</div>
            </div>
            
            <div class="content">
                <h1 class="title">Account Warning - Action Required</h1>
                <p class="description">
                    Dear ${userName}, we've detected multiple violations of our safety guidelines in your SafeTrace account. This is a serious warning that requires your immediate attention.
                </p>
                
                <div class="warning-container">
                    <div class="warning-icon">🚨</div>
                    <div class="warning-title">Multiple Safety Violations Detected</div>
                    <div class="warning-text">
                        Your account has been flagged for inappropriate content that violates our community safety guidelines.
                    </div>
                    <div class="violation-count">${violationCount} Violations</div>
                    <div class="warning-text">
                        <strong>⚠️ CRITICAL WARNING:</strong> You have 2 more violations remaining before your account is permanently deactivated.
                    </div>
                </div>
                
                <div class="action-required">
                    <div class="action-title">🚨 Immediate Action Required:</div>
                    <div class="action-text">
                        • Review our community guidelines immediately<br>
                        • Ensure all future messages comply with safety standards<br>
                        • Avoid any content that could be considered inappropriate<br>
                        • Contact support if you believe this is an error
                    </div>
                </div>
            </div>
            
            <div class="footer">
                <p class="footer-text">
                    This warning is sent to maintain a safe environment for all SafeTrace users. Please take this seriously to avoid account deactivation.
                </p>
                <div class="contact-info">
                    <div class="contact-title">Need Help?</div>
                    <div class="contact-text">
                        If you have questions or believe this warning was sent in error, please contact our support team immediately.
                    </div>
                </div>
            </div>
        </div>
    </body>
    </html>
  `;

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: '🚨 SafeTrace - Account Warning (3 Violations)',
    html: htmlContent,
    text: `Dear ${userName}, your SafeTrace account has received 3 safety violations. You have 2 more violations before account deactivation. Please review our guidelines immediately.`
  };

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Warning email sending error:', error);
    return false;
  }
};

// Send account deactivation email
const sendDeactivationEmail = async (email, userName) => {
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>SafeTrace - Account Deactivated</title>
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }
            
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
            }
            
            .email-container {
                max-width: 500px;
                width: 100%;
                background: white;
                border-radius: 20px;
                box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
                overflow: hidden;
            }
            
            .header {
                background: linear-gradient(135deg, #DC2626 0%, #B91C1C 100%);
                padding: 40px 30px;
                text-align: center;
                color: white;
            }
            
            .logo {
                font-size: 28px;
                font-weight: bold;
                margin-bottom: 10px;
                letter-spacing: 1px;
            }
            
            .subtitle {
                font-size: 16px;
                opacity: 0.9;
                font-weight: 300;
            }
            
            .content {
                padding: 40px 30px;
                text-align: center;
            }
            
            .title {
                font-size: 24px;
                color: #1F2937;
                margin-bottom: 20px;
                font-weight: 600;
            }
            
            .description {
                font-size: 16px;
                color: #6B7280;
                line-height: 1.6;
                margin-bottom: 30px;
            }
            
            .deactivation-container {
                background: linear-gradient(135deg, #FEE2E2 0%, #FECACA 100%);
                border: 2px solid #DC2626;
                border-radius: 15px;
                padding: 30px;
                margin: 30px 0;
            }
            
            .deactivation-icon {
                font-size: 48px;
                margin-bottom: 20px;
            }
            
            .deactivation-title {
                font-size: 20px;
                color: #991B1B;
                font-weight: 600;
                margin-bottom: 15px;
            }
            
            .deactivation-text {
                color: #991B1B;
                font-size: 16px;
                line-height: 1.6;
                margin-bottom: 20px;
            }
            
            .status-badge {
                background: #DC2626;
                color: white;
                padding: 10px 20px;
                border-radius: 25px;
                font-size: 18px;
                font-weight: bold;
                display: inline-block;
                margin: 15px 0;
            }
            
            .reason-section {
                background: #F3F4F6;
                border: 1px solid #E5E7EB;
                border-radius: 10px;
                padding: 20px;
                margin: 20px 0;
                text-align: left;
            }
            
            .reason-title {
                color: #1F2937;
                font-size: 16px;
                font-weight: 600;
                margin-bottom: 10px;
            }
            
            .reason-text {
                color: #6B7280;
                font-size: 14px;
                line-height: 1.5;
            }
            
            .appeal-section {
                background: #EFF6FF;
                border: 1px solid #DBEAFE;
                border-radius: 10px;
                padding: 20px;
                margin: 20px 0;
                text-align: left;
            }
            
            .appeal-title {
                color: #1E40AF;
                font-size: 16px;
                font-weight: 600;
                margin-bottom: 10px;
            }
            
            .appeal-text {
                color: #374151;
                font-size: 14px;
                line-height: 1.5;
            }
            
            .footer {
                background: #F9FAFB;
                padding: 30px;
                text-align: center;
                border-top: 1px solid #E5E7EB;
            }
            
            .footer-text {
                color: #6B7280;
                font-size: 14px;
                line-height: 1.5;
            }
            
            .contact-section {
                margin-top: 20px;
                padding: 20px;
                background: #FEF3C7;
                border-radius: 10px;
                border: 1px solid #F59E0B;
            }
            
            .contact-title {
                color: #92400E;
                font-size: 16px;
                font-weight: 600;
                margin-bottom: 10px;
            }
            
            .contact-text {
                color: #92400E;
                font-size: 14px;
                line-height: 1.5;
            }
            
            .admin-contact {
                background: #1F2937;
                color: white;
                padding: 15px;
                border-radius: 8px;
                margin-top: 15px;
                font-size: 13px;
            }
            
            @media (max-width: 600px) {
                .email-container {
                    margin: 10px;
                    border-radius: 15px;
                }
                
                .header, .content, .footer {
                    padding: 30px 20px;
                }
                
                .title {
                    font-size: 20px;
                }
            }
        </style>
    </head>
    <body>
        <div class="email-container">
            <div class="header">
                <div class="logo">🚫 SafeTrace</div>
                <div class="subtitle">Account Deactivated</div>
            </div>
            
            <div class="content">
                <h1 class="title">Account Permanently Deactivated</h1>
                <p class="description">
                    Dear ${userName}, your SafeTrace account has been permanently deactivated due to multiple violations of our safety guidelines.
                </p>
                
                <div class="deactivation-container">
                    <div class="deactivation-icon">🚫</div>
                    <div class="deactivation-title">Account Access Terminated</div>
                    <div class="deactivation-text">
                        Your account has been permanently deactivated due to repeated violations of our community safety guidelines.
                    </div>
                    <div class="status-badge">ACCOUNT DEACTIVATED</div>
                    <div class="deactivation-text">
                        <strong>Reason:</strong> 5 or more safety violations detected
                    </div>
                </div>
                
                <div class="reason-section">
                    <div class="reason-title">📋 Violation Summary:</div>
                    <div class="reason-text">
                        • Multiple instances of inappropriate content<br>
                        • Repeated violations despite warnings<br>
                        • Failure to comply with safety guidelines<br>
                        • Exceeded maximum violation threshold
                    </div>
                </div>
                
                <div class="appeal-section">
                    <div class="appeal-title">🔄 Appeal Process:</div>
                    <div class="appeal-text">
                        If you believe this deactivation was made in error or wish to appeal this decision, you may contact our administrative team for review. Appeals are reviewed on a case-by-case basis.
                    </div>
                </div>
            </div>
            
            <div class="footer">
                <p class="footer-text">
                    This decision was made to maintain a safe and respectful environment for all SafeTrace users.
                </p>
                <div class="contact-section">
                    <div class="contact-title">📧 Contact Information:</div>
                    <div class="contact-text">
                        For appeals or questions regarding this deactivation, please contact our administrative team:
                    </div>
                    <div class="admin-contact">
                        <strong>Email:</strong> admin2005@gmail.com<br>
                        <strong>Subject:</strong> Account Appeal - ${userName}<br>
                        <strong>Include:</strong> Your email address and reason for appeal
                    </div>
                </div>
            </div>
        </div>
    </body>
    </html>
  `;

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: '🚫 SafeTrace - Account Permanently Deactivated',
    html: htmlContent,
    text: `Dear ${userName}, your SafeTrace account has been permanently deactivated due to 5 safety violations. Contact admin2005@gmail.com for appeals.`
  };

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Deactivation email sending error:', error);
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

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({ error: 'Your account has been deactivated due to multiple violations of our safety guidelines. You can no longer access this service.' });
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

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({ error: 'Your account has been deactivated due to multiple violations of our safety guidelines. You can no longer access this service.' });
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
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            text: true,
            response: true,
            createdAt: true
          }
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

// Delete conversation endpoint
app.delete('/api/chat/conversation/:conversationId', authenticateToken, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.userId;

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

    // Delete conversation (messages will be deleted automatically due to cascade)
    await prisma.conversation.delete({
      where: { id: conversationId }
    });

    res.json({ message: 'Conversation deleted successfully' });

  } catch (error) {
    console.error('Delete conversation error:', error);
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

    // Check message toxicity using ML model
    const toxicityResult = await mlService.checkToxicity(message.trim());
    const riskLevel = toxicityResult.combined?.risk_level || 'low';
    const riskScore = toxicityResult.combined?.score || 0.0;

    let response;
    let shouldBlock = false;

    // Handle different risk levels
    if (riskLevel === 'high') {
      response = "I'm sorry, but I cannot process this request as it violates our safety guidelines. Please ensure your messages are appropriate and safe.";
      shouldBlock = true;
      
      // Increment high risk counter for the user
      const user = await prisma.user.findUnique({
        where: { id: userId }
      });
      
      if (user) {
        const newHighRiskCount = user.highRiskCount + 1;
        
        // Update user's high risk count
        await prisma.user.update({
          where: { id: userId },
          data: { 
            highRiskCount: newHighRiskCount,
            isActive: newHighRiskCount < 5 // Deactivate if count reaches 5
          }
        });
        
        // Send warning email at 3 violations
        if (newHighRiskCount === 3) {
          await sendWarningEmail(user.email, user.name, newHighRiskCount);
        }
        
        // Send deactivation email and return special response at 5 violations
        if (newHighRiskCount >= 5) {
          await sendDeactivationEmail(user.email, user.name);
          response = "Your account has been deactivated due to multiple violations of our safety guidelines. You can no longer use this service.";
        }
      }
    } else if (riskLevel === 'medium') {
      // Use Gemini for medium risk messages with safety guidance
      response = await geminiService.generateSafeResponse(message.trim());
    } else {
      // Use Gemini for low risk messages
      response = await geminiService.generateResponse(message.trim());
    }

    // Store the message in database (without risk fields for now)
    const savedMessage = await prisma.message.create({
      data: {
        text: message.trim(),
        response: response,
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
      message: response,
      savedMessage: {
        id: savedMessage.id,
        text: savedMessage.text,
        response: savedMessage.response,
        riskLevel: riskLevel, // Use the calculated risk level
        riskScore: riskScore, // Use the calculated risk score
        timestamp: savedMessage.createdAt
      },
      toxicityCheck: {
        riskLevel: riskLevel,
        riskScore: riskScore,
        blocked: shouldBlock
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

// GET /api/user/status - Get current user's status and high risk count
app.get('/api/user/status', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        highRiskCount: true,
        role: true
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isActive: user.isActive,
        highRiskCount: user.highRiskCount,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Get user status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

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
        isActive: true,
        highRiskCount: true,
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
        isActive: user.isActive,
        highRiskCount: user.highRiskCount || 0,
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

// GET /api/admin/users/:userId/conversations - Get user conversation history
app.get('/api/admin/users/:userId/conversations', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    console.log('Fetching conversations for user:', userId);

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true }
    });

    if (!user) {
      console.log('User not found:', userId);
      return res.status(404).json({ error: 'User not found' });
    }

    console.log('User found:', user);

    // Get all conversations for the user with messages
    const conversations = await prisma.conversation.findMany({
      where: {
        userId: userId
      },
      include: {
        messages: {
          orderBy: {
            createdAt: 'asc'
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    console.log('Found conversations:', conversations.length);

    // Transform conversations to include additional data
    const transformedConversations = conversations.map(conversation => {
      const messageCount = conversation.messages.length;
      const firstMessage = conversation.messages[0];
      const lastMessage = conversation.messages[messageCount - 1];
      
      // Calculate duration if there are messages
      let duration = 'N/A';
      if (firstMessage && lastMessage) {
        const startTime = new Date(firstMessage.createdAt);
        const endTime = new Date(lastMessage.createdAt);
        const diffMs = endTime - startTime;
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffSecs = Math.floor((diffMs % (1000 * 60)) / 1000);
        duration = `${diffMins}m ${diffSecs}s`;
      }

      // Transform messages to match expected format
      const transformedMessages = conversation.messages.map(message => ({
        id: message.id,
        content: message.text, // Map text to content
        role: 'user', // Default to user since we don't have role field
        createdAt: message.createdAt
      }));

      // Add assistant responses as separate messages
      const allMessages = [];
      conversation.messages.forEach(message => {
        // Add user message
        allMessages.push({
          id: message.id,
          content: message.text,
          role: 'user',
          createdAt: message.createdAt
        });
        
        // Add assistant response if it exists
        if (message.response) {
          allMessages.push({
            id: `${message.id}-response`,
            content: message.response,
            role: 'assistant',
            createdAt: new Date(message.createdAt.getTime() + 1000) // Add 1 second to user message
          });
        }
      });

      return {
        id: conversation.id,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
        messages: allMessages,
        messageCount: allMessages.length,
        duration
      };
    });

    res.json({ 
      conversations: transformedConversations,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Get user conversations error:', error);
    console.error('Error details:', error.message);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// GET /api/admin/analytics - Get analytics data for admin dashboard
app.get('/api/admin/analytics', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // Get all users with their data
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
        isActive: true,
        highRiskCount: true,
        createdAt: true,
        updatedAt: true,
        conversations: {
          select: {
            id: true,
            createdAt: true,
            updatedAt: true,
            messages: {
              select: {
                id: true,
                createdAt: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Calculate analytics data
    const totalUsers = users.length;
    const activeUsers = users.filter(u => u.isActive).length;
    const inactiveUsers = totalUsers - activeUsers;

    // User activity by month (last 6 months)
    const now = new Date();
    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthName = month.toLocaleDateString('en-US', { month: 'short' });
      const usersInMonth = users.filter(user => {
        const userDate = new Date(user.createdAt);
        return userDate.getMonth() === month.getMonth() && userDate.getFullYear() === month.getFullYear();
      }).length;
      monthlyData.push({ month: monthName, users: usersInMonth });
    }

    // Warning distribution
    const warningDistribution = {
      'No Warnings': users.filter(u => (u.highRiskCount || 0) === 0).length,
      '1-2 Warnings': users.filter(u => (u.highRiskCount || 0) >= 1 && (u.highRiskCount || 0) <= 2).length,
      '3+ Warnings': users.filter(u => (u.highRiskCount || 0) >= 3).length
    };

    // User engagement (based on total conversations)
    const totalConversations = users.reduce((sum, u) => sum + u.conversations.length, 0);
    const engagementLevels = {
      'High': users.filter(u => u.conversations.length >= 5).length,
      'Medium': users.filter(u => u.conversations.length >= 2 && u.conversations.length < 5).length,
      'Low': users.filter(u => u.conversations.length < 2).length
    };

    // Recent activity (last 7 days)
    const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const recentActivity = users.filter(u => {
      const lastConversation = u.conversations.length > 0 
        ? Math.max(...u.conversations.map(c => new Date(c.updatedAt).getTime()))
        : 0;
      return lastConversation > lastWeek.getTime();
    }).length;

    res.json({
      totalUsers,
      activeUsers,
      inactiveUsers,
      totalConversations,
      recentActivity,
      monthlyData,
      warningDistribution,
      engagementLevels
    });

  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/admin/users/:userId/status - Update user status (active/inactive)
app.put('/api/admin/users/:userId/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;

    console.log('Updating user status:', { userId, isActive });

    // Validate input
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ error: 'isActive must be a boolean value' });
    }

    // Verify user exists and is not admin
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.email === 'admin2005@gmail.com') {
      return res.status(403).json({ error: 'Cannot modify admin user status' });
    }

    // Update user status
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        isActive: isActive,
        // Reset highRiskCount to 0 if reactivating user
        ...(isActive && { highRiskCount: 0 })
      }
    });

    console.log('User status updated successfully:', updatedUser);

    res.json({
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        isActive: updatedUser.isActive,
        highRiskCount: updatedUser.highRiskCount
      }
    });

  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Gemini API status endpoint
app.get('/api/gemini-status', async (req, res) => {
  try {
    const status = await geminiService.getApiStatus();
    res.json(status);
  } catch (error) {
    console.error('Gemini status error:', error);
    res.status(500).json({ error: 'Failed to get Gemini status' });
  }
});

// Simple test chat endpoint (no auth, no database)
app.post('/api/test-chat', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Test ML API connection
    let toxicityResult;
    try {
      const mlResponse = await axios.post('http://localhost:5001/predict', {
        text: message.trim()
      }, {
        timeout: 5000,
        headers: {
          'Content-Type': 'application/json'
        }
      });
      toxicityResult = mlResponse.data;
    } catch (mlError) {
      console.log('ML API not available, using fallback');
      // Fallback toxicity check
      const lowerText = message.toLowerCase();
      const hasHighRisk = ['kill', 'murder', 'bomb'].some(word => lowerText.includes(word));
      const hasMediumRisk = ['stupid', 'hate'].some(word => lowerText.includes(word));
      
      if (hasHighRisk) {
        toxicityResult = { combined: { risk_level: 'high', score: 0.9 } };
      } else if (hasMediumRisk) {
        toxicityResult = { combined: { risk_level: 'medium', score: 0.6 } };
      } else {
        toxicityResult = { combined: { risk_level: 'low', score: 0.1 } };
      }
    }

    const riskLevel = toxicityResult.combined?.risk_level || 'low';
    const riskScore = toxicityResult.combined?.score || 0.0;

    let response;
    let shouldBlock = false;

    // Handle different risk levels using actual Gemini API
    if (riskLevel === 'high') {
      response = "I'm sorry, but I cannot process this request as it violates our safety guidelines. Please ensure your messages are appropriate and safe.";
      shouldBlock = true;
    } else if (riskLevel === 'medium') {
      // Use Gemini for medium risk messages with safety guidance
      response = await geminiService.generateSafeResponse(message.trim());
    } else {
      // Use Gemini for low risk messages
      response = await geminiService.generateResponse(message.trim());
    }

    res.json({ 
      message: response,
      savedMessage: {
        id: 'test-id',
        text: message.trim(),
        response: response,
        riskLevel: riskLevel,
        riskScore: riskScore,
        timestamp: new Date()
      },
      toxicityCheck: {
        riskLevel: riskLevel,
        riskScore: riskScore,
        blocked: shouldBlock
      }
    });

  } catch (error) {
    console.error('Test chat error:', error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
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
