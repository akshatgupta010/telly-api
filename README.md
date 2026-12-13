# TV Watchlist API

Browse a TV catalog, save shows to a private watchlist, and track viewing progress. Administrators can manage the catalog or upload a CSV for background processing. The API uses TypeScript, Express, PostgreSQL, Knex, and Zod.

## Run locally

Use Node.js 24 and PostgreSQL. Create separate development and test databases, then set their connection URLs in `.env` using `.env.example`.

```powershell
Copy-Item .env.example .env
npm ci --ignore-scripts
npm run migrate
npm run demo:catalog
npm run dev
```

Open [Swagger UI](http://localhost:3000/docs) for interactive requests. `demo:catalog` inserts missing sample shows by name. `npm run seed` replaces all catalog and watchlist rows and is intended for disposable databases. `npm test` uses `TEST_DATABASE_URL` and resets the catalog between cases.

For a production-style local run, use `npm run build` followed by `npm run start:prod`. Start the worker in another terminal with `npm run worker`, or set `RUN_IMPORT_WORKER=true` to run it in the same process. During development the separate worker command is `npm run worker:dev`.

### Docker Compose

```sh
docker compose up --build -d --wait
docker compose exec api npm run demo:catalog
```

Compose starts PostgreSQL, the API, and a dedicated import worker. Its database volume persists across restarts. The API is bound to `127.0.0.1:3000` on the host. The example database password is for local Compose use.

## Demo walkthrough

1. Open `/docs` and try `GET /api/v1/shows?genre=Drama&limit=1`. The response is an array. Use the `Link` header to get the next page when present. Genre matches exactly, `limit` accepts 1–100, and `after` is the last show ID from the previous page. A request without those parameters returns the full catalog for compatibility.
2. Register at `POST /api/v1/auth/register` and log in at `POST /api/v1/auth/login`. Paste the returned token into Swagger UI's **Authorize** dialog. Sessions expire after 24 hours and can be revoked by logging out.
3. Use `PUT /api/v1/me/watchlist/{showId}` with `{"status":"planned"}`. Change it to `watching` or `completed`, list your entries, then delete one. Sign in as a second account to verify that it has a separate list.
4. With an admin token, submit CSV data to `POST /api/v1/admin/imports` and follow the returned `Location` for job status. The worker accepts up to 500 data rows and the API accepts up to 128 KiB per upload.

```csv
name,channel,genre,rating,explicit
The Good Place,NBC,Comedy,5,false
"Better, Together",NBC,Comedy,4,false
```

To create an admin, provide `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the environment and run `npm run admin:create`. Choose a password of at least 12 characters and an email that has not registered. In Compose, run `docker compose exec -e ADMIN_EMAIL -e ADMIN_PASSWORD api node dist/src/create-admin.js` with those two variables set on the host. Catalog-changing routes and import routes require an admin session.

## Backend decisions

- **Private watchlists.** Each query takes the user ID from the authenticated session. The composite primary key `(user_id, show_id)` and PostgreSQL upsert keep concurrent saves to one item per user and show. Deleting a catalog show removes its watchlist entries through the foreign key.
- **Durable imports.** A worker locks one queued job with `FOR UPDATE SKIP LOCKED`. Valid rows and the final outcome commit in one transaction. Existing show names are skipped and reported, and database failures can retry up to three times. Unreadable files fail as a job, while readable files report invalid records by record number. Only the submitting admin can read a job.
- **Catalog index.** `npm run benchmark:catalog` creates a temporary 100,000-row synthetic catalog and runs `EXPLAIN (ANALYZE, BUFFERS)` before and after adding `(genre, id)`. One local run for `genre = 'Genre 42'`, `id > 20000`, and `LIMIT 21` measured 2.431 ms and 203 local blocks with the primary key, and 0.027 ms and 24 blocks with the composite index. These are warm-cache database measurements from a synthetic dataset. The same composite index is included in the catalog migration.
- **Health and verification.** `/health` checks process liveness, while `/ready` checks PostgreSQL connectivity. GitHub Actions runs the type check, build, and PostgreSQL integration suite. The suite covers account isolation, expiration and logout, admin access, pagination, and duplicate-safe imports.

## Deploy a demo

The Render Blueprint builds the Docker image, provisions PostgreSQL, runs migrations and loads the sample catalog before startup, and enables the import worker in the web process. Connect a repository containing these files to a Render workspace and deploy the [Blueprint](render.yaml). Use `/docs` for the demo and `/ready` to check database connectivity. Keep credentials in the host's environment and use the host's HTTPS endpoint. The Blueprint selects a free database, which expires after 30 days. [Render Blueprint reference](https://render.com/docs/blueprint-spec) · [Free service limits](https://render.com/docs/free)
