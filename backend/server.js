const app = require('./app');
const { env } = require('./config/env');
const { connectDB } = require('./config/db');

const startServer = async () => {
  try {
    await connectDB();
  } catch (err) {
    console.warn(`Starting HTTP server without active MongoDB connection: ${err.message}`);
    console.warn('Configure a valid MongoDB Atlas URI in backend/.env to enable database persistence.');
  }

  const server = app.listen(env.port, () => {
    console.log(`PDF2Quiz AI backend running on port ${env.port} (${env.nodeEnv})`);
  });

  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled Promise Rejection:', reason);
    server.close(() => process.exit(1));
  });
};

startServer();
