import db from './knex.js';
import { ensureDemoCatalog } from './seeds/shows_seed.js';

try {
  await db.migrate.latest();
  if (process.argv.includes('--demo')) await ensureDemoCatalog(db);
  await import('../dist/src/server.js');
} catch (error) {
  console.error('Container startup failed', error);
  await db.destroy();
  process.exitCode = 1;
}
