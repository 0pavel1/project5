import { useEffect, useMemo, useState } from "react";
import HistoryCard from "../../components/HistoryCard/HistoryCard";
import StatCard from "../../components/StatCard/StatCard";
import AnalysisModal from "../../components/AnalysisModal/AnalysisModal";
import styles from "./HistoryPage.module.css";

import { getAnalyses, getAnalysisById, type AnalysisResponse } from "../../api/analysis";

const HistoryPage = () => {
  // 1) Список ВСЕГДА с API
  const [analyses, setAnalyses] = useState<AnalysisResponse[]>([]);
  const [listLoading, setListLoading] = useState(false);

  // 2) Модалка
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // 3) Данные для модалки (UI остаётся в AnalysisModal)
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // грузим список один раз
  useEffect(() => {
    setListLoading(true);
    getAnalyses(0, 100)
      .then((data) => setAnalyses(data))
      .catch(() => setAnalyses([]))
      .finally(() => setListLoading(false));
  }, []);

  // когда открыли модалку и есть id — грузим detail и берём download_url
  useEffect(() => {
    if (!open || !selectedId) return;

    setModalLoading(true);
    setModalError(null);
    setImageUrl(null);

    getAnalysisById(selectedId)
      .then((d) => {
        const API_URL = import.meta.env.VITE_API_URL;

        const url = d.download_url
          ? d.download_url.startsWith("http")
            ? d.download_url
            : `${API_URL}${d.download_url}`
          : null;

        setImageUrl(url);
      })
      .catch((e) => setModalError(e?.message ?? "Failed to load analysis"))
      .finally(() => setModalLoading(false));
  }, [open, selectedId]);

  // статистика
  const totalAnalyses = analyses.length;

  const avgConfidence = useMemo(() => {
    if (totalAnalyses === 0) return 0;
    const sum = analyses.reduce((acc, a) => acc + (a.confidence ?? 0), 0);
    return sum / totalAnalyses;
  }, [analyses, totalAnalyses]);

  const bestAnalysis = useMemo(() => {
    if (analyses.length === 0) return null;
    return analyses.reduce((best, current) => {
      const bestC = best?.confidence ?? -1;
      const currC = current?.confidence ?? -1;
      return currC > bestC ? current : best;
    }, analyses[0]);
  }, [analyses]);

  const openModal = (id: string) => {
    setSelectedId(id);
    setOpen(true);
  };

  const closeModal = () => {
    setOpen(false);
    setSelectedId(null);
    setImageUrl(null);
    setModalError(null);
  };

  return (
    <div className={styles.wrapper}>
      <div>
        <div className={styles.title}>Analysis History</div>
        <div className={styles.subtitle}>Your previous pose recognition results</div>
      </div>

      <div className={styles.statsRow}>
        <StatCard label="Total Analyses" value={String(totalAnalyses)} tag="All time" />
        <StatCard
          label="Avg Confidence"
          value={`${(avgConfidence * 100).toFixed(1)}%`}
          tag="Across all actions"
        />
        <StatCard
          label="Best Detection"
          value={bestAnalysis ? bestAnalysis.label ?? "—" : "—"}
          tag={
            bestAnalysis
              ? `${(((bestAnalysis.confidence ?? 0) * 100).toFixed(1))}% confidence`
              : ""
          }
        />
      </div>

      <div>
        <div className={styles.sectionTitle}>Recent Analyses</div>
        {listLoading && <div>Loading list…</div>}

        <div className={styles.list}>
          {analyses.map((analysis) => (
            <HistoryCard
              key={analysis.id}
              analysis={analysis}
              onClick={() => openModal(analysis.id)}
            />
          ))}
        </div>
      </div>

      <AnalysisModal
        open={open}
        onClose={closeModal}
        title="Результат анализа"
        imageUrl={imageUrl}
        loading={modalLoading}
        error={modalError}
      />
    </div>
  );
};

export default HistoryPage;
