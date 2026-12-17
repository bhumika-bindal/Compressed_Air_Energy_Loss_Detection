require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DB_HOST: process.env.DB_HOST || 'localhost',
  DB_PORT: parseInt(process.env.DB_PORT || '3306', 10),
  DB_USER: process.env.DB_USER || 'root',
  DB_PASSWORD: process.env.DB_PASSWORD || 'root',
  DB_NAME: process.env.DB_NAME || 'compressed_air_db',
  JWT_SECRET: process.env.JWT_SECRET || 'hcl_compressed_air_secret_key_2026_industrial_ai',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
  ML_ENGINE_URL: process.env.ML_ENGINE_URL || 'http://127.0.0.1:5001',
  DEFAULT_ELECTRICITY_TARIFF: parseFloat(process.env.DEFAULT_ELECTRICITY_TARIFF || '8.50'),
  DEFAULT_CO2_FACTOR: parseFloat(process.env.DEFAULT_CO2_FACTOR || '0.71'),
  DEFAULT_COMPRESSOR_SEC: parseFloat(process.env.DEFAULT_COMPRESSOR_SEC || '0.1200'),
  SIMULATION_INTERVAL_MS: parseInt(process.env.SIMULATION_INTERVAL_MS || '3000', 10),
  ALERT_COOLDOWN_MINUTES: parseInt(process.env.ALERT_COOLDOWN_MINUTES || '15', 10)
};

