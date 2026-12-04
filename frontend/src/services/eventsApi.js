import { getAnonymousUserId } from "./anonymousUser";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? "https://cin-event-hub.onrender.com" : "http://localhost:8000")
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(status, detail) {
    super(typeof detail === "string" ? detail : "Não foi possível concluir a operação.");
    this.status = status;
    this.detail = detail;
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(response.status, body.detail);
  }
  // 204 No Content (ex.: DELETE) não tem corpo; chamar .json() lançaria erro.
  if (response.status === 204) return null;
  return response.json();
}

export const getEvent = (id, signal) => request(`/events/${id}`, { signal });

function authHeaders() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const getAdminEvents = (signal) =>
  request("/events/admin", { signal, headers: authHeaders() });

export const createEvent = (payload) =>
  request("/events", {
    method: "POST",
    body: JSON.stringify(payload),
    headers: authHeaders(),
  });

export const updateEvent = (id, payload) =>
  request(`/events/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
    headers: authHeaders(),
  });


export const deleteEvent = (id) =>
  request(`/events/${id}`, { method: "DELETE", headers: authHeaders() });

export function toFieldErrors(detail) {
  if (!Array.isArray(detail)) return {};
  return Object.fromEntries(detail.map((e) => [e.loc.at(-1), e.msg]));
}

function favoritesHeaders() {
  return { "X-User-Id": getAnonymousUserId() };
}

export const getFavorites = (signal) =>
  request("/events/favorites", {
    signal,
    headers: favoritesHeaders(),
  });

export const favoriteEvent = (id) =>
  request(`/events/${id}/favorite`, {
    method: "POST",
    headers: favoritesHeaders(),
  });

export const unfavoriteEvent = (id) =>
  request(`/events/${id}/favorite`, {
    method: "DELETE",
    headers: favoritesHeaders(),
  });

