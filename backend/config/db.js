const mongoose = require('mongoose');
const logger = require('../utils/logger');

let mongod = null;

const connectDB = async () => {
  try {
    if (process.env.MONGODB_URI) {
      const conn = await mongoose.connect(process.env.MONGODB_URI);
      logger.info(`MongoDB connected: ${conn.connection.host}`);
    } else {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongod = await MongoMemoryServer.create();
      const uri = mongod.getUri();
      const conn = await mongoose.connect(uri);
      logger.info(`In-memory MongoDB connected: ${conn.connection.host}`);
    }
  } catch (error) {
    logger.error(`MongoDB Error: ${error.message}`);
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