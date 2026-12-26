# syntax=docker/dockerfile:1
FROM oven/bun:1.2.16-alpine AS base
WORKDIR /app

# The Prisma CLI runs on Node and its migration engine links to OpenSSL.
FROM base AS prisma-cli
RUN apk add --no-cache openssl
COPY --from=node:22-alpine /usr/local/bin/node /usr/local/bin/node

FROM base AS web
COPY web/package.json web/bun.lock ./
RUN bun install --frozen-lockfile
COPY web/ ./
# Set both, with public demo values, to show a "Try the demo" button that signs in to a seeded account.
ARG VITE_DEMO_EMAIL=""
ARG VITE_DEMO_PASSWORD=""
RUN bun run build

FROM prisma-cli AS api
# The postinstall script generates the Prisma client, so it needs the schema.
COPY package.json bun.lock prisma.config.ts ./
COPY prisma ./prisma
RUN bun install --frozen-lockfile --production

FROM prisma-cli
ENV NODE_ENV=production
COPY --from=api /app/node_modules ./node_modules
COPY --from=api /app/prisma ./prisma
COPY package.json tsconfig.json prisma.config.ts index.ts ./
COPY src ./src
COPY --from=web /app/dist ./web/dist
RUN mkdir uploads && chown bun:bun uploads

USER bun
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s \
  CMD wget -qO /dev/null "http://127.0.0.1:${PORT:-3000}/health" || exit 1
# `exec` hands SIGTERM to the server, which then shuts down cleanly.
CMD ["sh", "-c", "bun run db:migrate && exec bun index.ts"]
