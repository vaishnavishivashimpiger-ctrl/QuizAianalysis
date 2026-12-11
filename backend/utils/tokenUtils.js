const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { env } = require('../config/env');

const signAuthToken = (userId) => {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is missing in environment configuration');
  }
  return jwt.sign({ id: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};

const verifyAuthToken = (token) => {
  return jwt.verify(token, env.jwtSecret);
};

const createResetToken = () => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
  return { rawToken, hashedToken, expiresAt };
};

const hashResetToken = (rawToken) => {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
};

module.exports = {
  signAuthToken,
  verifyAuthToken,
  createResetToken,
  hashResetToken,
};
