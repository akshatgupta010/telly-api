# TV Watchlist API

A REST API for browsing a TV show catalog and tracking shows in a private watchlist. Users can mark shows as `planned`, `watching`, or `completed`. Administrators can manage catalog entries and import shows from CSV files.

## Features

- Browse the catalog with exact genre filtering and cursor pagination.
- Register, sign in, and sign out with 24-hour bearer sessions.
- Save and update shows in a watchlist scoped to your account.
- Create, update, and delete shows with an admin account.
- Queue CSV imports and check the outcome, including duplicate names and invalid rows.

## Tech stack

| Area | Tools |
| --- | --- |
| API | Node.js 24, TypeScript, Express 5 |
| Database | PostgreSQL, Knex migrations and queries |
| Validation and API docs | Zod, OpenAPI, Swagger UI |
| Testing and tooling | Vitest, Supertest, GitHub Actions, Docker Compose |

## Clone and run

Install Git and either Node.js 24 with a running PostgreSQL instance, or Docker with Compose.

```sh
git clone --branch codex/tv-watchlist-api https://github.com/akshatgupta010/telly-api.git
cd telly-api
```

### Run with Node.js

Copy `.env.example` to `.env` with `cp .env.example .env` on macOS or Linux, or `Copy-Item .env.example .env` in PowerShell. Create a PostgreSQL database and set `DATABASE_URL` in `.env` to its connection string. The example uses `tv_shows` on port `5432`.

```sh
npm ci --ignore-scripts
npm run migrate
npm run demo:catalog
npm run dev
```

`npm run demo:catalog` is optional. It inserts sample shows and skips names already in the catalog. For CSV imports, run `npm run worker:dev` in a second terminal or set `RUN_IMPORT_WORKER=true` in `.env` before starting the API.

### Run with Docker Compose

```sh
docker compose up --build -d --wait
docker compose exec api npm run demo:catalog
```

Compose starts PostgreSQL, applies migrations, and runs the API and import worker. The sample catalog command is optional.

For either setup, open [Swagger UI](http://localhost:3000/docs) to try requests, or check [database readiness](http://localhost:3000/ready).

## API routes

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Check whether the HTTP process is running |
| `GET` | `/ready` | Public | Check PostgreSQL connectivity |
| `GET` | `/docs` | Public | Open Swagger UI |
| `GET` | `/docs/openapi.json` | Public | Read the OpenAPI specification |
| `POST` | `/api/v1/auth/register` | Public | Create a viewer account |
| `POST` | `/api/v1/auth/login` | Public | Create a bearer session |
| `POST` | `/api/v1/auth/logout` | Signed in | Revoke the current session |
| `GET` | `/api/v1/shows` | Public | List shows with optional filtering and pagination |
| `GET` | `/api/v1/shows/{id}` | Public | Get a show by ID |
| `POST` | `/api/v1/shows` | Admin | Create a show |
| `PUT` | `/api/v1/shows/{id}` | Admin | Update selected fields on a show |
| `DELETE` | `/api/v1/shows/{id}` | Admin | Delete a show |
| `GET` | `/api/v1/me/watchlist` | Signed in | List your watchlist, optionally filtered by `status` |
| `PUT` | `/api/v1/me/watchlist/{showId}` | Signed in | Save a show or update its viewing status |
| `DELETE` | `/api/v1/me/watchlist/{showId}` | Signed in | Remove a show from your watchlist |
| `POST` | `/api/v1/admin/imports` | Admin | Queue a `text/csv` upload |
| `GET` | `/api/v1/admin/imports/{id}` | Admin | Check the status and outcome of your import |

- **Catalog.** Try `/api/v1/shows?genre=Drama&limit=10`. `genre` is case-sensitive and `limit` accepts 1–100. Follow the `Link` header using the `after` cursor when another page exists. Calling the list route without catalog parameters returns all shows.
- **Authentication.** Send the token returned by login in `Authorization: Bearer <token>`, or enter it in Swagger UI under **Authorize**. To create a local admin, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the environment and run `npm run admin:create`. With Compose, pass those host variables using `docker compose exec -e ADMIN_EMAIL -e ADMIN_PASSWORD api node dist/src/create-admin.js`. Use a new email and a password of at least 12 characters.
- **Watchlist.** Send `{"status":"planned"}`, `{"status":"watching"}`, or `{"status":"completed"}` when saving a show.
- **CSV imports.** Use the header `name,channel,genre,rating,explicit`. Follow the response's `Location` header to check the result. Uploads can contain up to 500 data rows and 128 KiB.

## Architecture

Requests enter Express routes in `src/routes/`. Middleware handles authentication and validation. Route handlers and catalog controllers call the models in `src/models/`, which access PostgreSQL through Knex. The import worker in `src/imports/` reads queued jobs from PostgreSQL and stores the results. Database migrations and sample data live in `db/`.

## Tests

Create a separate PostgreSQL database and set `TEST_DATABASE_URL` in `.env` before running the integration suite. The tests reset the catalog and watchlist data in the test database.

```sh
npm run typecheck
npm run build
npm test
```
