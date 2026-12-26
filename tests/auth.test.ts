import { describe, expect, test } from "bun:test";
import jwt from "jsonwebtoken";
import { prisma } from "../src/lib/prisma";
import { type ApiResponse, PASSWORD, useApi } from "./support/api";

const api = useApi();

const credentials = { email: "ada@example.com", password: PASSWORD };

const register = (overrides = {}) =>
  api.request("POST", "/api/auth/register", {
    body: { name: "Ada", ...credentials, ...overrides },
  });
const login = (overrides = {}) =>
  api.request("POST", "/api/auth/login", {
    body: { ...credentials, ...overrides },
  });
const cookieOf = (response: ApiResponse) =>
  response.headers.getSetCookie()[0]?.split(";")[0] ?? "";
const refresh = (cookie: string) =>
  api.request("POST", "/api/auth/refresh", { headers: { cookie } });

describe("register and login", () => {
  test("never returns the password hash", async () => {
    const { status, body } = await register();
    expect(status).toBe(201);
    expect(Object.keys(body.user).sort()).toEqual([
      "avatarUrl",
      "createdAt",
      "email",
      "id",
      "name",
    ]);
  });

  test("emails are unique regardless of case", async () => {
    await register();
    expect((await register({ email: "ADA@example.com" })).status).toBe(409);
    expect((await login({ email: "Ada@Example.com" })).status).toBe(200);
  });

  test("two registrations at the same moment create one account", async () => {
    const results = await Promise.all([register(), register()]);
    expect(results.map(({ status }) => status).sort()).toEqual([201, 409]);
  });

  test("a password with outer spaces works as typed", async () => {
    const password = "  spaced out  ";
    await register({ password });
    expect((await login({ password })).status).toBe(200);
    expect((await login({ password: password.trim() })).status).toBe(401);
  });

  test("does not reveal whether an email has an account", async () => {
    await register();
    const wrongPassword = await login({ password: "wrong-password" });
    const unknownEmail = await login({ email: "nobody@example.com" });
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  // Regression: two JWTs issued in the same second were identical and broke
  // the unique constraint.
  test("simultaneous logins all succeed", async () => {
    await register();
    const results = await Promise.all([login(), login(), login()]);
    expect(results.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(new Set(results.map(cookieOf)).size).toBe(3);
  });
});

describe("access token", () => {
  test("identifies the user on /me", async () => {
    const user = await api.signUp("Ada");
    const { status, body } = await api.request("GET", "/api/auth/me", {
      as: user,
    });
    expect(status).toBe(200);
    expect(body.user.email).toBe(user.email);
  });

  test("rejects forged, unsigned and expired tokens", async () => {
    const user = await api.signUp("Ada");
    const secret = process.env.JWT_SECRET_ACCESS_TOKEN ?? "";
    const tokens = [
      jwt.sign({}, "other-secret", { subject: user.id, expiresIn: 60 }),
      jwt.sign({}, "", { subject: user.id, expiresIn: 60, algorithm: "none" }),
      jwt.sign({}, secret, { subject: user.id, expiresIn: -1 }),
    ];
    for (const token of tokens) {
      const { status } = await api.request("GET", "/api/auth/me", {
        as: { ...user, token },
      });
      expect(status).toBe(401);
    }
  });
});

describe("refresh token", () => {
  test("lives in an httpOnly cookie and only as a hash in the database", async () => {
    await register();
    const session = await login();
    expect(session.body).toEqual({ accessToken: expect.any(String) });
    const header = session.headers.getSetCookie()[0];
    expect(header).toContain("HttpOnly");
    expect(header).toContain("SameSite=Strict");

    const stored = await prisma.refreshToken.findFirstOrThrow();
    expect(cookieOf(session)).not.toContain(stored.tokenHash);
  });

  test("rotates on use", async () => {
    await register();
    const first = cookieOf(await login());
    const response = await refresh(first);
    expect(response.status).toBe(200);
    expect(response.body.accessToken).toBeString();
    expect(cookieOf(response)).not.toBe(first);
  });

  test("two tabs refreshing together both stay signed in", async () => {
    await register();
    const cookie = cookieOf(await login());
    const results = await Promise.all([refresh(cookie), refresh(cookie)]);
    expect(results.map(({ status }) => status)).toEqual([200, 200]);
  });

  test("replaying an old token ends every session of the user", async () => {
    await register();
    const stolen = cookieOf(await login());
    const current = cookieOf(await refresh(stolen));
    await prisma.refreshToken.updateMany({
      where: { revokedAt: { not: null } },
      data: { revokedAt: new Date(Date.now() - 60_000) },
    });

    expect((await refresh(stolen)).status).toBe(401);
    expect((await refresh(current)).status).toBe(401);
  });

  test("stops working after logout and after it expires", async () => {
    await register();
    const loggedOut = cookieOf(await login());
    const logout = await api.request("POST", "/api/auth/logout", {
      headers: { cookie: loggedOut },
    });
    expect(logout.status).toBe(204);
    expect((await refresh(loggedOut)).status).toBe(401);

    const expired = cookieOf(await login());
    await prisma.refreshToken.updateMany({ data: { expiresAt: new Date(0) } });
    expect((await refresh(expired)).status).toBe(401);
    expect((await refresh("refresh_token=garbage")).status).toBe(401);
  });
});
