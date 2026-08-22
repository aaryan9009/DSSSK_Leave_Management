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

// const app = express();
// app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
// app.use(express.json());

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

initPool()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[server] failed to connect to Oracle DB:', err.message);
    process.exit(1);
  });

process.on('SIGINT', async () => { await closePool(); process.exit(0); });
process.on('SIGTERM', async () => { await closePool(); process.exit(0); });

