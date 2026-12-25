process.env.USE_IN_MEMORY_DB = 'true';
process.env.SEED_ON_EMPTY = 'true';

await import('./server.js');
