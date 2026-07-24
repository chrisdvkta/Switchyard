import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { ConflictError } from "../errors/ConflictError";
import { UnauthorizedError } from "../errors/UnauthorizedError";
import { AuthRepository } from "../repositories/authRepository";
import type { LoginInput, RefreshInput, RegisterInput } from "../schemas/auth";
const repository = new AuthRepository();

export const authService = {
  async register(input: RegisterInput) {
    const existingUser = await repository.findUserByEmail(input.email);

    if (existingUser) {
      throw new ConflictError("user already exists");
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    const user = await repository.createUser({
      email: input.email,
      name: input.name,
      passwordHash,
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
    };
  },

  async login(input: LoginInput) {
    const existingUser = await repository.findUserByEmail(input.email);

    if (!existingUser) {
      throw new UnauthorizedError("User doesn't exist");
    }

    const passwordMatches = await bcrypt.compare(
      input.password,
      existingUser.passwordHash,
    );
    if (!passwordMatches) throw new UnauthorizedError("Passwords do not match");

    const accessSecretKey = process.env.JWT_SECRET_ACCESS_TOKEN;

    const accessToken = jwt.sign(
      { id: existingUser.id, email: existingUser.email },
      accessSecretKey!,
      { expiresIn: "1d" },
    );

    const refreshSecretKey = process.env.JWT_SECRET_REFRESH_TOKEN;
    const refreshToken = jwt.sign({ id: existingUser.id }, refreshSecretKey!, {
      expiresIn: "30d",
    });

    await repository.createRefreshToken({
      token: refreshToken,
      userId: existingUser.id,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    return {
      accessToken,
      refreshToken,
    };
  },

  async validateRefreshToken(input: RefreshInput) {
    const storedToken = await repository.findRefreshToken(input.refreshToken);

    if (!storedToken) {
      throw new UnauthorizedError("Refresh token not found.");
    }

    if (storedToken.expiresAt < new Date()) {
      await repository.deleteRefreshToken(input.refreshToken);
      throw new UnauthorizedError("Refresh token expired");
    }

    const payload = jwt.verify(
      input.refreshToken,
      process.env.JWT_SECRET_REFRESH_TOKEN!,
    ) as { id: string };

    const user = await repository.findUserById(payload.id);

    if (!user) {
      throw new UnauthorizedError("User not found");
    }

    await repository.deleteRefreshToken(input.refreshToken);

    const newRefreshToken = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET_REFRESH_TOKEN!,
      { expiresIn: "30d" },
    );
    const accessToken = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET_ACCESS_TOKEN!,
      { expiresIn: "1d" },
    );

    await repository.createRefreshToken({
      token: newRefreshToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    return {
      accessToken: accessToken,
      refreshToken: newRefreshToken,
    };
  },

  async me(userId: string) {
    const user = await repository.findUserById(userId);
    if (!user) {
      throw new UnauthorizedError("User not found");
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
    };
  },

  async logout(input: RefreshInput) {
    const storedToken = await repository.findRefreshToken(input.refreshToken);
    if (!storedToken) {
      throw new UnauthorizedError("Refresh token not found");
    }
    await repository.deleteRefreshToken(input.refreshToken);
  },
};
