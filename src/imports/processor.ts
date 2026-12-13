import { parse } from 'csv-parse/sync';
import db from '../../db/knex.js';
import type { ImportJob } from '../models/imports.model.ts';
import { createShowSchema, type Show, type ShowInput } from '../validators/show.schema.ts';

const header = ['name', 'channel', 'genre', 'rating', 'explicit'];
const maxRows = 500;

function readRows(csv: string): { rows: string[][] } | { message: string } {
  let records: string[][];
  try {
    records = parse(csv, { bom: true, skip_empty_lines: true, relax_column_count: true });
  } catch {
    return { message: 'Malformed CSV' };
  }
  const [columns, ...rows] = records;
  if (columns?.join(',') !== header.join(',') || columns.length !== header.length) {
    return { message: `Expected header: ${header.join(',')}` };
  }
  if (rows.length < 1 || rows.length > maxRows) return { message: `Expected 1 to ${maxRows} data rows` };
  return { rows };
}

function validateRows(rows: string[][]) {
  const shows = new Map<string, { row: number; show: ShowInput }>();
  const errors: ImportJob['errors'] = [];
  for (const [index, record] of rows.entries()) {
    const row = index + 2;
    const [name, channel, genre, rating, explicit] = record;
    const result = createShowSchema.safeParse({
      name, channel, genre, rating: /^[1-5]$/.test(rating ?? '') ? Number(rating) : undefined,
      explicit: explicit === 'true' ? true : explicit === 'false' ? false : undefined,
    });
    if (record.length !== header.length || !result.success) {
      const message = result.success ? 'Expected five columns' : result.error.issues
        .map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
      errors.push({ row, message });
    } else if (shows.has(result.data.name)) {
      errors.push({ row, message: 'Show name is duplicated in this import' });
    } else {
      shows.set(result.data.name, { row, show: result.data });
    }
  }
  return { shows, errors };
}

export function processNextImport() {
  return db.transaction(async (trx) => {
    // Hold the job lock until its catalog writes and outcome commit together.
    const job = await trx<ImportJob>('import_jobs').where({ status: 'queued' })
      .orderBy('id').forUpdate().skipLocked().first();
    if (!job) return false;
    const current = trx<ImportJob>('import_jobs').where({ id: job.id });
    const attempts = job.attempts + 1;
    const parsed = readRows(job.csv ?? '');
    if ('message' in parsed) {
      await current.update({ status: 'failed', attempts, csv: null, errors: trx.raw('?::jsonb', [JSON.stringify([parsed])]) });
      return true;
    }

    const { shows, errors } = validateRows(parsed.rows);
    const candidates = Array.from(shows.values(), ({ show }) => show);
    let inserted: Pick<Show, 'name'>[];
    try {
      inserted = candidates.length === 0 ? [] : await trx.transaction((savepoint) => savepoint<Show>('shows')
        .insert(candidates.sort((a, b) => a.name.localeCompare(b.name, 'en')))
        .onConflict('name').ignore().returning('name'));
    } catch (error) {
      console.error('CSV import transaction failed', { jobId: job.id, error });
      const exhausted = attempts >= 3;
      await current.update({ attempts, ...(exhausted && { status: 'failed', csv: null,
        errors: trx.raw('?::jsonb', [JSON.stringify([{ message: 'Import failed after three attempts' }])]) }) });
      return true;
    }

    const names = new Set(inserted.map(({ name }) => name));
    for (const [name, { row }] of shows) {
      if (!names.has(name)) errors.push({ row, message: 'Show name already exists' });
    }
    errors.sort((a, b) => (a.row ?? 0) - (b.row ?? 0));
    await current.update({ status: 'completed', attempts, inserted: names.size,
      csv: null, errors: trx.raw('?::jsonb', [JSON.stringify(errors)]) });
    return true;
  });
}
