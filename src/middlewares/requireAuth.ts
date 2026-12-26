import type { Request, RequestHandler } from "express";
import { UnauthorizedError } from "../errors";
import type { AuthUser } from "../types/auth";
import { verifyAccessToken } from "../utils/tokens";

const BEARER_PREFIX = "Bearer ";

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith(BEARER_PREFIX)) {
    next(new UnauthorizedError("Missing access token"));
    return;
  }

  const session = verifyAccessToken(header.slice(BEARER_PREFIX.length));
  if (!session) {
    next(new UnauthorizedError("Invalid or expired access token"));
    return;
  }

  req.user = { id: session.userId };
  next();
};

/** The signed-in user. Only for routes behind requireAuth. */
export function currentUser(req: Request): AuthUser {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return req.user;
}
