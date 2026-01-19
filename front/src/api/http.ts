// src/api/http.ts
import { getToken } from "./auth";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

function isProbablyJson(contentType: string | null) {
  return !!contentType && contentType.toLowerCase().includes("application/json");
}

function extractErrorMessage(payload: any): string | null {
  if (!payload) return null;
  if (typeof payload === "string") return payload;

  // частые форматы FastAPI/DRF и т.п.
  if (typeof payload.detail === "string") return payload.detail;
  if (Array.isArray(payload.detail)) {
    // иногда detail = [{msg: "..."}]
    const msg = payload.detail?.[0]?.msg;
    if (typeof msg === "string") return msg;
  }
  if (typeof payload.message === "string") return payload.message;
  if (typeof payload.error === "string") return payload.error;

  return null;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);

  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  // ВАЖНО: FormData сам выставит Content-Type с boundary
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });

  const contentType = res.headers.get("content-type");

  // читаем тело один раз
  let rawText = "";
  let json: any = null;

  try {
    if (isProbablyJson(contentType)) {
      json = await res.json();
    } else {
      rawText = await res.text();
      // иногда сервер ошибку шлёт как json но без content-type
      try {
        json = rawText ? JSON.parse(rawText) : null;
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore parse errors
  }

  if (!res.ok) {
    const msg =
      extractErrorMessage(json) ||
      (rawText && rawText.trim()) ||
      `HTTP ${res.status}`;

    throw new Error(msg);
  }

  // На случай пустого ответа (204 No Content) — не пытаемся json()
  if (res.status === 204) {
    return undefined as unknown as T;
  }

  // если json уже распарсен — вернём его, иначе попробуем из rawText
  if (json != null) return json as T;
  if (rawText) return JSON.parse(rawText) as T;

  // на крайний случай
  return undefined as unknown as T;
}
