import { prisma } from "../lib/prisma";

export class AuthRepository {
  async findUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: {
        email: email,
      },
    });
  }

  async createUser(data: {
    email: string;
    name: string;
    passwordHash: string;
  }) {
    return prisma.user.create({ data });
  }

  async createRefreshToken(data: {
    token: string;
    userId: string;
    expiresAt: Date;
  }) {
    return prisma.refreshToken.create({ data });
  }

  async deleteRefreshToken(token: string) {
    return prisma.refreshToken.delete({
      where: { token },
    });
  }

  async findRefreshToken(token: string) {
    return prisma.refreshToken.findUnique({
      where: {
        token,
      },
    });
  }

  async findUserById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  }
}
