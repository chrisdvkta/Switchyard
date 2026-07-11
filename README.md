# tasks

To install dependencies:

```bash
bun install
```

For local Postgres, copy `.env.example` to `.env` and use the database URL below:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5435/tasks?schema=public"
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.2.16. [Bun](https://bun.sh) is a fast all-in-one JavaScript runtime.
