// src/context/AnalysisContext.tsx
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getAnalyses, type AnalysisResponse } from "../api/analysis";
import { getToken, clearToken } from "../api/auth";

export type Analysis = {
  id: string;
  status: string;
  createdAt: string;
  label?: string;
  confidence?: number;
  keypoints?: number;
  downloadUrl?: string;
  resultUrl?: string;
};

type AnalysisContextValue = {
  analyses: Analysis[];
  loading: boolean;
  error: string | null;
  refreshAnalyses: () => Promise<void>;
  upsertFromApi: (a: AnalysisResponse) => void;
};

const AnalysisContext = createContext<AnalysisContextValue | undefined>(undefined);

const toAnalysis = (a: AnalysisResponse): Analysis => ({
  id: a.id,
  status: a.status,
  createdAt: a.created_at,
  label: a.label ?? undefined,
  confidence: a.confidence ?? undefined,
  keypoints: a.keypoints_count ?? undefined,
  downloadUrl: a.download_url ?? undefined,
  resultUrl: a.result_url ?? undefined,
});

const sortNewestFirst = (items: Analysis[]) =>
  [...items].sort((x, y) => new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime());

export const AnalysisProvider = ({ children }: { children: React.ReactNode }) => {
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upsertFromApi = useCallback((api: AnalysisResponse) => {
    const next = toAnalysis(api);

    setAnalyses((prev) => {
      const idx = prev.findIndex((x) => x.id === next.id);
      if (idx === -1) return sortNewestFirst([next, ...prev]);

      const copy = [...prev];
      copy[idx] = { ...copy[idx], ...next };
      return sortNewestFirst(copy);
    });
  }, []);

  const refreshAnalyses = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setAnalyses([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const list = await getAnalyses(0, 100);
      setAnalyses(sortNewestFirst(list.map(toAnalysis)));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Ошибка загрузки анализов";

      // Если токен протух/невалидный — чистим и не держим “призрачные” данные
      if (msg.includes("401") || msg.toLowerCase().includes("unauthorized")) {
        clearToken();
        setAnalyses([]);
      }

      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAnalyses();
  }, [refreshAnalyses]);

  const value = useMemo(
    () => ({ analyses, loading, error, refreshAnalyses, upsertFromApi }),
    [analyses, loading, error, refreshAnalyses, upsertFromApi]
  );

  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>;
};

export const useAnalysis = () => {
  const ctx = useContext(AnalysisContext);
  if (!ctx) throw new Error("useAnalysis must be used within AnalysisProvider");
  return ctx;
};
