export async function up(knex) {
  await knex.schema.alterTable('shows', (table) => table.index(['genre', 'id']));
}

export async function down(knex) {
  await knex.schema.alterTable('shows', (table) => table.dropIndex(['genre', 'id']));
}
