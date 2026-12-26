# API

Everything is under `/api`, takes and returns JSON, and uses UUIDs and ISO 8601
dates. Every route needs `Authorization: Bearer <accessToken>`, except register,
login, refresh and logout.

## Auth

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

## Users

| Route                          | Notes                                                                 |
| ------------------------------ | --------------------------------------------------------------------- |
| `GET /users/search?q=`         | By name, or by a complete email address. Also `limit`, `offset`       |
| `GET /users/:userId`           | Public profile, without the email address                             |
| `PATCH /users/:userId`         | `name?, avatarUrl?`; only yourself                                    |
| `DELETE /users/:userId`        | Only yourself. `409` while you own a project that has other members   |

## Projects and members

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

## Tasks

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

## Comments, attachments, tags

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

## Roles

| Role   | Can                                                                     |
| ------ | ----------------------------------------------------------------------- |
| Owner  | Everything, including the project itself, roles and admins              |
| Admin  | Add and remove members and viewers; delete any task, tag, comment, file |
| Member | Create and edit tasks, tags, comments and files                         |
| Viewer | Read                                                                    |

"Who" above is the lowest role that is allowed. The whole table is in
`src/policies/projectPolicy.ts`. People outside a project get `404`, so they cannot
find out that it exists.

## Errors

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

## Live updates

Connect with Socket.io and `auth: { token: accessToken }`, then join a project:

```ts
socket.emit("project:join", projectId, (result) => console.log(result.ok));
```

Only members can join, and someone who is removed is taken out of the room. Events:
`project:updated|deleted`, `member:added|updated|removed`,
`task:created|updated|assigned|deleted`, `comment:added|updated|deleted`,
`attachment:added|deleted`, `tag:created|deleted`. They carry ids only; clients fetch
what changed.
