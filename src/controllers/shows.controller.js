import * as Shows from "../models/shows.model.js";
import { listShowsSchema } from "../validators/show.schema.js";

export const list = async (req, res) => {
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
  if (rows.length > limit) {
    const params = new URLSearchParams({ limit, after: page.at(-1).id });
    if (genre !== undefined) params.set("genre", genre);
    res.links({ next: `${req.baseUrl}?${params}` });
  }
  res.json(page);
};

export const get = async (req, res) => {
  const show = await Shows.getById(req.showId);
  if (!show) return res.status(404).json({ error: "Show not found" });
  res.json(show);
};

export const create = async (req, res) => {
  const show = await Shows.create(req.body);
  res.status(201).json(show);
};

export const update = async (req, res) => {
  const show = await Shows.update(req.showId, req.body);
  if (!show) return res.status(404).json({ error: "Show not found" });
  res.json(show);
};

export const remove = async (req, res) => {
  const show = await Shows.remove(req.showId);
  if (!show) return res.status(404).json({ error: "Show not found" });
  res.json(show);
};
