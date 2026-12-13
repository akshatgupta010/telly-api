import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const deriveKey = promisify(scrypt);
const keyLength = 64;

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt, keyLength) as Buffer;
  return `${salt}:${key.toString('hex')}`;
}

export async function verifyPassword(password: string, hash?: string) {
  const [salt, key] = (hash ?? '').split(':');
  const expected = key ? Buffer.from(key, 'hex') : Buffer.alloc(keyLength);
  const actual = await deriveKey(password, salt || '0'.repeat(32), keyLength) as Buffer;
  return expected.length === actual.length && timingSafeEqual(actual, expected) && Boolean(hash);
}
