import "dotenv/config";
import app from "./app.ts";
import db from '../db/knex.js';
import { pollImports } from './imports/poll.ts';

const port = Number(process.env.PORT ?? 3000);

const server = app.listen(port, () =>
  console.log(`Server running on http://localhost:${port}`),
);
const stop = new AbortController();
const worker = process.env.RUN_IMPORT_WORKER === 'true' ? pollImports(stop.signal) : Promise.resolve();

function shutdown() {
  stop.abort();
  server.close(async () => {
    try { await worker; }
    finally { await db.destroy(); }
  });
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
