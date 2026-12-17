require('dotenv').config();
const crypto = require('crypto');

const NODE_ENV = process.env.NODE_ENV || 'development';
const JWT_SECRET = process.env.JWT_SECRET || (
  NODE_ENV === 'production' ? '' : crypto.randomBytes(32).toString('hex')
);

if (NODE_ENV === 'production' && !JWT_SECRET) {
  throw new Error('JWT_SECRET must be configured when NODE_ENV=production.');
}

module.exports = {
  PORT: process.env.PORT || 5000,
  HOST: process.env.HOST || '127.0.0.1',
  NODE_ENV,
  DB_HOST: process.env.DB_HOST || 'localhost',
  DB_PORT: parseInt(process.env.DB_PORT || '3306', 10),
  DB_USER: process.env.DB_USER || 'root',
  DB_PASSWORD: process.env.DB_PASSWORD || '',
  DB_NAME: process.env.DB_NAME || 'compressed_air_db',
  JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
  ML_ENGINE_URL: process.env.ML_ENGINE_URL || 'http://127.0.0.1:5001',
  CORS_ORIGINS: (process.env.CORS_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean),
  DEFAULT_ELECTRICITY_TARIFF: parseFloat(process.env.DEFAULT_ELECTRICITY_TARIFF || '8.50'),
  DEFAULT_CO2_FACTOR: parseFloat(process.env.DEFAULT_CO2_FACTOR || '0.71'),
  DEFAULT_COMPRESSOR_SEC: parseFloat(process.env.DEFAULT_COMPRESSOR_SEC || '0.1200'),
  SIMULATION_INTERVAL_MS: parseInt(process.env.SIMULATION_INTERVAL_MS || '3000', 10),
  ALERT_COOLDOWN_MINUTES: parseInt(process.env.ALERT_COOLDOWN_MINUTES || '15', 10)
};

