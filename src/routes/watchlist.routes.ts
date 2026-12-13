import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/authenticate.ts';
import { parseId, validate } from '../middleware/validate.ts';
import * as Watchlist from '../models/watchlist.model.ts';

const status = z.enum(['planned', 'watching', 'completed']);
const filters = z.object({ status: status.optional() }).strict();
const update = z.object({ status }).strict();
const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const result = filters.safeParse(req.query);
  if (!result.success) return res.status(400).json({ error: 'Invalid watchlist query' });
  res.json(await Watchlist.list(res.locals.account.id, result.data.status));
});

router.put('/:id', parseId, validate(update), async (req, res) => {
  res.json(await Watchlist.save(res.locals.account.id, res.locals.showId, req.body.status));
});

router.delete('/:id', parseId, async (_req, res) => {
  const removed = await Watchlist.remove(res.locals.account.id, res.locals.showId);
  if (!removed) return res.status(404).json({ error: 'Watchlist item not found' });
  res.sendStatus(204);
});

export default router;
