const mongoose = require('mongoose');

const dotenv = require('dotenv');
dotenv.config();

const MONGODB_URI =
  process.env.MONGODB_URI;

const connectDB = async () => {
  try {
    // if (!MONGODB_URI) {
    //   throw new Error('MongoDB URI is missing');
    // }
console.log(process.env.MONGODB_URI)
    const conn = await mongoose.connect(MONGODB_URI);

    console.log('MongoDB connected successfully!');
    console.log(`Host: ${conn.connection.host}`);

  } catch (error) {
    console.error('MongoDB Error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;