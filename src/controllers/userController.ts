import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../errors/UnauthorizedError";
import type { UserUpdateInput } from "../schemas/user";
import { userService } from "../services/userService";
import type { AuthRequest } from "../types/auth";
export async function getUserById(
  req: Request,
  res: Response,
  next: NextFunction,
  params: { id: string },
) {
  const user = await userService.findUserById(params.id);
  res.json({ user });
}

export async function updateUserById(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { id: string },
  body: UserUpdateInput,
) {
  if (!req.user) {
    throw new UnauthorizedError("Missing auth context");
  }

  if (req.user.id !== params.id) {
    throw new UnauthorizedError("Cannot update another user");
  }
  const user = await userService.updateUserById(params.id, body);
  res.status(200).json({ user });
}

export async function deleteUserById(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { id: string },
) {
  if (!req.user) {
    throw new UnauthorizedError("Missing auth context");
  }

  if (req.user.id !== params.id) {
    throw new UnauthorizedError("Cannot delete another user");
  }
  await userService.deleteUserById(params.id);
  res.sendStatus(204);
}

export async function searchUsers(
  req: Request,
  res: Response,
  next: NextFunction,
  query: { q: string; limit: number; offset: number },
) {
  try {
    const users = await userService.searchUsers(
      query.q,
      query.limit,
      query.offset,
    );
    res.status(200).json({ users });
  } catch (err) {
    next(err);
  }
}
