require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const { testConnection } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const electricianRoutes = require('./routes/electricianRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const { initSocketServer } = require('./sockets/socketHandler');

const app = express();
const server = http.createServer(app);

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    credentials: true,
  },
});

app.set('io', io);
initSocketServer(io);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await testConnection();
    return res.json({ status: 'ok', database: 'connected', service: 'voltgo-api' });
  } catch (err) {
    return res.status(503).json({ status: 'degraded', database: 'disconnected', error: err.message });
  }
});

// Mount REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/electricians', electricianRoutes);
app.use('/api/bookings', bookingRoutes);

// 404 handler
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Centralized error handler
app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  const status = err.statusCode || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
});

const PORT = Number(process.env.PORT || 5000);

async function start() {
  try {
    await testConnection();
    console.log('[DB] MySQL connection pool ready.');
  } catch (err) {
    console.warn(`[DB] Warning: Could not connect to MySQL yet (${err.message}).`);
    console.warn('[DB] Verify .env DB_* credentials and that voltgo_db schema is loaded.');
  }

  server.listen(PORT, () => {
    console.log(`[VoltGo API] Running on http://localhost:${PORT}`);
    console.log(`[VoltGo WS]  Socket.io listening on ws://localhost:${PORT}`);
  });
}

start();
