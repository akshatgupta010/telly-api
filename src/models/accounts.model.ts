import { createHash, randomBytes } from 'node:crypto';
import db from '../../db/knex.js';

type User = { id: number; email: string; password_hash: string; is_admin: boolean };
export type Account = Pick<User, 'id' | 'email' | 'is_admin'>;
const publicColumns = ['id', 'email', 'is_admin'] as const;
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function register(email: string, passwordHash: string) {
  const [user] = await db<User>('users').insert({ email, password_hash: passwordHash })
    .onConflict('email').ignore().returning(publicColumns);
  return user;
}

export const findUser = (email: string) => db<User>('users').where({ email }).first();

export async function openSession(userId: number) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await db('sessions').insert({ token_hash: hashToken(token), user_id: userId, expires_at: expiresAt });
  return { token, expiresAt };
}

export async function findSession(token: string): Promise<Account | undefined> {
  return db('sessions').join('users', 'users.id', 'sessions.user_id')
    .where('sessions.token_hash', hashToken(token)).where('sessions.expires_at', '>', db.fn.now())
    .first('users.id', 'users.email', 'users.is_admin');
}

export const closeSession = (token: string) => db('sessions').where({ token_hash: hashToken(token) }).del();
