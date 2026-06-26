const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/db');
const menuRoutes = require('./routes/menu');
const orderRoutes = require('./routes/orders');

const app = express();
const server = http.createServer(app);

// Enable CORS for frontend development server
const corsOptions = {
  origin: '*', // In production, restrict this to your frontend URL
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type']
};

app.use(cors(corsOptions));
app.use(express.json());

// Initialize MongoDB
connectDB();

// Initialize Socket.io
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE']
  }
});

// Middleware to attach socket.io instance to request object
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Routes
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);

// Root route for backend health check
app.get('/', (req, res) => {
  res.send('QR-Based Restaurant Ordering & Kitchen API is running...');
});

// Socket.io Connection Logic
io.on('connection', (socket) => {
  console.log(`New client connected: ${socket.id}`);

  // Client joins a specific order tracking room
  socket.on('join_order', (orderId) => {
    console.log(`Socket ${socket.id} joined room for order: ${orderId}`);
    socket.join(orderId);
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
