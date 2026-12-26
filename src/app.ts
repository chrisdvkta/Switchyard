import { existsSync } from "node:fs";
import { join } from "node:path";
import cookieParser from "cookie-parser";
import express, { type Express } from "express";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";
import { createRateLimiters, type RateLimits } from "./middlewares/rateLimit";
import { securityHeaders } from "./middlewares/securityHeaders";
import { createAuthRouter } from "./routes/auth";
import projectRouter from "./routes/project";
import taskRouter from "./routes/task";
import userRouter from "./routes/user";

const webDirectory = join(import.meta.dir, "../web/dist");

const defaultRateLimits: RateLimits = {
  globalPerMinute: env.RATE_LIMIT_GLOBAL_PER_MINUTE,
  authPer15Minutes: env.RATE_LIMIT_AUTH_PER_15_MINUTES,
};

export function createApp(rateLimits = defaultRateLimits): Express {
  const app = express();
  const limiters = createRateLimiters(rateLimits);

  app.set("trust proxy", env.TRUST_PROXY);
  app.use(securityHeaders);

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/api", limiters.global, express.json(), cookieParser());
  app.use("/api/auth", createAuthRouter(limiters.credentials));
  app.use("/api/users", userRouter);
  app.use("/api/projects", projectRouter);
  app.use("/api/tasks", taskRouter);

  if (existsSync(webDirectory)) {
    serveWebApp(app);
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

/** Serves the built frontend. Page addresses all return index.html. */
function serveWebApp(app: Express) {
  app.use(
    "/assets",
    express.static(join(webDirectory, "assets"), {
      immutable: true,
      maxAge: "1y",
      fallthrough: false,
    }),
  );
  app.use(express.static(webDirectory));
  app.get(/^\/(?!api\/|socket\.io\/)/, (_req, res) => {
    res.sendFile(join(webDirectory, "index.html"));
  });
}
