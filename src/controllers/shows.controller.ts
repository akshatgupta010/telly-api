import * as Shows from "../models/shows.model.ts";
import { listShowsSchema } from "../validators/show.schema.ts";
import type { ShowInput } from "../validators/show.schema.ts";
import type { RequestHandler } from "express";

export const list: RequestHandler = async (req, res) => {
  const result = listShowsSchema.safeParse(req.query);
  if (!result.success) {
    return res.status(400).json({ error: "Invalid show list query" });
  }

  const { genre, after, limit = 20 } = result.data;
  if (Object.keys(result.data).length === 0) {
    return res.json(await Shows.getAll());
  }

  const rows = await Shows.getAll({ genre, after, limit: limit + 1 });
  const page = rows.slice(0, limit);
  const last = page.at(-1);
  if (last && rows.length > limit) {
    const params = new URLSearchParams({ limit: String(limit), after: String(last.id) });
    if (genre !== undefined) params.set("genre", genre);
    res.links({ next: `${req.baseUrl}?${params}` });
  }
  res.json(page);
};

export const get: RequestHandler = async (_req, res) => {
  const show = await Shows.getById(res.locals.showId);
  if (!show) return res.status(404).json({ error: "Show not found" });
  res.json(show);
};

export const create: RequestHandler<{}, unknown, ShowInput> = async (req, res) => {
  const show = await Shows.create(req.body);
  res.status(201).json(show);
};

export const update: RequestHandler<{ id: string }, unknown, Partial<ShowInput>> = async (req, res) => {
  const show = await Shows.update(res.locals.showId, req.body);
  if (!show) return res.status(404).json({ error: "Show not found" });
  res.json(show);
};

export const remove: RequestHandler = async (_req, res) => {
  const show = await Shows.remove(res.locals.showId);
  if (!show) return res.status(404).json({ error: "Show not found" });
  res.json(show);
};
