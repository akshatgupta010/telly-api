export const sampleShows = [
        { name: 'Suits', channel: 'USA Network', genre: 'Drama', rating: 3, explicit: false },
        { name: 'Game of Thrones', channel: 'HBO', genre: 'Fantasy', rating: 5, explicit: true },
        { name: 'South Park', channel: 'Comedy Central', genre: 'Comedy', rating: 4, explicit: true },
        { name: 'Mad Men', channel: 'AMC', genre: 'Drama', rating: 3, explicit: false },
];

export const ensureDemoCatalog = (knex) => knex('shows').insert(sampleShows).onConflict('name').ignore();

export async function seed(knex) {
  await knex.transaction(async (trx) => {
    await trx.raw('TRUNCATE TABLE watchlist_items, shows RESTART IDENTITY');
    await trx('shows').insert(sampleShows);
  });
}
