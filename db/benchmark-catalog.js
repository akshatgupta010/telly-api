import db from './knex.js';

try {
  await db.transaction(async (trx) => {
    await trx.raw('CREATE TEMP TABLE catalog_bench (id integer PRIMARY KEY, genre text NOT NULL, name text NOT NULL) ON COMMIT DROP');
    await trx.raw(`INSERT INTO catalog_bench SELECT n, 'Genre ' || (n % 1000), 'Show ' || n FROM generate_series(1, 100000) AS n`);
    await trx.raw('ANALYZE catalog_bench');

    async function measure() {
      const { rows } = await trx.raw(`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
        SELECT * FROM catalog_bench WHERE genre = ? AND id > ? ORDER BY id LIMIT ?`, ['Genre 42', 20000, 21]);
      const { Plan, 'Execution Time': timeMs } = rows[0]['QUERY PLAN'][0];
      return { timeMs, plan: Plan.Plans?.[0]?.['Index Name'] ?? Plan['Node Type'], buffers: Plan['Local Hit Blocks'] + Plan['Local Read Blocks'] };
    }

    await measure();
    const before = await measure();
    await trx.raw('CREATE INDEX catalog_bench_genre_id ON catalog_bench (genre, id)');
    await measure();
    const after = await measure();
    console.log(JSON.stringify({ rows: 100000, before, after }, null, 2));
  });
} finally {
  await db.destroy();
}
