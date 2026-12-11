import { pool } from '../db/index.js';

const connectDatabase = async () => {
  try {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured');
    const client = await pool.connect();
    client.release();
  } catch {
    console.error('Database connection failed');
    process.exit(1);
  }
};

export default connectDatabase;
