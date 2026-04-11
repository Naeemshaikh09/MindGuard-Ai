const mongoose = require('mongoose');
const logger = require('../utils/logger');

let mongod = null;

const connectDB = async () => {
  try {
    if (process.env.MONGODB_URI) {
      const conn = await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 10000, // fail fast if Atlas is unreachable
        socketTimeoutMS: 45000,
      });
      logger.info(`MongoDB connected: ${conn.connection.host}`);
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
    logger.error(`MongoDB connection failed: ${error.message}`);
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