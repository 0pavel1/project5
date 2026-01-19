import { apiFetch } from "./http";

export type MeResponse = {
  id: string;
  email: string;
  name: string | null;
  surname: string | null;
};

export function getMe(): Promise<MeResponse> {
  return apiFetch<MeResponse>("/api/v1/auth/me", { method: "GET" });
}
