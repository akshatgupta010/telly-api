import express, { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate, requireAdmin } from '../middleware/authenticate.ts';
import { parseId } from '../middleware/validate.ts';
import * as Imports from '../models/imports.model.ts';

const router = Router();
const limitImports = rateLimit({ windowMs: 60 * 1000, limit: 10, standardHeaders: 'draft-8',
  legacyHeaders: false, message: { error: 'Too many imports' } });
router.use(authenticate, requireAdmin);

router.post('/', limitImports, express.text({ type: 'text/csv', limit: '128kb' }), async (req, res) => {
  if (!req.is('text/csv')) return res.status(415).json({ error: 'Use text/csv' });
  if (typeof req.body !== 'string' || !req.body.trim() || req.body.includes('\0')) {
    return res.status(422).json({ error: 'A valid CSV body is required' });
  }
  const job = await Imports.enqueue(res.locals.account.id, req.body);
  if (!job) throw new Error('Import job was not created');
  res.location(`${req.baseUrl}/${job.id}`).status(202).json(job);
});

router.get('/:id', parseId, async (_req, res) => {
  const job = await Imports.findJob(res.locals.account.id, res.locals.showId);
  if (!job) return res.status(404).json({ error: 'Import job not found' });
  res.json(job);
});

export default router;
