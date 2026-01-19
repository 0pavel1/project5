const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const API_V1 = `${API_URL}/api/v1`;

const TOKEN_KEY = "pose_access_token";

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function parseError(res: Response) {
  try {
    const data = await res.json();
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail)) return data.detail.map((x: any) => x?.msg).filter(Boolean).join(", ");
    if (typeof data?.message === "string") return data.message;
  } catch {}
  return `${res.status} ${res.statusText}`;
}

export async function registerUser(payload: {
  email: string;
  password: string;
  name: string;
  surname: string;
}) {
  const res = await fetch(`${API_V1}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function loginUser(email: string, password: string) {
  // ВАЖНО: бэк ждёт OAuth2PasswordRequestForm => x-www-form-urlencoded
  const body = new URLSearchParams();
  body.set("username", email);
  body.set("password", password);

  const res = await fetch(`${API_V1}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<{ access_token: string; token_type: string }>;
}

export async function getMe() {
  const token = getToken();
  if (!token) throw new Error("Нет токена. Сначала войди.");

  const res = await fetch(`${API_V1}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}
