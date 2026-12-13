import db from '../db/knex.js';
import { z } from 'zod';
import { hashPassword } from './auth/password.ts';

try {
  const email = z.email().trim().toLowerCase().max(254).parse(process.env.ADMIN_EMAIL);
  const password = z.string().min(12).max(128).parse(process.env.ADMIN_PASSWORD);
  const inserted = await db('users').insert({ email, password_hash: await hashPassword(password), is_admin: true })
    .onConflict('email').ignore().returning('id');
  if (inserted.length === 0) throw new Error('An account with that email already exists');
  console.log('Admin created');
} catch {
  console.error('Admin creation failed. Check the database, email availability, and required admin settings.');
  process.exitCode = 1;
} finally {
  await db.destroy();
}
