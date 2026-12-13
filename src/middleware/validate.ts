import { showIdSchema } from '../validators/show.schema.ts';
import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

export const validate = (schema: ZodType): RequestHandler => (req, res, next) => {
    const result = schema.safeParse(req.body);
    if(!result.success) {
        return res.status(422).json({
            error: 'Validation failed',
            details: result.error.issues.map((i) => ({
                path: i.path.join('.'),
                message: i.message,
            })),
        });
    }
    req.body = result.data;
    next();
};

export const parseId: RequestHandler = (req, res, next) => {
    const result = showIdSchema.safeParse(req.params.id);
    if (!result.success) {
        return res.status(400).json({ error: 'Invalid id' });
    }
    res.locals.showId = result.data;
    next();
};
