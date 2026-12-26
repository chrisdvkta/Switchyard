type ErrorBody = {
  error?: { code?: string; message?: string; details?: unknown };
};
type FieldIssue = { path: string; message: string };

export class ApiError extends Error {
  readonly status: number;
  readonly details: unknown;

  constructor(status: number, body: ErrorBody) {
    super(body.error?.message ?? "Something went wrong. Try again.");
    this.name = "ApiError";
    this.status = status;
    this.details = body.error?.details;
  }

  /** Validation messages by field name, for display next to the inputs. */
  get fieldErrors(): Record<string, string> {
    if (this.status !== 422 || !Array.isArray(this.details)) return {};
    return Object.fromEntries(
      (this.details as FieldIssue[]).map(({ path, message }) => [
        path.replace(/^(body|query|params)\./, ""),
        message,
      ]),
    );
  }
}

// The access token only lives in memory. The refresh token is an httpOnly
// cookie that JavaScript cannot read. This flag merely tells whether trying to
// restore a session is worthwhile.
const SESSION_HINT = "switchyard:signed-in";
const EXPIRY_MARGIN_MS = 30_000;

let accessToken: { value: string; expiresAt: number } | null = null;
let pendingRefresh: Promise<string | null> | null = null;
let onSessionLost: () => void = () => {};

export function setSessionLostHandler(handler: () => void) {
  onSessionLost = handler;
}

function storeAccessToken(token: string) {
  const payload = JSON.parse(atob(token.split(".")[1] ?? "")) as {
    exp: number;
  };
  accessToken = { value: token, expiresAt: payload.exp * 1000 };
  localStorage.setItem(SESSION_HINT, "1");
}

function clearSession() {
  accessToken = null;
  localStorage.removeItem(SESSION_HINT);
}

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(path, init);
  } catch {
    throw new ApiError(0, {
      error: { message: "Cannot reach the server. Check your connection." },
    });
  }
}

async function refreshAccessToken(): Promise<string | null> {
  // Refresh tokens are single-use, so tabs take turns.
  return navigator.locks.request("switchyard:refresh", async () => {
    const response = await send("/api/auth/refresh", { method: "POST" });
    if (response.status === 401) {
      clearSession();
      onSessionLost();
      return null;
    }
    if (!response.ok) {
      throw new ApiError(response.status, await readError(response));
    }
    const body = (await response.json()) as { accessToken: string };
    storeAccessToken(body.accessToken);
    return body.accessToken;
  });
}

/** A valid access token, renewed when needed, or null when signed out. */
export async function getAccessToken(): Promise<string | null> {
  if (accessToken && accessToken.expiresAt - Date.now() > EXPIRY_MARGIN_MS) {
    return accessToken.value;
  }
  if (!localStorage.getItem(SESSION_HINT)) return null;

  pendingRefresh ??= refreshAccessToken().finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
}

async function readError(response: Response): Promise<ErrorBody> {
  try {
    return (await response.json()) as ErrorBody;
  } catch {
    return {};
  }
}

async function authorizedFetch(path: string, init: RequestInit) {
  const token = await getAccessToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);

  const response = await send(path, { ...init, headers });
  if (response.ok) return response;
  if (response.status === 401 && token) {
    clearSession();
    onSessionLost();
  }
  throw new ApiError(response.status, await readError(response));
}

async function request<T>(method: string, path: string, body?: unknown) {
  const isForm = body instanceof FormData;
  const response = await authorizedFetch(`/api${path}`, {
    method,
    headers:
      body === undefined || isForm
        ? {}
        : { "content-type": "application/json" },
    body: body === undefined || isForm ? body : JSON.stringify(body),
  });
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: (path: string) => request<void>("DELETE", path),

  /** Files need the Authorization header, so a plain link does not work. */
  async file(url: string): Promise<Blob> {
    return (await authorizedFetch(url, {})).blob();
  },

  async login(email: string, password: string) {
    const { accessToken: token } = await request<{ accessToken: string }>(
      "POST",
      "/auth/login",
      { email, password },
    );
    storeAccessToken(token);
  },

  async logout() {
    await send("/api/auth/logout", { method: "POST" });
    clearSession();
  },

  clearSession,
};
