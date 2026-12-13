import db from '../db/knex.js';
import { pollImports } from './imports/poll.ts';

const stop = new AbortController();
process.once('SIGTERM', () => stop.abort());
process.once('SIGINT', () => stop.abort());
try {
  await pollImports(stop.signal);
} finally {
  await db.destroy();
}
