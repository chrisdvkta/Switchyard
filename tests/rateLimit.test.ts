import { expect, test } from "bun:test";
import { useApi } from "./support/api";

const api = useApi({ globalPerMinute: 8, authPer15Minutes: 2 });

test("password routes have a stricter limit than the rest", async () => {
  const login = () =>
    api.request("POST", "/api/auth/login", {
      body: { email: "a@example.com", password: "wrong-password" },
    });

  expect((await login()).status).toBe(401);
  expect((await login()).status).toBe(401);
  const blocked = await login();
  expect(blocked.status).toBe(429);
  expect(blocked.body.error.code).toBe("TOO_MANY_REQUESTS");

  // Other routes still work until the global limit is used up.
  expect((await api.request("GET", "/api/auth/me")).status).toBe(401);
  for (let i = 0; i < 5; i++) await api.request("GET", "/api/auth/me");
  expect((await api.request("GET", "/api/auth/me")).status).toBe(429);
});
