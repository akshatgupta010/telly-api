# Telly API

A RESTful API for managing a catalog of TV shows. Built with Node.js, Express, PostgreSQL, and Knex, with request validation powered by Zod.

## Features

- List and retrieve TV shows
- Create, update, and delete shows
- Zod-based request validation
- PostgreSQL migrations and seed data
- Centralized error handling
- Vitest and Supertest test coverage

## Tech Stack

- [Node.js](https://nodejs.org/) with ES modules
- [Express 5](https://expressjs.com/)
- [PostgreSQL](https://www.postgresql.org/)
- [Knex.js](https://knexjs.org/) for migrations and queries
- [Zod](https://zod.dev/) for validation
- [Vitest](https://vitest.dev/) and [Supertest](https://github.com/ladjs/supertest) for tests

## Prerequisites

- Node.js 18 or newer
- npm
- PostgreSQL

## Installation

```bash
git clone https://github.com/akshatgupta010/telly-api.git
cd telly-api
npm install
```

## Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Update `.env` with your PostgreSQL credentials:

```dotenv
PORT=3000
DATABASE_URL=postgres://postgres:your_password@localhost:5432/tv_shows
TEST_DATABASE_URL=postgres://postgres:your_password@localhost:5432/tv_shows_test
```

`DATABASE_URL` is used in development and production. `TEST_DATABASE_URL` is used when `NODE_ENV=test`.

## Database Setup

Create the development and test databases:

```sql
CREATE DATABASE tv_shows;
CREATE DATABASE tv_shows_test;
```

Run migrations:

```bash
npm run migrate
```

Seed the development database:

```bash
npm run seed
```

## Running the API

Development mode with Node.js watch:

```bash
npm run dev
```

Start normally:

```bash
npm start
```

The API will be available at `http://localhost:3000` by default.

## API Endpoints

Base URL: `http://localhost:3000/api/v1`

### Health Check

```http
GET /health
```

Example response:

```json
{
  "status": "ok"
}
```

### TV Shows

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/v1/shows` | Get all shows |
| `GET` | `/api/v1/shows/:id` | Get a show by ID |
| `POST` | `/api/v1/shows` | Create a show |
| `PUT` | `/api/v1/shows/:id` | Update a show |
| `DELETE` | `/api/v1/shows/:id` | Delete a show |

### Show Object

```json
{
  "id": 1,
  "name": "Suits",
  "channel": "USA Network",
  "genre": "Drama",
  "rating": 3,
  "explicit": false
}
```

### Create a Show

```http
POST /api/v1/shows
Content-Type: application/json
```

```json
{
  "name": "Family Guy",
  "channel": "Fox",
  "genre": "Comedy",
  "rating": 4,
  "explicit": true
}
```

Returns `201 Created`.

### Update a Show

```http
PUT /api/v1/shows/1
Content-Type: application/json
```

```json
{
  "rating": 4,
  "explicit": true
}
```

The `id` field cannot be included in update payloads.

## Validation and Error Responses

The API uses Zod schemas to validate request bodies.

Examples:

- `400` — invalid or non-numeric show ID
- `404` — show not found
- `409` — duplicate show name
- `422` — invalid or incomplete request body

Example validation error:

```json
{
  "error": "Validation failed",
  "details": []
}
```

## Testing

Make sure `TEST_DATABASE_URL` points to a dedicated test database, then run:

```bash
npm run test
```

Watch mode:

```bash
npm run test:watch
```

The test setup applies migrations and runs the seed before each test, keeping test data consistent.

## Project Structure

```text
.
├── db/
│   ├── migrations/       # PostgreSQL table migrations
│   ├── seeds/            # Seed data
│   └── knex.js           # Knex database instance
├── src/
│   ├── controllers/      # HTTP request handlers
│   ├── middleware/       # Validation and error middleware
│   ├── models/           # Database operations
│   ├── routes/           # Express routes
│   ├── validators/       # Zod schemas
│   ├── app.js            # Express application
│   └── server.js         # Server entry point
├── tests/                # Vitest and Supertest tests
├── .env.example
├── knexfile.js
└── package.json
```

## License

This project is licensed under the [MIT License](LICENSE).
