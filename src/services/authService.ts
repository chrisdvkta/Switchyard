import bcrypt from "bcrypt";
import { env } from "../config/env";
import { ConflictError, UnauthorizedError } from "../errors";
import {
  authRepository,
  type NewRefreshToken,
} from "../repositories/authRepository";
import { userRepository } from "../repositories/userRepository";
import type { LoginInput, RegisterInput } from "../schemas/auth";
import {
  generateRefreshToken,
  hashRefreshToken,
  signAccessToken,
} from "../utils/tokens";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

// Two tabs, or a reload while a refresh is in flight, can legitimately send the
// same token twice. After this window a second use means the token was stolen.
const REUSE_GRACE_MS = 10_000;

// Compared against when the email is unknown, so both failures take equally long.
const dummyPasswordHash = bcrypt.hashSync("unknown-user", env.BCRYPT_ROUNDS);

export type ClientInfo = { userAgent?: string; ipAddress?: string };
export type Session = { accessToken: string; refreshToken: string };

function newRefreshToken(
  userId: string,
  client: ClientInfo,
): { token: string; record: NewRefreshToken } {
  const token = generateRefreshToken();
  return {
    token,
    record: {
      tokenHash: hashRefreshToken(token),
      userId,
      expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * DAY_IN_MS),
      ...client,
    },
  };
}

export const authService = {
  async register(input: RegisterInput) {
    if (await userRepository.findByEmail(input.email)) {
      throw new ConflictError("An account with this email already exists");
    }

    const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);
    return userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
    });
  },

  async login(input: LoginInput, client: ClientInfo): Promise<Session> {
    const user = await userRepository.findByEmail(input.email);
    const passwordMatches = await bcrypt.compare(
      input.password,
      user?.passwordHash ?? dummyPasswordHash,
    );
    if (!user || !passwordMatches) {
      throw new UnauthorizedError("Incorrect email or password");
    }

    await authRepository.deleteExpiredRefreshTokens(user.id);
    const { token, record } = newRefreshToken(user.id, client);
    await authRepository.createRefreshToken(record);
    return { accessToken: signAccessToken(user.id), refreshToken: token };
  },

  async refresh(refreshToken: string, client: ClientInfo): Promise<Session> {
    const stored = await authRepository.findRefreshToken(
      hashRefreshToken(refreshToken),
    );
    if (!stored || stored.expiresAt <= new Date()) {
      throw new UnauthorizedError("Session expired, sign in again");
    }

    if (stored.revokedAt) {
      const wasRotated = stored.replacedByTokenId !== null;
      const inGrace = Date.now() - stored.revokedAt.getTime() < REUSE_GRACE_MS;
      if (wasRotated && !inGrace) {
        await authRepository.revokeAllRefreshTokens(stored.userId);
      }
      if (!wasRotated || !inGrace) {
        throw new UnauthorizedError("Session expired, sign in again");
      }
    }

    const { token, record } = newRefreshToken(stored.userId, client);
    if (!(await authRepository.rotateRefreshToken(stored.id, record))) {
      throw new UnauthorizedError("Session expired, sign in again");
    }
    return {
      accessToken: signAccessToken(stored.userId),
      refreshToken: token,
    };
  },

  async logout(refreshToken: string) {
    await authRepository.revokeRefreshToken(hashRefreshToken(refreshToken));
  },

  async me(userId: string) {
    const user = await userRepository.findAccount(userId);
    if (!user) {
      throw new UnauthorizedError("This account no longer exists");
    }
    return user;
  },
};
