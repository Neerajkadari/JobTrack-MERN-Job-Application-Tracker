/**
 * api.js
 * -----------------------------------------------------------------------------
 * Purpose: the only place in the front end that talks to the API.
 *
 * Every request goes through api(): it adds the login token, turns a failed
 * response into an ApiError carrying the server's message and field errors, and
 * clears the session when the token is no longer valid.
 */

const TOKEN_KEY = "jobtrack.token";
const USER_KEY = "jobtrack.user";

export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

/** The saved session, kept in localStorage so a refresh keeps you signed in. */
export const session = {
  token: () => localStorage.getItem(TOKEN_KEY),
  user: () => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch {
      return null;
    }
  },
  save: (token, user) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

/** Called when the server rejects the token, so the app can show the sign-in page. */
let onExpired = null;
export function setExpiredHandler(handler) {
  onExpired = handler;
}

/**
 * Call the API.
 * @param {string} path e.g. "/api/applications"
 * @param {{method?: string, body?: unknown, auth?: boolean}} options
 */
export async function api(path, { method = "GET", body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = session.token();
  if (token && auth) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
  }

  if (response.status === 204) return undefined;

  let data = null;
  try {
    data = await response.json();
  } catch {
    // A non-JSON error body; the status code below still tells the story.
  }

  if (!response.ok) {
    const message = data?.error?.message || `Request failed (${response.status}).`;
    if (response.status === 401 && token && auth) {
      session.clear();
      onExpired?.();
    }
    throw new ApiError(response.status, message, data?.error?.fields || {});
  }

  return data;
}
