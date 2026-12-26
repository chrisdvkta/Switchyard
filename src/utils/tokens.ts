import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import z from "zod";
import { env } from "../config/env";

const accessTokenPayloadSchema = z.object({ sub: z.uuid(), exp: z.number() });

export function signAccessToken(userId: string): string {
  return jwt.sign({}, env.JWT_SECRET_ACCESS_TOKEN, {
    algorithm: "HS256",
    subject: userId,
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
  });
}

/** Returns null for a token that is missing, forged, malformed or expired. */
export function verifyAccessToken(
  token: string,
): { userId: string; expiresAt: Date } | null {
  try {
    const payload = accessTokenPayloadSchema.parse(
      jwt.verify(token, env.JWT_SECRET_ACCESS_TOKEN, { algorithms: ["HS256"] }),
    );
    return { userId: payload.sub, expiresAt: new Date(payload.exp * 1000) };
  } catch {
    return null;
  }
}

/** Refresh tokens are random, not JWTs: the database is what makes them valid. */
export function generateRefreshToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
