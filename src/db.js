import mongoose from 'mongoose';
import  config  from './config.js';

export async function connectDB() {
  if (!config.mongoUri) {
    console.error('MONGODB_URI missing in env');
    process.exit(1);
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongoUri);
  console.log('✅ MongoDB connected');
}
