import type { NextFunction, Request, Response } from "express";
import type { LoginInput, RefreshInput, RegisterInput } from "../schemas/auth";
import { authService } from "../services/authService";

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

export async function me(request: Request, res: Response, next: NextFunction) {
  try {
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
