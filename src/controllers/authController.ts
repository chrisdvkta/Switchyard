import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../errors/UnauthorizedError";
import type { LoginInput, RefreshInput, RegisterInput } from "../schemas/auth";
import { authService } from "../services/authService";
import type { AuthRequest } from "../types/auth";

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
  body: RegisterInput,
) {
  try {
    const user = await authService.register(body);
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
}
export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
  body: LoginInput,
) {
  try {
    const result = await authService.login(body);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function refresh(
  req: Request,
  res: Response,
  next: NextFunction,
  body: RefreshInput,
) {
  try {
    const result = await authService.validateRefreshToken(body);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function logout(
  req: Request,
  res: Response,
  next: NextFunction,
  body: RefreshInput,
) {
  try {
    await authService.logout(body);
    res.status(200).json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function me(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new UnauthorizedError("User missing from auth context");
    }

    const user = await authService.me(req.user.id);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}
