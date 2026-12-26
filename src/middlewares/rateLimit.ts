import { rateLimit } from "express-rate-limit";
import { TooManyRequestsError } from "../errors";

const MINUTE = 60_000;

export type RateLimits = {
  globalPerMinute: number;
  authPer15Minutes: number;
};

function createLimiter(windowMs: number, limit: number) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new TooManyRequestsError()),
  });
}

export function createRateLimiters(limits: RateLimits) {
  return {
    global: createLimiter(MINUTE, limits.globalPerMinute),
    credentials: createLimiter(15 * MINUTE, limits.authPer15Minutes),
  };
}
