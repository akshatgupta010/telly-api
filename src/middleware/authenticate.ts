import type { RequestHandler } from 'express';
import { findSession } from '../models/accounts.model.ts';

export const authenticate: RequestHandler = async (req, res, next) => {
  const token = /^Bearer ([\w-]{43})$/i.exec(req.get('authorization') ?? '')?.[1];
  const account = token && await findSession(token);
  if (!account) {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ error: 'Valid session required' });
  }
  res.set('Cache-Control', 'no-store');
  res.locals.account = account;
  res.locals.token = token;
  next();
};

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (!res.locals.account.is_admin) return res.status(403).json({ error: 'Admin access required' });
  next();
};
