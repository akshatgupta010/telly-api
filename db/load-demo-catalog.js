import db from './knex.js';
import { ensureDemoCatalog } from './seeds/shows_seed.js';

try {
  await ensureDemoCatalog(db);
} finally {
  await db.destroy();
}
