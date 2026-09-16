require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initPool, closePool } = require('./db/oracleConnection');

const authRoutes = require('./routes/authRoutes');
const { router: leaveRoutes } = require('./routes/leaveRoutes');
const adminRoutes = require('./routes/adminRoutes');
const hodRoutes = require('./routes/hodRoutes');
const mdRoutes = require('./routes/mdRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

<<<<<<< HEAD
=======
// const app = express();
// app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
// app.use(express.json());
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9

const app = express();

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost',
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'dssskl-leave-backend', time: new Date().toISOString() }));

app.use('/api/auth', authRoutes);
app.use('/api', leaveRoutes);          // /api/employees/:empId/..., /api/leave-requests...
app.use('/api/admin', adminRoutes);
app.use('/api/hod', hodRoutes);
app.use('/api/md', mdRoutes);
app.use('/api/notifications', notificationRoutes);

app.use((req, res) => res.status(404).json({ ok: false, error: 'Not found.' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ ok: false, error: 'Unexpected server error.' });
});

const PORT = process.env.PORT || 4000;

<<<<<<< HEAD
let server;

initPool()
  .then(() => {
    server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
    server.on('error', (err) => {
      console.error('[server] HTTP server error:', err);
    });
=======
initPool()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
  })
  .catch((err) => {
    console.error('[server] failed to connect to Oracle DB:', err.message);
    process.exit(1);
  });

<<<<<<< HEAD
// ============================================================================
// Crash safety net.
// ============================================================================
process.on('unhandledRejection', (reason) => {
  console.error('[fatal-avoided] Unhandled promise rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[fatal-avoided] Uncaught exception:', err);
});


// ----------------------------------------------------------------------------

async function shutdown() {
  console.log('[server] shutting down...');
  if (server) server.close();
  await closePool();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
=======
process.on('SIGINT', async () => { await closePool(); process.exit(0); });
process.on('SIGTERM', async () => { await closePool(); process.exit(0); });

>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
