import { useEffect, useMemo, useState } from "react";
import { useAnalysis } from "../../context/AnalysisContext";
import StatCard from "../../components/StatCard/StatCard";
import styles from "./ProfilePage.module.css";
import { getMe, type MeResponse } from "../../api/user";

const ProfilePage = () => {
  // контекст анализов
  const { analyses, loading: listLoading, error: listError, refreshAnalyses } = useAnalysis();

  // подтянуть список анализов для статистики
  useEffect(() => {
    refreshAnalyses();
  }, [refreshAnalyses]);

  // user/me
  const [me, setMe] = useState<MeResponse | null>(null);
  const [meLoading, setMeLoading] = useState(false);
  const [meError, setMeError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setMeLoading(true);

    getMe()
      .then((data) => {
        if (alive) setMe(data);
      })
      .catch((e) => {
        if (alive) setMeError(String(e));
      })
      .finally(() => {
        if (alive) setMeLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  const displayName = useMemo(() => {
    if (meLoading) return "Loading…";
    const full = [me?.name, me?.surname].filter(Boolean).join(" ").trim();
    return full || "—";
  }, [me, meLoading]);

  const displayEmail = useMemo(() => {
    if (meLoading) return "Loading…";
    return me?.email || "—";
  }, [me, meLoading]);

  // stats: total + avg + best detection
  const totalAnalyses = analyses.length;

  const avgConfidence = useMemo(() => {
    const vals = analyses
      .map((a) => a.confidence)
      .filter((x): x is number => typeof x === "number" && Number.isFinite(x));

    if (vals.length === 0) return 0;
    return vals.reduce((s, v) => s + v, 0) / vals.length;
  }, [analyses]);

  const avgConfidenceText = `${(avgConfidence * 100).toFixed(1)}%`;

  const best = useMemo(() => {
    const withConf = analyses.filter(
      (a) => typeof a.confidence === "number" && Number.isFinite(a.confidence)
    );
    if (withConf.length === 0) return null;

    return withConf.reduce((best, cur) =>
      (cur.confidence ?? -1) > (best.confidence ?? -1) ? cur : best
    );
  }, [analyses]);

  const bestLabel = best?.label ?? "—";
  const bestConfText =
    best && typeof best.confidence === "number"
      ? `${(best.confidence * 100).toFixed(1)}% confidence`
      : "—";

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <div className={styles.title}>Profile</div>

        <div className={styles.avatarRow}>
          <div className={styles.avatarCircle}>👤</div>

          <div className={styles.userBlock}>
            <div className={styles.userName}>{displayName}</div>
            <div className={styles.userEmail}>{displayEmail}</div>

            {meError && <div style={{ color: "red", marginTop: 6 }}>{meError}</div>}

            <div className={styles.chipRow}>
              <span className={styles.chip}>Pose Recognition</span>
              <span className={styles.chip}>SVM Demo</span>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.statsRow}>
        <StatCard label="Analyses" value={listLoading ? "…" : String(totalAnalyses)} />
        <StatCard label="Avg Confidence" value={listLoading ? "…" : avgConfidenceText} />
        <StatCard
          label="Best Detection"
          value={listLoading ? "…" : bestLabel}
          tag={listLoading ? "…" : bestConfText}
        />
      </div>

      {listError && <div style={{ color: "red", marginTop: 10 }}>{listError}</div>}

      <div className={styles.signOutRow}>
        <button type="button" className={styles.signOutButton}>
          ⟶ Sign Out
        </button>
      </div>
    </div>
  );
};

export default ProfilePage;
