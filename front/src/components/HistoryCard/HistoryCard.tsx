import styles from "./HistoryCard.module.css";

type HistoryAnalysis = {
  id: string;

  // label может быть null/undefined
  label?: string | null;

  // confidence может быть null/undefined
  confidence?: number | null;

  // два варианта полей (context vs API)
  createdAt?: string | null;
  created_at?: string | null;

  keypoints?: number | null;
  keypoints_count?: number | null;
};

type Props = {
  analysis: HistoryAnalysis;
  onClick?: () => void;
};

const formatDate = (iso?: string | null) => {
  if (!iso) return "";
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function HistoryCard({ analysis, onClick }: Props) {
  const created = analysis.createdAt ?? analysis.created_at ?? null;
  const keypoints = analysis.keypoints ?? analysis.keypoints_count ?? 0;
  const confidence = analysis.confidence ?? 0;
  const confidencePct = (confidence * 100).toFixed(1);

  return (
    <button
      type="button"
      className={styles.cardButton}
      onClick={onClick}
      aria-label={`Open analysis ${analysis.id}`}
    >
      <div>
        <div className={styles.titleRow}>
          <span className={styles.label}>{analysis.label ?? "—"}</span>
          <span className={styles.pill}>Pose</span>
        </div>
        <div className={styles.meta}>{formatDate(created)}</div>
      </div>

      <div className={styles.metrics}>
        <div>
          <div className={styles.metricLabel}>Confidence</div>
          <div className={styles.metricValue}>{confidencePct}%</div>
        </div>

        <div>
          <div className={styles.metricLabel}>Keypoints</div>
          <div className={styles.metricValue}>{keypoints}</div>
        </div>
      </div>
    </button>
  );
}
