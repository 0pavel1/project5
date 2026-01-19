// src/api/analysis.ts
import { apiFetch } from "./http";

const BASE = "/api/v1/analysis";

export type AnalysisResponse = {
  id: string;
  status: string;
  created_at: string;
  label: string | null;
  confidence: number | null;
  keypoints_count: number | null;

  download_url?: string | null;
  result_url?: string | null;
};

// Если деталь совпадает по полям со списком — это ок как алиас.
// Если потом бек добавит поля только в detail — можно расширить отдельно.
export type AnalysisDetail = AnalysisResponse;

/**
 * Хелпер: единообразно достаём ссылку на картинку/файл анализа
 */
export function getAnalysisImageUrl(a?: AnalysisResponse | null): string | null {
  return a?.result_url ?? a?.download_url ?? null;
}

export async function createAnalysis(file: File): Promise<AnalysisResponse> {
  const fd = new FormData();
  fd.append("file", file);

  return apiFetch<AnalysisResponse>(`${BASE}/`, {
    method: "POST",
    body: fd,
  });
}

/**
 * Получить анализ по id
 */
export async function getAnalysisById(id: string): Promise<AnalysisDetail> {
  const safeId = encodeURIComponent(id);
  return apiFetch<AnalysisDetail>(`${BASE}/${safeId}`, { method: "GET" });
}

/**
 * Алиас (если где-то уже используется старое имя)
 */
export async function getAnalysis(analysisId: string): Promise<AnalysisDetail> {
  return getAnalysisById(analysisId);
}

export async function getAnalyses(
  skip = 0,
  limit = 100
): Promise<AnalysisResponse[]> {
  const qs = new URLSearchParams({
    skip: String(skip),
    limit: String(limit),
  });

  return apiFetch<AnalysisResponse[]>(`${BASE}/?${qs.toString()}`, {
    method: "GET",
  });
}
