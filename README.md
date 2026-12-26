# Switchyard

A live project board, in the spirit of Linear and Trello. A project is a
switchyard: each status is a track, each task is a wagon, and when a teammate
moves a task you see it roll.

- **API**: Bun, TypeScript, Express 5, Prisma, PostgreSQL, Zod, Socket.io
- **Web app** (`web/`): React, Vite, Tailwind, shadcn/ui, React Bits, three.js

The same tasks can be seen as a board, as a list, or as a 3D yard.

## Run it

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

## Environment variables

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

## API

Everything is under `/api`, takes and returns JSON, and uses UUIDs and ISO 8601
dates. Every route needs `Authorization: Bearer <accessToken>`, except register,
login, refresh and logout.

### Auth

| Route                 | Body                      | Returns                                                 |
| --------------------- | ------------------------- | ------------------------------------------------------- |
| `POST /auth/register` | `name, email, password`   | `201 { user }`                                          |
| `POST /auth/login`    | `email, password`         | `{ accessToken }`, and sets the refresh cookie          |
| `POST /auth/refresh`  | refresh cookie            | A new access token, and a new cookie                    |
| `POST /auth/logout`   | refresh cookie            | `204`; the refresh token stops working                  |
| `GET /auth/me`        |                           | `{ user }`                                              |

The refresh token is a random value in an `HttpOnly`, `SameSite=Strict` cookie. Only
its hash is stored. Each one works once: using an old one again ends all sessions of
that user, because it means the token was copied.

### Users

| Route                          | Notes                                                                 |
| ------------------------------ | --------------------------------------------------------------------- |
| `GET /users/search?q=`         | By name, or by a complete email address. Also `limit`, `offset`       |
| `GET /users/:userId`           | Public profile, without the email address                             |
| `PATCH /users/:userId`         | `name?, avatarUrl?`; only yourself                                    |
| `DELETE /users/:userId`        | Only yourself. `409` while you own a project that has other members   |

### Projects and members

| Route                                         | Body                  | Who          |
| --------------------------------------------- | --------------------- | ------------ |
| `POST /projects`                              | `name, description?`  | Anyone       |
| `GET /projects`                               |                       | Own projects |
| `GET /projects/:projectId`                    |                       | Viewer       |
| `PATCH /projects/:projectId`                  | `name?, description?` | Owner        |
| `DELETE /projects/:projectId`                 |                       | Owner        |
| `POST /projects/:projectId/members`           | `userId, role`        | Admin        |
| `PATCH /projects/:projectId/members/:userId`  | `role`                | Owner        |
| `DELETE /projects/:projectId/members/:userId` |                       | Admin, or yourself to leave |

### Tasks

| Route                                              | Body                                                                    | Who    |
| -------------------------------------------------- | ----------------------------------------------------------------------- | ------ |
| `POST /projects/:projectId/tasks`                  | `title, description?, status?, priority?, dueDate?, assigneeId?`        | Member |
| `GET /projects/:projectId/tasks`                   | see below                                                               | Viewer |
| `GET /projects/:projectId/tasks/:taskId`           |                                                                         | Viewer |
| `PATCH /projects/:projectId/tasks/:taskId`         | any of the fields above                                                 | Member |
| `PATCH /projects/:projectId/tasks/:taskId/assign`  | `assigneeId` (or `null`)                                                | Member |
| `PATCH /projects/:projectId/tasks/:taskId/status`  | `status`                                                                | Member |
| `DELETE /projects/:projectId/tasks/:taskId`        |                                                                         | Admin  |

Statuses are `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`; priorities are `LOW`,
`MEDIUM`, `HIGH`, `URGENT`. Query parameters of the list:

| Parameter            | Example                                      |
| -------------------- | -------------------------------------------- |
| `status`, `priority` | `TODO,IN_PROGRESS`                           |
| `assigneeId`         | a user id, or `none`                         |
| `tagId`              | a tag id                                     |
| `dueFrom`, `dueTo`   | `2030-01-31T00:00:00Z`                       |
| `q`                  | text in the title                            |
| `sort`, `order`      | `createdAt`, `dueDate`, `priority`; `asc`, `desc` |
| `limit`, `cursor`    | up to 100; `nextCursor` of the previous page |

### Comments, attachments, tags

| Route                                                  | Body                  | Who                        |
| ------------------------------------------------------ | --------------------- | -------------------------- |
| `POST /tasks/:taskId/comments`                         | `content`             | Member                     |
| `GET /tasks/:taskId/comments`                          |                       | Viewer                     |
| `PATCH /tasks/:taskId/comments/:commentId`             | `content`             | Author                     |
| `DELETE /tasks/:taskId/comments/:commentId`            |                       | Author, Admin              |
| `POST /tasks/:taskId/attachments`                      | multipart, `file`     | Member                     |
| `GET /tasks/:taskId/attachments`                       |                       | Viewer                     |
| `GET /tasks/:taskId/attachments/:attachmentId/download` |                      | Viewer                     |
| `DELETE /tasks/:taskId/attachments/:attachmentId`      |                       | Uploader, Admin            |
| `POST /projects/:projectId/tags`                       | `name, color` (`#2F6FDE`) | Member                 |
| `GET /projects/:projectId/tags`                        |                       | Viewer                     |
| `DELETE /projects/:projectId/tags/:tagId`              |                       | Admin                      |
| `POST /tasks/:taskId/tags/:tagId`                      |                       | Member                     |
| `DELETE /tasks/:taskId/tags/:tagId`                    |                       | Member                     |

Files can be JPEG, PNG, GIF, WebP or PDF, up to 20 MB. The type is read from the
content of the file, not from what the client claims.

`GET /health` (without `/api`) answers `200` while the server runs.

### Roles

| Role   | Can                                                                     |
| ------ | ----------------------------------------------------------------------- |
| Owner  | Everything, including the project itself, roles and admins              |
| Admin  | Add and remove members and viewers; delete any task, tag, comment, file |
| Member | Create and edit tasks, tags, comments and files                         |
| Viewer | Read                                                                    |

"Who" above is the lowest role that is allowed. The whole table is in
`src/policies/projectPolicy.ts`. People outside a project get `404`, so they cannot
find out that it exists.

### Errors

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "…", "details": [] } }
```

| Status | When                                       |
| ------ | ------------------------------------------ |
| `400`  | The request cannot be read, or has no file |
| `401`  | Missing, invalid or expired token          |
| `403`  | Your role does not allow it                |
| `404`  | It does not exist, or not for you          |
| `409`  | Conflict, such as an email already in use  |
| `413`  | The file is too large                      |
| `415`  | The file type is not allowed               |
| `422`  | A field is invalid; see `details`          |
| `429`  | Too many requests                          |

### Live updates

Connect with Socket.io and `auth: { token: accessToken }`, then join a project:

```ts
socket.emit("project:join", projectId, (result) => console.log(result.ok));
```

Only members can join, and someone who is removed is taken out of the room. Events:
`project:updated|deleted`, `member:added|updated|removed`,
`task:created|updated|assigned|deleted`, `comment:added|updated|deleted`,
`attachment:added|deleted`, `tag:created|deleted`. They carry ids only; clients fetch
what changed.

Rooms live in the memory of one server process. To run more than one, add the
Socket.io Redis adapter and a shared store for the rate limits.

## Structure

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
web/src/
  features/      one folder per screen
  queries/       server state (TanStack Query)
  session/       sign-in and the live connection
  components/    shared pieces, shadcn/ui, React Bits
```

## Deployment

One image holds the API and the web app. It applies migrations when it starts.

- **CI** (`.github/workflows/ci.yml`): lint, types, tests with PostgreSQL, web build
  and image build, on pull requests and branches.
- **CD** (`.github/workflows/cd.yml`): on `main`, the same checks, then the image is
  published to `ghcr.io`, then Render is told to deploy.

To deploy to Render:

1. Create a **private** Supabase Storage bucket.
2. In Render choose **New > Blueprint** and this repository. It reads `render.yaml`
   and asks for `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_BUCKET`.
3. Copy the deploy hook from the settings of the service into the GitHub Actions
   secret `RENDER_DEPLOY_HOOK_URL`.

| GitHub setting                                 | Kind      | Needed for                              |
| ---------------------------------------------- | --------- | --------------------------------------- |
| `RENDER_DEPLOY_HOOK_URL`                       | Secret    | Deploying. Without it, the step is skipped |
| `VITE_DEMO_EMAIL`, `VITE_DEMO_PASSWORD`        | Variables | The demo button in the published image (optional) |

Publishing to `ghcr.io` uses the token that GitHub Actions provides.
