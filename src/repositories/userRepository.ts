import type { Prisma } from "../../prisma/generated/client";
import { prisma } from "../lib/prisma";
import type { UserSearchQuery, UserUpdateInput } from "../schemas/user";

/** What any signed-in user may see about someone else. */
export const publicUserSelect = {
  id: true,
  name: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

/** What users may see about themselves. The password hash is never selected. */
const accountSelect = {
  ...publicUserSelect,
  email: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export const userRepository = {
  /** Includes the password hash: only for checking credentials. */
  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  findAccount(id: string) {
    return prisma.user.findUnique({ where: { id }, select: accountSelect });
  },

  findProfile(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: { ...publicUserSelect, createdAt: true },
    });
  },

  create(data: { email: string; name: string; passwordHash: string }) {
    return prisma.user.create({ data, select: accountSelect });
  },

  update(id: string, data: UserUpdateInput) {
    return prisma.user.update({ where: { id }, data, select: accountSelect });
  },

  async delete(id: string) {
    await prisma.user.delete({ where: { id } });
  },

  /** Emails only match in full, so search cannot be used to harvest them. */
  search({ q, limit, offset }: UserSearchQuery) {
    return prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: q.toLowerCase() },
        ],
      },
      select: publicUserSelect,
      orderBy: [{ name: "asc" }, { id: "asc" }],
      take: limit,
      skip: offset,
    });
  },
};
