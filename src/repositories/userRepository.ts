import { prisma } from "../lib/prisma";
import type { UserUpdateInput } from "../schemas/user";

export class UserRepository {
  async findUserById(id: string) {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  async updateUser(id: string, data: UserUpdateInput) {
    const updateData: {
      name?: string;
      avatarUrl?: string | null;
    } = {};

    if (data.name !== undefined) {
      updateData.name = data.name;
    }

    if (data.avatarUrl !== undefined) {
      updateData.avatarUrl = data.avatarUrl;
    }

    return prisma.user.update({
      where: {
        id,
      },
      data: updateData,
    });
  }

  async deleteRefreshTokenByUserId(userId: string) {
    return prisma.refreshToken.deleteMany({ where: { userId } });
  }

  async deleteUser(id: string) {
    return prisma.user.delete({
      where: {
        id,
      },
    });
  }

  async searchUsers(query: string, limit: number, offset: number) {
    return prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
      },
      take: limit,
      skip: offset,
    });
  }
}
