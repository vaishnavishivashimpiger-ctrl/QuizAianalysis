const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const PLACEHOLDERS = new Set([
  '',
  'YOUR_MONGODB_ATLAS_CONNECTION_STRING',
  'YOUR_LONG_RANDOM_SECRET',
  'YOUR_AI_API_KEY',
  'YOUR_CLOUD_NAME',
  'YOUR_CLOUDINARY_API_KEY',
  'YOUR_CLOUDINARY_API_SECRET',
]);

const isConfiguredValue = (val) => Boolean(val && !PLACEHOLDERS.has(String(val).trim()));

const cloudinaryCloudName = process.env.CLOUDINARY_CLOUD_NAME || '';
const cloudinaryApiKey = process.env.CLOUDINARY_API_KEY || '';
const cloudinaryApiSecret = process.env.CLOUDINARY_API_SECRET || '';

const env = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || '',
  isMongoConfigured: isConfiguredValue(process.env.MONGODB_URI),
  mongodbDnsServers: (process.env.MONGODB_DNS_SERVERS || '')
    .split(',')
    .map((server) => server.trim())
    .filter(Boolean),
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  aiApiKey: process.env.AI_API_KEY || '',
  isAiConfigured: isConfiguredValue(process.env.AI_API_KEY),
  aiProvider: process.env.AI_PROVIDER || 'auto',
  allowLocalAiFallback: process.env.ALLOW_LOCAL_AI_FALLBACK !== 'false',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  maxPdfSizeMb: parseInt(process.env.MAX_PDF_SIZE_MB || '15', 10),
  cloudinary: {
    cloudName: cloudinaryCloudName,
    apiKey: cloudinaryApiKey,
    apiSecret: cloudinaryApiSecret,
    isConfigured:
      isConfiguredValue(cloudinaryCloudName) &&
      isConfiguredValue(cloudinaryApiKey) &&
      isConfiguredValue(cloudinaryApiSecret),
  },
};

module.exports = { env, isConfiguredValue };
