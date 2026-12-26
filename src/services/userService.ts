import { ConflictError, ForbiddenError, NotFoundError } from "../errors";
import { removeStoredFiles } from "../lib/storage";
import { realtime } from "../realtime/publisher";
import { attachmentRepository } from "../repositories/attachmentRepository";
import { projectRepository } from "../repositories/projectRepository";
import { userRepository } from "../repositories/userRepository";
import type { UserSearchQuery, UserUpdateInput } from "../schemas/user";

function assertSelf(userId: string, currentUserId: string) {
  if (userId !== currentUserId) {
    throw new ForbiddenError("You can only change your own account");
  }
}

export const userService = {
  async getProfile(id: string) {
    const user = await userRepository.findProfile(id);
    if (!user) {
      throw new NotFoundError("User not found");
    }
    return user;
  },

  async update(id: string, currentUserId: string, data: UserUpdateInput) {
    assertSelf(id, currentUserId);
    return userRepository.update(id, data);
  },

  /**
   * Projects owned by the user are deleted with the account, but only when
   * nobody else works in them.
   */
  async delete(id: string, currentUserId: string) {
    assertSelf(id, currentUserId);

    const sharedProjects = await projectRepository.findOwnedAndShared(id);
    if (sharedProjects.length > 0) {
      throw new ConflictError(
        "Delete your shared projects, or remove their other members, before deleting your account",
        { projects: sharedProjects },
      );
    }

    const files = await attachmentRepository.findPathsByProjectOwner(id);
    await userRepository.delete(id);
    realtime.disconnectUser(id);
    await removeStoredFiles(files);
  },

  search(query: UserSearchQuery) {
    return userRepository.search(query);
  },
};
