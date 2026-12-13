import type { ErrorRequestHandler, RequestHandler } from 'express';

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Route not found' });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body' });
  if (err.code === '23505' && err.constraint === 'shows_name_unique') {
    return res.status(409).json({ error: 'A show with that name already exists' });
  }
  if (err.code === '23503' && err.constraint === 'watchlist_items_show_id_foreign') {
    return res.status(404).json({ error: 'Show not found' });
  }
  const clientError = Number.isInteger(err.status) && err.status >= 400 && err.status < 500;
  if (clientError) return res.status(err.status).json({ error: err.message });
  if (process.env.NODE_ENV !== 'test') console.error(err);
  res.status(500).json({ error: 'Internal server error' });
};
