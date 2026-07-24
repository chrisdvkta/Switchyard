import type { NextFunction, Response } from "express";
import jwt from "jsonwebtoken";
import { UnauthorizedError } from "../errors/UnauthorizedError";
import type { AuthRequest } from "../types/auth";

export function requireAuth(
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    next(new UnauthorizedError("Missing access token"));
    return;
  }

  const token = header.slice("Bearer ".length);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET_ACCESS_TOKEN!) as {
      id: string;
      email: string;
    };

    req.user = {
      id: payload.id,
      email: payload.email,
    };

    next();
  } catch (err) {
    next(new UnauthorizedError("invalid access token"));
  }
}
