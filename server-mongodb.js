/**
 * Hospital Management System - Backend with MongoDB
 * Express.js + MongoDB Integration
 * 
 * Features:
 * - User authentication with password hashing
 * - MongoDB database for persistent storage
 * - Session management
 * - Audit logging
 * - User profiles
 * - Appointment management
 * 
 * Run: node server-mongodb.js
 */

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const session = require('express-session');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const path = require('path');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/hospital_management';

// ============================================
// MIDDLEWARE CONFIGURATION
// ============================================

app.use(cors({
  origin: [
    'http://localhost:3000', 
    'http://localhost:5000', 
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5500'  // Ye line zarur honi chahiye
  ],
  credentials: true
}));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(session({
  secret: 'hospital_management_secret_key_2024',
  resave: false,
  saveUninitialized: true,
  cookie: {
    secure: false,
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// ============================================
// MONGODB CONNECTION
// ============================================
mongoose.connect(MONGODB_URI)

  .then(() => {
    console.log('✓ Connected to MongoDB');
    console.log(`  Database: ${MONGODB_URI}`);
  })
  .catch(err => {
    console.error('✗ MongoDB connection error:', err.message);
    console.log('\nNote: If MongoDB is not installed:');
    console.log('  1. Install MongoDB Community Edition');
    console.log('  2. Start MongoDB service');
    console.log('  3. Or use MongoDB Atlas (cloud): https://www.mongodb.com/cloud/atlas');
  });

// ============================================
// MONGODB SCHEMAS & MODELS
// ============================================

// User Schema
const userSchema = new mongoose.Schema({
  id: {
    type: String,
    unique: true,
    required: true,
    uppercase: true
  },
  password: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    unique: true,
    required: true,
    lowercase: true
  },
  phone: String,
  userType: {
    type: String,
    enum: ['patient', 'doctor', 'nurse'],
    required: true
  },

  // Patient specific fields
  dob: String,
  address: String,
  medicalHistory: [String],
  appointments: [mongoose.Schema.Types.ObjectId],

  // Doctor specific fields
  specialization: String,
  qualifications: [String],
  yearsOfExperience: Number,
  availability: [String],
  patients: [String],

  // Nurse specific fields
  shift: String,
  assignedWards: [String],

  // Common fields
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Appointment Schema
const appointmentSchema = new mongoose.Schema({
  appointmentId: {
    type: String,
    unique: true,
    required: true
  },
  patientId: {
    type: String,
    required: true
  },
  doctorId: {
    type: String,
    required: true
  },
  appointmentDate: {
    type: Date,
    required: true
  },
  reason: String,
  status: {
    type: String,
    enum: ['scheduled', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  notes: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Audit Log Schema
const auditSchema = new mongoose.Schema({
  userId: String,
  userType: String,
  action: String,
  details: mongoose.Schema.Types.Mixed,
  timestamp: {
    type: Date,
    default: Date.now
  },
  ipAddress: String
});

// Create Models
const User = mongoose.model('User', userSchema);
const Appointment = mongoose.model('Appointment', appointmentSchema);
const AuditLog = mongoose.model('AuditLog', auditSchema);

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Hashes password
 */
async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

/**
 * Compares passwords
 */
async function comparePassword(plainPassword, hashedPassword) {
  return bcrypt.compare(plainPassword, hashedPassword);
}

/**
 * Generates session token
 */
function generateSessionToken() {
  return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Logs user activity
 */
async function logActivity(userId, userType, action, details = {}, ipAddress = 'Unknown') {
  try {
    const logEntry = new AuditLog({
      userId,
      userType,
      action,
      details,
      ipAddress
    });
    await logEntry.save();
    console.log(`[AUDIT] ${userType.toUpperCase()} ${userId}: ${action}`);
  } catch (err) {
    console.error('Error logging activity:', err.message);
  }
}

/**
 * Finds user by ID
 */
async function getUserById(userType, userId) {
  try {
    return await User.findOne({
      id: userId.toUpperCase(),
      userType
    });
  } catch (err) {
    console.error('Error finding user:', err.message);
    return null;
  }
}

/**
 * Finds user by email
 */
async function getUserByEmail(email) {
  try {
    return await User.findOne({ email: email.toLowerCase() });
  } catch (err) {
    console.error('Error finding user:', err.message);
    return null;
  }
}

// ============================================
// INITIALIZATION - Create Demo Users
// ============================================

async function initializeDemoUsers() {
  try {
    // Check if users already exist
    const existingUser = await User.findOne({ id: 'P001' });
    if (existingUser) {
      console.log('✓ Demo users already in database');
      return;
    }

    console.log('Creating demo users...');

    const demoUsers = [
      // Patients
      {
        id: 'P001',
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1-800-123-4567',
        userType: 'patient',
        dob: '1990-05-15',
        address: '123 Main St, City, State 12345',
        medicalHistory: ['Diabetes', 'Hypertension'],
        password: 'password123'
      },
      {
        id: 'P002',
        name: 'Jane Smith',
        email: 'jane@example.com',
        phone: '+1-800-987-6543',
        userType: 'patient',
        dob: '1985-08-22',
        address: '456 Oak Ave, City, State 54321',
        medicalHistory: ['Asthma'],
        password: 'password123'
      },
      {
        id: 'P003',
        name: 'Ahmed Ali',
        email: 'ahmed@example.com',
        phone: '+1-800-456-7890',
        userType: 'patient',
        dob: '1992-03-10',
        address: '789 Elm Rd, City, State 99999',
        medicalHistory: [],
        password: 'password123'
      },
      // Doctors
      {
        id: 'D001',
        name: 'Dr. Ahmed Khan',
        email: 'ahmed@hospital.com',
        phone: '+1-800-111-2222',
        userType: 'doctor',
        specialization: 'General Medicine',
        qualifications: ['MD', 'Board Certified'],
        yearsOfExperience: 12,
        availability: ['Monday', 'Wednesday', 'Friday'],
        patients: ['P001', 'P002'],
        password: 'password123'
      },
      {
        id: 'D002',
        name: 'Dr. Sarah Johnson',
        email: 'sarah@hospital.com',
        phone: '+1-800-333-4444',
        userType: 'doctor',
        specialization: 'Cardiology',
        qualifications: ['MD', 'Fellow of American College of Cardiology'],
        yearsOfExperience: 15,
        availability: ['Tuesday', 'Thursday', 'Saturday'],
        patients: ['P001'],
        password: 'password123'
      },
      {
        id: 'D003',
        name: 'Dr. Michael Brown',
        email: 'michael@hospital.com',
        phone: '+1-800-555-6666',
        userType: 'doctor',
        specialization: 'Surgery',
        qualifications: ['MD', 'Board Certified Surgeon'],
        yearsOfExperience: 20,
        availability: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        patients: ['P002', 'P003'],
        password: 'password123'
      },
      // Nurses
      {
        id: 'N001',
        name: 'Nurse Maria',
        email: 'maria@hospital.com',
        phone: '+1-800-777-8888',
        userType: 'nurse',
        specialization: 'General Care',
        shift: 'Day (8AM-4PM)',
        yearsOfExperience: 8,
        assignedWards: ['ICU', 'General Ward A'],
        password: 'password123'
      },
      {
        id: 'N002',
        name: 'Nurse Ali',
        email: 'ali@hospital.com',
        phone: '+1-800-999-0000',
        userType: 'nurse',
        specialization: 'ICU Care',
        shift: 'Night (8PM-8AM)',
        yearsOfExperience: 10,
        assignedWards: ['ICU'],
        password: 'password123'
      },
      {
        id: 'N003',
        name: 'Nurse Lisa',
        email: 'lisa@hospital.com',
        phone: '+1-800-111-3333',
        userType: 'nurse',
        specialization: 'Emergency Care',
        shift: 'Day (8AM-4PM)',
        yearsOfExperience: 6,
        assignedWards: ['Emergency', 'General Ward B'],
        password: 'password123'
      }
    ];

    // Hash passwords and save users
    for (const userData of demoUsers) {
      const hashedPassword = await hashPassword(userData.password);
      const user = new User({
        ...userData,
        password: hashedPassword
      });
      await user.save();
    }

    console.log(`✓ Created ${demoUsers.length} demo users`);
  } catch (err) {
    console.error('Error creating demo users:', err.message);
  }
}

// ============================================
// ROUTES - AUTHENTICATION
// ============================================

/**
 * POST /api/auth/login
 */
app.post('/api/auth/login', async (req, res) => {
  try {
    const { userType, userId, password } = req.body;

    // Validate request
    if (!userType || !userId || !password) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Find user
    const user = await getUserById(userType, userId);
    if (!user) {
      await logActivity(userId.toUpperCase(), userType, 'Login Failed - User Not Found', {}, req.ip);
      return res.status(401).json({
        success: false,
        message: 'Invalid ID or password'
      });
    }

    // Compare passwords
    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      await logActivity(user.id, userType, 'Login Failed - Invalid Password', {}, req.ip);
      return res.status(401).json({
        success: false,
        message: 'Invalid ID or password'
      });
    }

    // Create session
    const sessionToken = generateSessionToken();
    const sessionData = {
      user: {
        id: user.id,
        type: userType,
        name: user.name,
        email: user.email
      },
      sessionId: sessionToken,
      createdAt: Date.now(),
      expiresAt: Date.now() + (24 * 60 * 60 * 1000)
    };

    req.session.userId = user.id;
    req.session.userType = userType;
    req.session.sessionToken = sessionToken;

    await logActivity(user.id, userType, 'Login Successful', { ip: req.ip }, req.ip);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: sessionData
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: error.message
    });
  }
});

/**
 * POST /api/auth/register
 */
app.post('/api/auth/register', async (req, res) => {
  try {
    const { userType, id, password, confirmPassword, name, email, phone } = req.body;

    // Validation
    if (!userType || !id || !password || !name || !email) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    if (!['patient', 'doctor', 'nurse'].includes(userType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user type'
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }
    app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await getUserByEmail(email);
    
    if (!user) {
      return res.status(200).json({ success: true, message: 'If the email exists, a reset link has been sent.' });
    }

    await logActivity(user.id, user.userType, 'Password Reset Requested', { email }, req.ip);
    
    res.status(200).json({
      success: true,
      message: 'Password reset link sent to your email'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

    // Check if ID exists
    const existingIdUser = await User.findOne({ id: id.toUpperCase() });
    if (existingIdUser) {
      return res.status(400).json({
        success: false,
        message: 'This ID already exists'
      });
    }

    // Check if email exists
    const existingEmailUser = await getUserByEmail(email);
    if (existingEmailUser) {
      return res.status(400).json({
        success: false,
        message: 'This email is already registered'
      });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create new user
    const newUser = new User({
      id: id.toUpperCase(),
      password: hashedPassword,
      name,
      email: email.toLowerCase(),
      phone: phone || '',
      userType,
      dob: '',
      address: '',
      medicalHistory: [],
      appointments: []
    });

    await newUser.save();
    await logActivity(newUser.id, userType, 'New Registration', { email }, req.ip);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        id: newUser.id,
        type: userType,
        name: newUser.name,
        email: newUser.email
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during registration',
      error: error.message
    });
  }
});

/**
 * POST /api/auth/logout
 */
app.post('/api/auth/logout', async (req, res) => {
  try {
    if (req.session.userId) {
      await logActivity(req.session.userId, req.session.userType, 'Logout', {}, req.ip);
    }
    req.session.destroy();
    res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error during logout'
    });
  }
});

// ============================================
// ROUTES - USER PROFILE
// ============================================

/**
 * GET /api/user/profile
 */
app.get('/api/user/profile', async (req, res) => {
  try {
    const { sessionId } = req.query;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: 'Session ID required'
      });
    }

    if (!req.session.userId) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session'
      });
    }

    const user = await User.findOne({ id: req.session.userId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: user
    });

  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

/**
 * PUT /api/user/profile
 */
app.put('/api/user/profile', async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session'
      });
    }

    const updateData = req.body;
    const allowedFields = ['phone', 'address', 'dob', 'email'];

    const user = await User.findOneAndUpdate(
      { id: req.session.userId },
      { $set: updateData },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    await logActivity(req.session.userId, req.session.userType, 'Profile Updated', {
      fields: Object.keys(updateData)
    }, req.ip);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });

  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// ============================================
// ROUTES - APPOINTMENTS
// ============================================

/**
 * POST /api/appointments/book
 */
app.post('/api/appointments/book', async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const { patientId, doctorId, appointmentDate, reason } = req.body;

    if (!patientId || !doctorId || !appointmentDate) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    const appointmentId = 'APT_' + Date.now();
    const appointment = new Appointment({
      appointmentId,
      patientId,
      doctorId,
      appointmentDate: new Date(appointmentDate),
      reason: reason || '',
      status: 'scheduled'
    });

    await appointment.save();
    await logActivity(req.session.userId, req.session.userType, 'Appointment Booked', {
      appointmentId,
      patientId,
      doctorId
    }, req.ip);

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      data: appointment
    });

  } catch (error) {
    console.error('Appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

/**
 * GET /api/appointments/list
 */
app.get('/api/appointments/list', async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const { patientId, doctorId } = req.query;
    let query = {};

    if (patientId) query.patientId = patientId;
    if (doctorId) query.doctorId = doctorId;

    const appointments = await Appointment.find(query).sort({ appointmentDate: 1 });

    res.status(200).json({
      success: true,
      data: appointments
    });

  } catch (error) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// ============================================
// ROUTES - ADMIN
// ============================================

/**
 * GET /api/admin/users
 */
app.get('/api/admin/users', async (req, res) => {
  try {
    const users = await User.find({}, { password: 0 }).select('-password');
    res.status(200).json({
      success: true,
      data: users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

/**
 * GET /api/admin/audit-log
 */
app.get('/api/admin/audit-log', async (req, res) => {
  try {
    const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(50);
    res.status(200).json({
      success: true,
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

/**
 * GET /api/status
 */
app.get('/api/status', async (req, res) => {
  try {
    const userCount = await User.countDocuments();
    const appointmentCount = await Appointment.countDocuments();
    const logCount = await AuditLog.countDocuments();

    res.status(200).json({
      success: true,
      message: 'Hospital Management System - Backend API is running',
      version: '2.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: {
        connected: mongoose.connection.readyState === 1,
        uri: MONGODB_URI,
        users: userCount,
        appointments: appointmentCount,
        auditLogs: logCount
      },
      endpoints: {
        authentication: [
          'POST /api/auth/login',
          'POST /api/auth/register',
          'POST /api/auth/logout'
        ],
        userProfile: [
          'GET /api/user/profile',
          'PUT /api/user/profile'
        ],
        appointments: [
          'POST /api/appointments/book',
          'GET /api/appointments/list'
        ],
        admin: [
          'GET /api/admin/users',
          'GET /api/admin/audit-log'
        ]
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// ============================================
// ERROR HANDLING
// ============================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    path: req.path
  });
});

app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, async () => {
  console.log('\n╔════════════════════════════════════════════╗');
  console.log('║  Hospital Management System - Backend v2.0  ║');
  console.log('║        MongoDB Integration                  ║');
  console.log('╚════════════════════════════════════════════╝\n');

  console.log(`✓ Server running on http://localhost:${PORT}`);
  console.log(`✓ API Status: http://localhost:${PORT}/api/status\n`);

  // Initialize demo users
  await initializeDemoUsers();

  console.log('Demo Credentials:');
  console.log('  Patient  - ID: P001 | Password: password123');
  console.log('  Doctor   - ID: D001 | Password: password123');
  console.log('  Nurse    - ID: N001 | Password: password123\n');

  console.log('Features:');
  console.log('  ✓ MongoDB database integration');
  console.log('  ✓ User authentication with password hashing');
  console.log('  ✓ Appointment management');
  console.log('  ✓ Audit logging');
  console.log('  ✓ Profile management\n');
});

process.on('SIGTERM', () => {
  console.log('\nServer shutting down...');
  mongoose.connection.close();
  process.exit(0);
});
