import { describe, expect, test } from "bun:test";
import { useApi } from "./support/api";

const api = useApi();

describe("error responses", () => {
  // Regression: AppError could not be constructed under Bun, so every 4xx
  // response of the API was a 500.
  test("an expected failure keeps its own status and code", async () => {
    const { status, body } = await api.request("GET", "/api/auth/me");
    expect(status).toBe(401);
    expect(body).toEqual({
      error: { code: "UNAUTHORIZED", message: "Missing access token" },
    });
  });

  test("an unknown route is a 404 in the common shape", async () => {
    const { status, body } = await api.request("GET", "/api/nope");
    expect(status).toBe(404);
    expect(body.error.code).toBe("NOT_FOUND");
  });

  test("malformed JSON is a 400, not a 500", async () => {
    const response = await fetch(`${api.url()}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{",
    });
    expect(response.status).toBe(400);
  });

  test("validation reports every problem with its location", async () => {
    const { status, body } = await api.request("POST", "/api/auth/register", {
      body: { name: "", email: "nope", password: "short" },
    });
    expect(status).toBe(422);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(
      body.error.details.map((issue: { path: string }) => issue.path).sort(),
    ).toEqual(["body.email", "body.name", "body.password"]);
  });
});
