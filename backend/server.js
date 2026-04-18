const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const messageRoutes = require('./routes/messageRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Import middleware
const errorHandler = require('./middleware/errorHandler');

const app = express();
const server = http.createServer(app);

// Get frontend URL from environment with fallback
const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
const backendUrl = process.env.BACKEND_URL || "http://localhost:5000";

console.log('Frontend URL:', frontendUrl);
console.log('Backend URL:', backendUrl);

// Socket.io configuration with proper CORS and transport options
const io = new Server(server, {
  cors: {
    origin: frontendUrl,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"]
  },
  transports: ['websocket', 'polling']
});

// Store io instance in app for access in controllers
app.set('io', io);

// Enhanced CORS configuration
app.use(cors({
  origin: frontendUrl,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"]
}));

// Handle preflight requests
app.options('*', cors());

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "blob:", "http:", "https:"],
      connectSrc: ["'self'", frontendUrl, backendUrl, "ws:", "wss:"]
    }
  }
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Serve uploads folder with proper CORS headers
app.use('/uploads', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', frontendUrl);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  next();
});

// Static file serving
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  setHeaders: (res, path) => {
    if (path.endsWith('.jpg') || path.endsWith('.jpeg') || path.endsWith('.png')) {
      res.setHeader('Content-Type', 'image/jpeg');
    }
  }
}));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/admin', adminRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Socket.io authentication middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      console.log('Socket connection rejected: No token provided');
      return next(new Error('Authentication error: No token provided'));
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const User = require('./models/User');
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user) {
      console.log('Socket connection rejected: User not found');
      return next(new Error('Authentication error: User not found'));
    }
    
    if (user.status !== 'active') {
      console.log('Socket connection rejected: User not active');
      return next(new Error('Authentication error: User not active'));
    }
    
    socket.userId = user._id.toString();
    socket.user = user;
    console.log('Socket authenticated for user:', user._id, user.name);
    next();
  } catch (error) {
    console.error('Socket auth error:', error.message);
    next(new Error('Authentication error: Invalid token'));
  }
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.userId, socket.user.name);

  // Join user to their personal room
  socket.join(socket.userId);
  socket.join('online-users');

  // Update user's online status
  const User = require('./models/User');
  User.findByIdAndUpdate(socket.userId, { 
    lastActive: new Date(),
    isOnline: true 
  }).catch(console.error);

  socket.on('join-match', (matchId) => {
    socket.join(matchId);
    console.log(`User ${socket.userId} joined match room: ${matchId}`);
  });

  socket.on('leave-match', (matchId) => {
    socket.leave(matchId);
    console.log(`User ${socket.userId} left match room: ${matchId}`);
  });

  socket.on('send-message', async (data) => {
    try {
      const { matchId, content } = data;
      console.log('Message received:', { matchId, content, sender: socket.userId });

      // Verify user is part of this match
      const Match = require('./models/Match');
      const match = await Match.findOne({
        _id: matchId,
        users: socket.userId,
        status: 'matched'
      });

      if (!match) {
        console.log('Match not found or user not in match:', matchId);
        return socket.emit('error', { message: 'Match not found' });
      }

      // Create and save message
      const Message = require('./models/Message');
      const message = new Message({
        matchId,
        sender: socket.userId,
        content: content.trim()
      });

      await message.save();
      await message.populate('sender', 'name profilePicture');

      // Update match's last message
      match.lastMessage = message._id;
      match.lastMessageAt = new Date();
      
      // Increment unread count for recipient
      const recipientId = match.users.find(id => id.toString() !== socket.userId);
      if (recipientId) {
        match.unreadCount = (match.unreadCount || 0) + 1;
      }
      
      await match.save();

      // Emit to all users in the match room
      io.to(matchId).emit('new-message', message);
      console.log('Message sent to room:', matchId);

      // Notify the recipient if they're online
      if (recipientId) {
        io.to(recipientId.toString()).emit('message-notification', {
          matchId,
          message: message.content,
          sender: message.sender.name,
          senderId: message.sender._id,
          timestamp: new Date()
        });
        console.log('Notification sent to recipient:', recipientId);
      }

    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('error', { 
        message: 'Failed to send message', 
        error: error.message 
      });
    }
  });

  socket.on('typing-start', (data) => {
    const { matchId } = data;
    socket.to(matchId).emit('user-typing', {
      userId: socket.userId,
      userName: socket.user.name,
      typing: true
    });
  });

  socket.on('typing-stop', (data) => {
    const { matchId } = data;
    socket.to(matchId).emit('user-typing', {
      userId: socket.userId,
      userName: socket.user.name,
      typing: false
    });
  });

  socket.on('disconnect', async (reason) => {
    console.log('User disconnected:', socket.userId, 'Reason:', reason);
    
    // Update user's online status
    try {
      await User.findByIdAndUpdate(socket.userId, { 
        isOnline: false,
        lastActive: new Date()
      });
    } catch (error) {
      console.error('Error updating user status on disconnect:', error);
    }
    
    socket.leave('online-users');
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    message: 'Route not found',
    path: req.originalUrl,
    method: req.method
  });
});

// Error handling middleware
app.use(errorHandler);

// Connect to MongoDB
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/friendfinder4u';
mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('MongoDB connected successfully');
  console.log('Database:', mongoose.connection.name);
})
.catch(err => {
  console.error('MongoDB connection error:', err);
  process.exit(1);
});

// MongoDB connection events
mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected');
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 Frontend URL: ${frontendUrl}`);
  console.log(`🔗 Backend URL: ${backendUrl}`);
  console.log(`📡 Socket.io enabled`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down server gracefully...');
  
  try {
    // Close MongoDB connection
    await mongoose.connection.close();
    console.log('✅ MongoDB connection closed');
    
    // Close HTTP server
    server.close(() => {
      console.log('✅ Server stopped');
      process.exit(0);
    });
    
    // Force close after 5 seconds
    setTimeout(() => {
      console.log('❌ Force shutdown');
      process.exit(1);
    }, 5000);
    
  } catch (error) {
    console.error('Error during shutdown:', error);
    process.exit(1);
  }
});

// Handle unhandled rejections
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

module.exports = { app, server, io };