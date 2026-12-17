require('dotenv').config();
const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const { initializeDatabase } = require('./config/database');
const { getStorageMode } = require('./config/database');

const app = express();

// ── Middleware ─────────────────────────────────────────────────────
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.CORS_ORIGINS.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS.'));
  }
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Routes ────────────────────────────────────────────────────────
app.use('/api/auth', require('./routes/auth'));
app.use('/api/compressors', require('./routes/compressors'));
app.use('/api/zones', require('./routes/zones'));
app.use('/api/sensors', require('./routes/sensors'));
app.use('/api/sensor-readings', require('./routes/sensorReadings'));
app.use('/api/simulation', require('./routes/simulation'));
app.use('/api/detection', require('./routes/detection'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/recommendations', require('./routes/recommendations'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/dashboard', require('./routes/dashboard'));

// ── Health check ──────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ONLINE',
    timestamp: new Date().toISOString(),
    port: env.PORT,
    storage: getStorageMode()
  });
});

// ── 404 handler ───────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found.` });
});

// ── Global error handler ──────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Global Error]', err);
  const status = err.statusCode || 500;
  const message = env.NODE_ENV === 'production' && status === 500
    ? 'Internal server error'
    : err.message || 'Internal server error';
  res.status(status).json({ success: false, message });
});

// ── Start ─────────────────────────────────────────────────────────
initializeDatabase()
  .then(() => {
    app.listen(env.PORT, env.HOST, () => {
      console.log(`\n✅  Compressed-Air Intelligence API`);
      console.log(`    Server  : http://localhost:${env.PORT}`);
      console.log(`    Health  : http://localhost:${env.PORT}/api/health`);
      console.log(`    ML Svc  : ${env.ML_ENGINE_URL}`);
      console.log(`    Mode    : ${env.NODE_ENV}\n`);
      console.log(`    Storage : ${getStorageMode()}`);
    });
  })
  .catch(err => {
    console.error('Fatal: could not start server:', err.message);
    process.exit(1);
  });

