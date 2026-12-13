import db from "../../db/knex.js";

export const getAll = ({ genre, after, limit } = {}) => {
  const query = db("shows").select().orderBy("id");
  if (genre !== undefined) query.where({ genre });
  if (after !== undefined) query.where("id", ">", after);
  if (limit !== undefined) query.limit(limit);
  return query;
};

export const getById = (id) => db("shows").where({ id }).first();

export const create = async (show) => {
  const [row] = await db("shows").insert(show).returning("*");
  return row;
};

export const update = async (id, updates) => {
  const [row] = await db("shows").where({ id }).update(updates).returning("*");
  return row;
};

export const remove = async (id) => {
  const [row] = await db("shows").where({ id }).del().returning("*");
  return row;
};
