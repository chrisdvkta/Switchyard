import type { Prisma } from "../../prisma/generated/client";
import { prisma } from "../lib/prisma";

export type NewRefreshToken = Pick<
  Prisma.RefreshTokenUncheckedCreateInput,
  "tokenHash" | "userId" | "expiresAt" | "userAgent" | "ipAddress"
>;

export const authRepository = {
  async createRefreshToken(data: NewRefreshToken) {
    await prisma.refreshToken.create({ data });
  },

  findRefreshToken(tokenHash: string) {
    return prisma.refreshToken.findUnique({ where: { tokenHash } });
  },

  /**
   * Replaces a token in one transaction. Returns false when the old token was
   * revoked, rather than rotated, in the meantime.
   */
  rotateRefreshToken(currentId: string, data: NewRefreshToken) {
    return prisma.$transaction(async (tx) => {
      const id = crypto.randomUUID();
      const { count } = await tx.refreshToken.updateMany({
        where: { id: currentId, revokedAt: null },
        data: { revokedAt: new Date(), replacedByTokenId: id },
      });

      if (count === 0) {
        const current = await tx.refreshToken.findUnique({
          where: { id: currentId },
        });
        if (!current?.replacedByTokenId) return false;
      }

      await tx.refreshToken.create({ data: { ...data, id } });
      return true;
    });
  },

  async revokeRefreshToken(tokenHash: string) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async revokeAllRefreshTokens(userId: string) {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async deleteExpiredRefreshTokens(userId: string) {
    await prisma.refreshToken.deleteMany({
      where: { userId, expiresAt: { lt: new Date() } },
    });
  },
};
