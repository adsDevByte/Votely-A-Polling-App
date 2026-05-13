require('dotenv').config();
const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const cors       = require('cors');
const mongoose   = require('mongoose');
const path       = require('path');

const authRoutes     = require('./routes/auth');
const pollRoutes     = require('./routes/polls');
const responseRoutes = require('./routes/responses');
const socketHandler  = require('./socket');

const app    = express();
const server = http.createServer(app);

// ================= SOCKET.IO =================
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || true,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

socketHandler(io);

// ================= MIDDLEWARE =================
app.use(cors({
  origin: process.env.CLIENT_URL || true,
  credentials: true,
}));

app.use(express.json());

// Attach io to req
app.use((req, _res, next) => {
  req.io = io;
  next();
});

// ================= API ROUTES =================
app.use('/api/auth',      authRoutes);
app.use('/api/polls',     pollRoutes);
app.use('/api/responses', responseRoutes);

// Health check (for Railway)
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// ================= FRONTEND SERVING =================
if (process.env.NODE_ENV === 'production') {
  const publicPath = path.join(__dirname, '../public');

  app.use(express.static(publicPath));

  // React Router support
  app.get('*', (req, res) => {
    res.sendFile(path.join(publicPath, 'index.html'));
  });
}

// ================= SERVER START =================
const PORT = process.env.PORT || 3001;

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

// ================= DATABASE =================
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/pollify')
  .then(() => {
    console.log('✅ MongoDB connected');
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err);
  });
