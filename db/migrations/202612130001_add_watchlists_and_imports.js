export async function up(knex) {
  await knex.schema.createTable('users', (table) => {
    table.increments('id');
    table.string('email', 254).notNullable().unique();
    table.string('password_hash').notNullable();
    table.boolean('is_admin').notNullable().defaultTo(false);
  });
  await knex.schema.createTable('sessions', (table) => {
    table.string('token_hash', 64).primary();
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE').index();
    table.timestamp('expires_at', { useTz: true }).notNullable().index();
  });
  await knex.schema.createTable('watchlist_items', (table) => {
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.integer('show_id').notNullable().references('shows.id').onDelete('CASCADE').index();
    table.string('status', 16).notNullable().checkIn(['planned', 'watching', 'completed']);
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.primary(['user_id', 'show_id']);
  });
  await knex.schema.createTable('import_jobs', (table) => {
    table.increments('id');
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.text('csv');
    table.string('status', 16).notNullable().defaultTo('queued').checkIn(['queued', 'completed', 'failed']);
    table.integer('attempts').notNullable().defaultTo(0);
    table.integer('inserted').notNullable().defaultTo(0);
    table.jsonb('errors').notNullable().defaultTo('[]');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.index(['status', 'id']);
  });
}

export async function down(knex) {
  await knex.schema.dropTable('import_jobs');
  await knex.schema.dropTable('watchlist_items');
  await knex.schema.dropTable('sessions');
  await knex.schema.dropTable('users');
}
