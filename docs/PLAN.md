# Plan

Goal: turn the half-finished task manager API into a complete, tested product
with a real frontend and an automated delivery pipeline. `todo.md` is the spec.

## 1. Foundations

- One package manager (Bun), scripts, Biome for lint and format.
- `src/config/env.ts`: every environment variable parsed once with Zod.
- Fix the error pipeline: `AppError`, a single `{ error: { code, message, details? } }`
  shape, `asyncHandler`, one `validate()` helper.
- Test harness against a separate `*_test` database.

## 2. Data model

- Restore `VIEWER`, add `Tag.color`, hash refresh tokens at rest.
- Real delete rules: deleting a project or task removes its children; deleting a
  user keeps the team's tasks, comments and files, without an author.
- Indexes for the queries the API actually runs.

## 3. Modules (route -> controller -> service -> repository)

- **Auth**: short access token, rotating refresh token in an httpOnly cookie, reuse detection.
- **Users**: correct paths, no password hash or email leaks.
- **Projects**: one permission table for all roles; admins can manage members.
- **Tasks**: members can edit; filters, sorting, keyset pagination, assign, status.
- **Comments, attachments, tags**: complete CRUD; files only reachable by members;
  storage behind an interface (local disk or Supabase).
- **Realtime**: Socket.io project rooms, authorised on join.
- Rate limits, security headers.

## 4. Frontend (`web/`)

"Switchyard": a project is a marshalling yard, statuses are tracks, tasks are
wagons. React, shadcn/ui, React Bits, three.js. Board, list and a 3D yard view of
the same live data. The 3D code is lazy-loaded and never required to do a job.

## 5. Delivery

- Multi-stage Dockerfile (API serves the built frontend), Compose, README.
- GitHub Actions: CI (lint, types, tests with Postgres, web build, image build) and
  CD (publish to GHCR, optional Render deploy hook).

## Decisions

| Question                                      | Choice                           | Why                                                       |
| --------------------------------------------- | -------------------------------- | --------------------------------------------------------- |
| Refresh token transport                       | httpOnly, SameSite=Strict cookie | A script on the page cannot read it                       |
| Non-member asks for a project                 | 404, not 403                     | Does not reveal that the project exists                   |
| Schema validation failure                     | 422; malformed JSON is 400       | Matches the existing `ValidationError`                    |
| Who may add or remove an Admin                | Owner only                       | Otherwise an Admin could bypass "change role: Owner only" |
| Deleting an account that owns shared projects | 409 until resolved               | Never silently delete other people's work                 |
| Pagination                                    | Own keyset cursor                | Survives deleted rows, handles null due dates             |
