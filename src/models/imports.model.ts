import db from '../../db/knex.js';

type JobError = { row?: number; message: string };
export type ImportJob = {
  id: number; user_id: number; csv: string | null; status: 'queued' | 'completed' | 'failed';
  attempts: number; inserted: number; errors: JobError[]; created_at: Date;
};
const columns = ['id', 'status', 'attempts', 'inserted', 'errors', 'created_at'] as const;

export async function enqueue(userId: number, csv: string) {
  const [job] = await db<ImportJob>('import_jobs').insert({ user_id: userId, csv }).returning(columns);
  return job;
}

export const findJob = (userId: number, id: number) => db<ImportJob>('import_jobs')
  .where({ user_id: userId, id }).first(...columns);
