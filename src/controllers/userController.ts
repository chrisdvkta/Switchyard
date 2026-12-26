import type { Request, Response } from "express";
import { currentUser } from "../middlewares/requireAuth";
import type {
  UserParams,
  UserSearchQuery,
  UserUpdateInput,
} from "../schemas/user";
import { userService } from "../services/userService";

export const userController = {
  async search(
    { query }: { query: UserSearchQuery },
    _req: Request,
    res: Response,
  ) {
    res.status(200).json({ users: await userService.search(query) });
  },

  async get({ params }: { params: UserParams }, _req: Request, res: Response) {
    res.status(200).json({ user: await userService.getProfile(params.userId) });
  },

  async update(
    { params, body }: { params: UserParams; body: UserUpdateInput },
    req: Request,
    res: Response,
  ) {
    const user = await userService.update(
      params.userId,
      currentUser(req).id,
      body,
    );
    res.status(200).json({ user });
  },

  async delete(
    { params }: { params: UserParams },
    req: Request,
    res: Response,
  ) {
    await userService.delete(params.userId, currentUser(req).id);
    res.sendStatus(204);
  },
};
