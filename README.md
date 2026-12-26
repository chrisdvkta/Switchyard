# Switchyard

A live project board for small teams, in the spirit of Linear and Trello. A project
is a switchyard: each status is a track, each task is a wagon, and when a teammate
moves a task you see it roll.

![Landing page: the headline "Get every task on the right track" above a 3D switchyard with coloured wagons](docs/images/landing.png)

## What it does

- **Projects** with members and four roles: owner, admin, member and viewer.
- **Tasks** with a status, priority, due date, assignee, tags and a Markdown
  description. Filter, search and sort them.
- **Three views of the same tasks**: a drag-and-drop board, a list, and a 3D yard.
- **Comments and files** (images and PDFs) on every task.
- **Live updates**: changes by others appear without a reload.
- **Accounts** with a profile, and sessions that can be revoked.

**Board.** Drag a task to another track, with the mouse, by touch or with the keyboard.

![Board view with four columns of task cards: to do, in progress, in review and done](docs/images/board.png)

**Yard.** The same tasks in 3D. The colour of a wagon is its priority.

![Yard view: four railway tracks with a wagon for each task, one showing its title](docs/images/yard.png)

**Task.** Details, tags, description, files and comments in one panel.

![Task panel with status, priority, assignee, due date, tags, description and comments](docs/images/task.png)

| List | Dark theme |
| ---- | ---------- |
| ![List view with one row for each task](docs/images/list.png) | ![Board view in the dark theme](docs/images/board-dark.png) |

## Architecture

```
 Browser: React app (web/)
    |  HTTP /api          ^  Socket.io events
    v                     |
 Bun + Express API -------+
    |                \
    v                 v
 PostgreSQL        File storage (local disk or Supabase)
```

**API** (Bun, TypeScript, Express 5, Prisma, Zod, Socket.io). Each request passes
through the same layers, and each layer only knows the next one:

```
route -> controller -> service -> repository -> PostgreSQL
```

Zod checks every input before the controller runs. Services hold the business rules
and ask one permission table (`src/policies/projectPolicy.ts`) what a role may do.
Errors from any layer reach one handler, which answers
`{ "error": { "code", "message", "details" } }`.

**Sign-in** uses a 15-minute access token, kept in memory by the web app, and a
refresh token in an `HttpOnly` cookie. The refresh token is stored as a hash, works
once and is replaced on each use.

**Live updates**: each project has a Socket.io room that only its members can join.
After a change the API sends an event with ids, and clients fetch what changed.

**Web app** (React, Vite, Tailwind, shadcn/ui, React Bits, three.js). TanStack Query
holds the server state. The 3D code is loaded only when it is shown.

In production one Docker image serves both the API and the built web app.

```
src/
  routes/        paths and middleware
  controllers/   HTTP in and out
  services/      business rules
  repositories/  all database access
  policies/      what each role may do
  schemas/       Zod schemas for every input
  realtime/      Socket.io rooms and events
  lib/storage/   local disk or Supabase, behind one interface
prisma/        schema, migrations, demo data
tests/         API tests
docs/          endpoint reference, deployment
web/src/
  features/      one folder per screen
  queries/       server state (TanStack Query)
  session/       sign-in and the live connection
  components/    shared pieces, shadcn/ui, React Bits
```

## How to run it

### With Docker

```bash
docker compose up -d --build
docker compose exec app bun prisma/seed.ts   # optional demo data
```

Open <http://localhost:3000>. "Try the demo" works once the demo data exists.

### For development

Needs [Bun](https://bun.sh) 1.2.16 or later, Node 22 (for the Prisma CLI) and Docker.

```bash
cp .env.example .env
bun install
docker compose up -d postgres     # PostgreSQL on localhost:5436
bun run db:migrate
bun run db:seed                   # optional: demo@example.com / switchyard-demo
bun run dev                       # API on http://localhost:3000

cd web
bun install
bun run dev                       # web app on http://localhost:5173
```

The web dev server passes `/api` and `/socket.io` on to the API. Set `API_URL`
if the API is not on port 3000.

### Scripts

| Command                       | Does                                             |
| ----------------------------- | ------------------------------------------------ |
| `bun run dev` / `start`       | Runs the API, with / without reload              |
| `bun run test`                | API tests against the `tasks_test` database      |
| `bun run lint` / `format`     | Checks / fixes lint and formatting (Biome)       |
| `bun run typecheck`           | `tsc --noEmit`                                   |
| `bun run db:migrate`          | Applies migrations                               |
| `bun run db:migrate:dev`      | Creates a migration from schema changes          |
| `bun run db:seed`             | Adds demo data; does nothing if it already exists |
| `bun run build` (in `web/`)   | Type checks and builds the web app               |

The tests empty their database, so its name has to end in `_test`. Another one can
be chosen with `TEST_DATABASE_URL`. It is created if it does not exist.

### Environment variables

Read and validated once, in `src/config/env.ts`. The API does not start with a
missing or invalid value.

| Variable                         | Default       | Meaning                                                       |
| -------------------------------- | ------------- | ------------------------------------------------------------- |
| `DATABASE_URL`                   | required      | PostgreSQL connection string                                  |
| `JWT_SECRET_ACCESS_TOKEN`        | required      | Signs access tokens; 32 characters or more in production      |
| `PORT`                           | `3000`        |                                                               |
| `NODE_ENV`                       | `development` | `production` marks the cookie as `Secure`                     |
| `ACCESS_TOKEN_TTL_SECONDS`       | `900`         |                                                               |
| `REFRESH_TOKEN_TTL_DAYS`         | `30`          |                                                               |
| `BCRYPT_ROUNDS`                  | `12`          |                                                               |
| `STORAGE_DRIVER`                 | `local`       | `local` or `supabase`                                         |
| `LOCAL_STORAGE_DIR`              | `uploads`     | For `local`                                                   |
| `SUPABASE_URL`                   |               | For `supabase`                                                |
| `SUPABASE_SERVICE_ROLE_KEY`      |               | For `supabase`. Bypasses all access rules: server only        |
| `SUPABASE_BUCKET`                |               | For `supabase`. Make it a **private** bucket                  |
| `TRUST_PROXY`                    | `0`           | Number of reverse proxies in front (Render, Railway: `1`)     |
| `RATE_LIMIT_GLOBAL_PER_MINUTE`   | `600`         | Requests per address                                          |
| `RATE_LIMIT_AUTH_PER_15_MINUTES` | `20`          | Register and login attempts per address                       |

`VITE_DEMO_EMAIL` and `VITE_DEMO_PASSWORD` are read when the web app is built and
show the "Try the demo" button. They end up in public JavaScript: only ever use a
throwaway account.
