import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { hashPassword, verifyPassword } from '../auth/password.ts';
import { authenticate } from '../middleware/authenticate.ts';
import { validate } from '../middleware/validate.ts';
import * as Accounts from '../models/accounts.model.ts';

const credentials = z.object({
  email: z.email().trim().toLowerCase().max(254),
  password: z.string().min(12).max(128),
}).strict();
type Credentials = z.infer<typeof credentials>;

const router = Router();
const limitAuth = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8',
  legacyHeaders: false, message: { error: 'Too many attempts' } });

router.post('/register', limitAuth, validate(credentials), async (req, res) => {
  const { email, password }: Credentials = req.body;
  const user = await Accounts.register(email, await hashPassword(password));
  if (!user) return res.status(409).json({ error: 'Email already registered' });
  return res.status(201).json(user);
});

router.post('/login', limitAuth, validate(credentials), async (req, res) => {
  const { email, password }: Credentials = req.body;
  const user = await Accounts.findUser(email);
  const valid = await verifyPassword(password, user?.password_hash);
  if (!user || !valid) return res.status(401).json({ error: 'Invalid email or password' });
  res.set('Cache-Control', 'no-store');
  return res.json(await Accounts.openSession(user.id));
});

router.post('/logout', authenticate, async (_req, res) => {
  await Accounts.closeSession(res.locals.token);
  res.sendStatus(204);
});

export default router;
