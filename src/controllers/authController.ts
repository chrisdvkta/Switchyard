import type { CookieOptions, Request, Response } from "express";
import { env, isProduction } from "../config/env";
import { UnauthorizedError } from "../errors";
import { currentUser } from "../middlewares/requireAuth";
import type { LoginInput, RegisterInput } from "../schemas/auth";
import {
  authService,
  type ClientInfo,
  type Session,
} from "../services/authService";

const REFRESH_COOKIE = "refresh_token";

const refreshCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "strict",
  path: "/api/auth",
};

function clientInfo(req: Request): ClientInfo {
  return { userAgent: req.get("user-agent"), ipAddress: req.ip };
}

function sendSession(res: Response, session: Session) {
  res.cookie(REFRESH_COOKIE, session.refreshToken, {
    ...refreshCookieOptions,
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
  res.status(200).json({ accessToken: session.accessToken });
}

function readRefreshToken(req: Request): string | undefined {
  const token: unknown = req.cookies[REFRESH_COOKIE];
  return typeof token === "string" ? token : undefined;
}

export const authController = {
  async register(
    { body }: { body: RegisterInput },
    _req: Request,
    res: Response,
  ) {
    const user = await authService.register(body);
    res.status(201).json({ user });
  },

  async login({ body }: { body: LoginInput }, req: Request, res: Response) {
    sendSession(res, await authService.login(body, clientInfo(req)));
  },

  async refresh(req: Request, res: Response) {
    const token = readRefreshToken(req);
    if (!token) {
      throw new UnauthorizedError("No active session");
    }
    sendSession(res, await authService.refresh(token, clientInfo(req)));
  },

  async logout(req: Request, res: Response) {
    const token = readRefreshToken(req);
    if (token) {
      await authService.logout(token);
    }
    res.clearCookie(REFRESH_COOKIE, refreshCookieOptions);
    res.sendStatus(204);
  },

  async me(req: Request, res: Response) {
    const user = await authService.me(currentUser(req).id);
    res.status(200).json({ user });
  },
};
