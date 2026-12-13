import db from '../../db/knex.js';

export type WatchStatus = 'planned' | 'watching' | 'completed';
type Item = { user_id: number; show_id: number; status: WatchStatus; updated_at: Date };
const itemColumns = ['show_id', 'status', 'updated_at'] as const;

export function list(userId: number, status?: WatchStatus) {
  const items = db<Item>('watchlist_items').join('shows', 'shows.id', 'watchlist_items.show_id')
    .where('watchlist_items.user_id', userId)
    .select('show_id', 'status', 'updated_at', 'shows.name', 'shows.genre')
    .orderBy('show_id');
  return status ? items.where('status', status) : items;
}

export async function save(userId: number, showId: number, status: WatchStatus) {
  const [item] = await db<Item>('watchlist_items').insert({ user_id: userId, show_id: showId, status })
    .onConflict(['user_id', 'show_id']).merge({ status, updated_at: db.fn.now() }).returning(itemColumns);
  return item;
}

export const remove = (userId: number, showId: number) => db<Item>('watchlist_items')
  .where({ user_id: userId, show_id: showId }).del();
