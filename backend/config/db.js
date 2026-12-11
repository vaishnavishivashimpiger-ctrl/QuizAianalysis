const mongoose = require('mongoose');
const dns = require('dns');
const { env } = require('./env');

let lastConnectionError = null;

const STATE_MAP = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const connectDB = async () => {
  if (!env.isMongoConfigured) {
    lastConnectionError =
      'MONGODB_URI is not configured in backend/.env. Set your MongoDB Atlas connection string.';
    throw new Error(lastConnectionError);
  }

  try {
    if (env.mongodbDnsServers.length > 0) {
      dns.setServers(env.mongodbDnsServers);
    }
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 10000,
    });
    lastConnectionError = null;
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    lastConnectionError = err.message;
    console.error(`MongoDB connection error: ${err.message}`);
    throw err;
  }
};

const getDatabaseStatus = () => {
  const readyState = mongoose.connection.readyState;
  return {
    state: env.isMongoConfigured ? STATE_MAP[readyState] || 'unknown' : 'unconfigured',
    readyState,
    configured: env.isMongoConfigured,
    host: mongoose.connection.host || null,
    error: lastConnectionError,
  };
};

module.exports = { connectDB, getDatabaseStatus };
