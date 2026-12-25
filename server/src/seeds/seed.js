import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { ensureDemoData } from './seedData.js';

async function runSeed() {
  try {
    await connectDatabase();
    await ensureDemoData();
  } catch (error) {
    console.error('[seed] Failed to seed database:', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

runSeed();
