import { NotFoundError } from "../errors/NotFoundError";
import { UserRepository } from "../repositories/userRepository";
import type { UserUpdateInput } from "../schemas/user";

const repository = new UserRepository();
export const userService = {
  async findUserById(id: string) {
    const user = await repository.findUserById(id);
    if (!user) {
      throw new NotFoundError("User doesn't exist");
    }
    return user;
  },

  async updateUserById(id: string, data: UserUpdateInput) {
    const user = await repository.updateUser(id, data);
    if (!user) {
      throw new NotFoundError("User doesn't exist");
    }
    return user;
  },

  async deleteUserById(id: string) {
    await repository.deleteRefreshTokenByUserId(id);
    await repository.deleteUser(id);
  },

  async searchUsers(q: string, limit: number, offset: number) {
    return repository.searchUsers(q, limit, offset);
  },
};
