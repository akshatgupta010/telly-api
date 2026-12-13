# TV Shows API

A REST API for browsing and managing a TV show catalog with Express, Knex, and PostgreSQL. The next milestone adds private watchlists with viewing progress.

## Run locally

Use Node.js 24 and a running PostgreSQL instance. Create separate development and test databases and configure their connection URLs in `.env` using `.env.example`.

```powershell
Copy-Item .env.example .env
npm ci
npm run migrate
npm run dev
```

Run `npm run seed` to load four sample shows into a disposable development database. This command replaces the current catalog rows. Run `npm test` against a dedicated test database because the suite reloads the sample rows for each case.

## Catalog API

| Method and path | Behavior |
| --- | --- |
| `GET /health` | Checks that the HTTP server responds |
| `GET /api/v1/shows` | Lists shows in ascending ID order |
| `GET /api/v1/shows/:id` | Fetches a show by ID |
| `POST /api/v1/shows` | Creates a show |
| `PUT /api/v1/shows/:id` | Updates one or more show fields |
| `DELETE /api/v1/shows/:id` | Deletes a show and returns the deleted row |

```powershell
curl.exe -i "http://localhost:3000/api/v1/shows?genre=Drama&limit=1"
```

- `genre` matches the stored genre exactly, including case.
- `limit` accepts 1–100. Filtered or cursor-based requests default to a page size of 20.
- `after` is the ID of the last show on the previous page. It can be used even if that show has since been deleted.
- The response body is an array. When more rows exist, follow the response's `Link` header with `rel="next"`. A request without catalog query parameters returns the entire catalog for compatibility.
- Invalid IDs and catalog query values return `400`. Invalid show fields return `422`.

## Portfolio roadmap

The demo should let a visitor browse the catalog, sign in, save a show, and mark it as watching or completed. The test suite should show that another user cannot read or change that visitor's watchlist.

| Milestone | Implementation | Acceptance check |
| --- | --- | --- |
| 1. Catalog foundation | Align request validation with PostgreSQL. Add genre filtering and ID-based pagination while preserving the original list response. | Invalid inputs return client errors. Following the next-page link preserves the filter and never repeats an earlier ID in the test dataset. Implemented. |
| 2. TypeScript and continuous integration | Migrate the application to strict TypeScript, infer request types from Zod, and configure GitHub Actions to type-check and run integration tests with PostgreSQL. | A clean checkout can run the same build and tests locally and in CI. |
| 3. Accounts and private watchlists | Add authentication, an admin role for catalog writes, a watchlist migration, and ownership checks on each watchlist query. | Two-account integration tests prove isolation. A database constraint prevents duplicate entries. Catalog writes require admin access. |
| 4. Demo and performance evidence | Add Docker Compose, OpenAPI with an interactive explorer, and a hosted demo. Measure one catalog query with `EXPLAIN ANALYZE` on a documented dataset before and after any index change. | A reviewer can run the demo flow from the README. Any performance claim includes the query, dataset, and measured result. |
| 5. Optional background import | Accept a small CSV for catalog import, process it in a worker, and expose job status and row-level errors. | Retrying an import creates no duplicate records. One failed row can be reported without hiding the outcome of other rows. |

### Proposed watchlist contract

| Endpoint | Expected behavior |
| --- | --- |
| `GET /api/v1/me/watchlist` | List the signed-in user's saved shows, optionally filtered by status |
| `PUT /api/v1/me/watchlist/:showId` | Save a show or set its status to `planned`, `watching`, or `completed` |
| `DELETE /api/v1/me/watchlist/:showId` | Remove the show from the signed-in user's watchlist |

Add `users` and `watchlist_items` in a new migration. Use foreign keys on `user_id` and `show_id`, a unique constraint on their pair, and a database check for the three statuses. Derive `user_id` from the authenticated session and scope each query to it. Use PostgreSQL upsert semantics for `PUT` so concurrent requests can update the same entry without creating two rows.

Before sharing an internet-accessible demo with writable catalog routes, ship the authentication and admin checks in milestone 3.
