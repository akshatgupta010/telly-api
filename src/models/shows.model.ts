import db from "../../db/knex.js";
import type { Show, ShowInput } from "../validators/show.schema.ts";

export const getAll = ({ genre, after, limit }: { genre?: string; after?: number; limit?: number } = {}) => {
  const query = db<Show>("shows").select().orderBy("id");
  if (genre !== undefined) query.where({ genre });
  if (after !== undefined) query.where("id", ">", after);
  if (limit !== undefined) query.limit(limit);
  return query;
};

export const getById = (id: number) => db<Show>("shows").where({ id }).first();

export const create = async (show: ShowInput) => {
  const [row] = await db<Show>("shows").insert(show).returning("*");
  return row;
};

export const update = async (id: number, updates: Partial<ShowInput>) => {
  const [row] = await db<Show>("shows").where({ id }).update(updates).returning("*");
  return row;
};

export const remove = async (id: number) => {
  const [row] = await db<Show>("shows").where({ id }).del().returning("*");
  return row;
};
