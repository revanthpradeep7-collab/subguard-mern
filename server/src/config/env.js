import dotenv from 'dotenv';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable must be set in production.');
}

if (isProduction && !process.env.MONGODB_URI && process.env.USE_IN_MEMORY_DB !== 'true') {
  throw new Error('MONGODB_URI environment variable must be set in production.');
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/subguard',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  seedOnEmpty: process.env.SEED_ON_EMPTY === 'true',
  jwtSecret: process.env.JWT_SECRET || 'subguard-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};
