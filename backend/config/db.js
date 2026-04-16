const mongoose = require('mongoose');
const logger = require('../utils/logger');

let mongod = null;

const MONGO_OPTIONS = {
  serverSelectionTimeoutMS: 10000, // fail fast if Atlas is unreachable
  socketTimeoutMS: 45000,
  maxPoolSize: 50,       // INCREASED: max concurrent connections for high load (was 20)
  minPoolSize: 5,        // INCREASED: keep more connections warm (was 2)
  connectTimeoutMS: 10000,
  maxIdleTimeMS: 30000,  // NEW: close idle connections after 30s
  bufferMaxEntries: 0,   // NEW: disable mongoose buffering for better error handling
  bufferCommands: false, // NEW: disable command buffering
  heartbeatFrequencyMS: 10000, // NEW: check connection health every 10s
};

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 3000;

async function connectWithRetry(uri, options, attempt = 1) {
  try {
    const conn = await mongoose.connect(uri, options);
    logger.info(`MongoDB connected: ${conn.connection.host}`);

    // Connection event listeners for monitoring
    mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
    mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));
    mongoose.connection.on('error', (err) => logger.error('MongoDB error: ' + err.message));

    return conn;
  } catch (error) {
    if (attempt < MAX_RETRIES) {
      logger.warn(`MongoDB connection attempt ${attempt} failed: ${error.message}. Retrying in ${RETRY_DELAY_MS / 1000}s...`);
      await new Promise(r => setTimeout(r, RETRY_DELAY_MS * attempt)); // exponential backoff
      return connectWithRetry(uri, options, attempt + 1);
    }
    throw error;
  }
}

const connectDB = async () => {
  try {
    if (process.env.MONGODB_URI) {
      await connectWithRetry(process.env.MONGODB_URI, MONGO_OPTIONS);
    } else {
      if (process.env.NODE_ENV === 'production') {
        logger.error('MONGODB_URI is required in production');
        process.exit(1);
      }
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongod = await MongoMemoryServer.create();
      const uri = mongod.getUri();
      const conn = await mongoose.connect(uri);
      logger.info(`In-memory MongoDB connected: ${conn.connection.host}`);
    }
  } catch (error) {
    logger.error(`MongoDB connection failed after ${MAX_RETRIES} attempts: ${error.message}`);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
    if (mongod) {
      await mongod.stop();
      logger.info('In-memory MongoDB stopped');
    }
  } catch (error) {
    logger.error(`Error closing DB: ${error.message}`);
  }
};

module.exports = { connectDB, disconnectDB };