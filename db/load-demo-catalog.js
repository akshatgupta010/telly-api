import db from './knex.js';
import { sampleShows } from './seeds/shows_seed.js';

try {
  await db('shows').insert(sampleShows).onConflict('name').ignore();
} finally {
  await db.destroy();
}
