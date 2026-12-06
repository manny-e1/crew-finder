import mongoose from 'mongoose';

const connectDatabase = async () => {
  try {
    const databaseUrl = process.env.MONGO_DB_LOCAL;
    if (!databaseUrl) throw new Error('MONGO_DB_LOCAL is not configured');
    await mongoose.connect(databaseUrl);
  } catch {
    console.error('Database connection failed');
    process.exit(1);
  }
};

export default connectDatabase;
