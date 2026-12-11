import dns from 'node:dns';
import mongoose from 'mongoose';

dns.setServers(['8.8.8.8', '1.1.1.1']); // Node's resolver is refused by some routers' DNS for Atlas SRV lookups

// options lets tests connect to a separate database: connectDB({ dbName: 'resolveit_test' })
export default async function connectDB(options = {}) {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, options);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
}
