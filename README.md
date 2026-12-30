# Shopmandu

E-commerce platform built on the PERN stack. The backend is in active development.

## Tech stack

- Node.js 26, Express 5, TypeScript (run directly by Node, ES modules)
- PostgreSQL with Drizzle ORM
- zod (validation), pino (logging), helmet and cors
- Argon2 password hashing, server-side sessions in httpOnly cookies
- Jest and Supertest

## Getting started

Run all commands from the `backend/` folder.

### 1. Requirements

- Node.js 26
- PostgreSQL

### 2. Install

```bash
npm install
```

### 3. Create the databases

In pgAdmin or `psql`, as a superuser:

```sql
CREATE ROLE shopmandu_app WITH LOGIN PASSWORD 'choose-a-password';
CREATE DATABASE shopmandu OWNER shopmandu_app;
CREATE DATABASE shopmandu_test OWNER shopmandu_app;
```

### 4. Environment variables

- Copy `.env.example` to `.env` and fill in the values.
- Create `.env.test` with the same variables, pointing `DATABASE_URL` to `shopmandu_test`, and set `NODE_ENV=test` and `LOG_LEVEL=silent`.

Never commit either file.

### 5. Migrate and run

```bash
npm run db:migrate
npm run dev
```

The API runs at `http://localhost:5000/api/v1` (with the default port).

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the server and restart on changes |
| `npm test` | Run all tests against the test database |
| `npm run typecheck` | Check TypeScript types |
| `npm run db:generate` | Create a migration from schema changes |
| `npm run db:migrate` | Apply migrations |
| `npm run db:studio` | Browse the database |
| `npm run user:make-admin -- <email>` | Make a registered user an admin |

## API

All paths start with `/api/v1`.

| Method | Path | Access |
|---|---|---|
| GET | `/health` | Public |
| GET | `/health/ready` | Public |
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| POST | `/auth/logout` | Public |
| GET | `/auth/me` | Logged in |
| GET | `/products` | Public |
| POST | `/admin/products` | Admin |
| PATCH | `/admin/products/:id` | Admin |

Prices are integers in the smallest currency unit (for NPR, paisa).

## Project structure

```
src/
  config/       environment validation
  db/           schema, relations, migrations
  errors/       application errors
  middleware/   error handling, rate limiting
  modules/      one folder per feature (auth, health, products)
  scripts/      command-line tasks
  test/         test setup
```

Each feature module follows: routes, then controller, then service.

## Database rule

Change the schema only through `db:generate` followed by `db:migrate`. Commit the migration files and never edit ones that have been applied.
