// src/pages/Home/HomePage.tsx
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import UploadCard from "../../components/UploadCard/UploadCard";
import { useAnalysis } from "../../context/AnalysisContext";
import { createAnalysis, getAnalysis, type AnalysisResponse } from "../../api/analysis";
import styles from "./HomePage.module.css";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Нормализация статуса (бек может присылать COMPLETED/PROCESSING/PENDING и т.п.)
const normStatus = (s?: string | null) => (s ?? "").trim().toLowerCase();

const HomePage = () => {
  const navigate = useNavigate();

  // новый контекст (без addAnalysis)
  const { analyses, loading: listLoading, error: listError, refreshAnalyses, upsertFromApi } =
    useAnalysis();

  const token = localStorage.getItem("pose_access_token");
  const isAuthed = !!token;

  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [fileForAnalysis, setFileForAnalysis] = useState<File | null>(null);

  // текущий анализ (последний созданный/обновлённый)
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // captcha
  const [captchaOpen, setCaptchaOpen] = useState(false);
  const [captchaA, setCaptchaA] = useState(0);
  const [captchaB, setCaptchaB] = useState(0);
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [captchaError, setCaptchaError] = useState("");
  const [tempFile, setTempFile] = useState<File | null>(null);

  // modal with result
  const [resultOpen, setResultOpen] = useState(false);

  const openNewCaptcha = () => {
    const a = Math.floor(Math.random() * 8) + 1;
    const b = Math.floor(Math.random() * 8) + 1;
    setCaptchaA(a);
    setCaptchaB(b);
    setCaptchaAnswer("");
    setCaptchaError("");
    setCaptchaOpen(true);
  };

  const handleFileSelected = (file: File) => {
    setError(null);

    if (!isAuthed) {
      navigate("/auth/sign-in");
      return;
    }

    setSelectedFileName(file.name);
    setTempFile(file);
    openNewCaptcha();
  };

  const handleCaptchaConfirm = () => {
    if (parseInt(captchaAnswer, 10) === captchaA + captchaB) {
      setFileForAnalysis(tempFile);
      setTempFile(null);
      setCaptchaOpen(false);
      setCaptchaError("");
    } else {
      setCaptchaError("Неправильный ответ. Попробуйте ещё раз.");
    }
  };

  const handleCaptchaCancel = () => {
    setCaptchaOpen(false);
    setTempFile(null);
    setFileForAnalysis(null);
    setSelectedFileName(null);
    setCaptchaAnswer("");
    setCaptchaError("");
  };

  const handleRunAnalysis = async () => {
    if (!fileForAnalysis || isAnalyzing) return;

    setIsAnalyzing(true);
    setError(null);
    setAnalysis(null);

    try {
      // 1) upload -> backend -> MinIO (+ создаётся запись анализа)
      const created = await createAnalysis(fileForAnalysis);
      setAnalysis(created);
      upsertFromApi(created);

      // 2) polling until completed/failed (с нормализацией статуса)
      let last = created;
      const maxTries = 25;

      for (let i = 0; i < maxTries; i++) {
        const st = normStatus(last.status);

        // считаем processing/pending/queued/running как "ещё не готово"
        if (st === "completed" || st === "failed") break;

        await sleep(1200);
        last = await getAnalysis(created.id);
        setAnalysis(last);
        upsertFromApi(last);
      }

      const lastSt = normStatus(last.status);
      if (lastSt !== "completed") {
        throw new Error(
          lastSt === "failed"
            ? "Анализ завершился с ошибкой"
            : "Анализ не успел завершиться (попробуй ещё раз)"
        );
      }

      // 3) подтянуть список с бэка (на всякий)
      await refreshAnalyses();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка анализа");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const canRun = !!fileForAnalysis && !isAnalyzing;

  const st = normStatus(analysis?.status);
  const statusText =
    st === "processing" || st === "pending" || st === "queued" || st === "running"
      ? "Обрабатывается…"
      : st === "completed"
      ? "Готово"
      : st === "failed"
      ? "Ошибка"
      : analysis?.status
      ? analysis.status
      : null;

  // ссылка на файл (сейчас это, скорее всего, исходник из MinIO; если появится result_url — можно будет приоритезировать его)
  const downloadUrl = analysis?.download_url ?? null;

  const isImage = fileForAnalysis?.type?.startsWith("image/");
  const isVideo = fileForAnalysis?.type?.startsWith("video/");

  const latestFromList = useMemo(() => {
    if (!analyses.length) return null;
    return analyses[0];
  }, [analyses]);

  return (
    <div className={styles.wrapper}>
      <section className={styles.hero}>
        <div className={styles.heroTitleRow}>
          <div className={styles.logoCircle} />
          <div>
            <div className={styles.heroTitle}>Pose Recognition</div>
            <div className={styles.heroSubtitle}>
              Upload media for skeleton-based analysis (backend + MinIO).
            </div>
          </div>
        </div>
      </section>

      <section className={styles.layout}>
        <div className={styles.actions}>
          <UploadCard onFileSelected={handleFileSelected} />

          <div className={styles.footerButtons}>
            <button
              type="button"
              className={
                canRun
                  ? `${styles.resultButton} ${styles.resultButtonActive}`
                  : styles.resultButton
              }
              disabled={!canRun}
              onClick={handleRunAnalysis}
            >
              {isAnalyzing ? "⏳ Анализ…" : "▶ Итог"}
            </button>
          </div>

          <div className={styles.resultInfo}>
            {!isAuthed ? (
              <span>
                Ты не авторизован. Перейди в <b>Sign In</b>, чтобы отправлять файлы.
              </span>
            ) : selectedFileName ? (
              <span>Файл: «{selectedFileName}». После капчи нажми «Итог».</span>
            ) : (
              <span>Сначала загрузите файл с изображением или видео.</span>
            )}

            {statusText && (
              <div className={styles.statusRow}>
                Статус: <b>{statusText}</b>
              </div>
            )}

            {analysis?.id && (
              <div className={styles.analysisIdRow}>
                <span>analysis_id: {analysis.id}</span>
                <button
                  type="button"
                  className={styles.linkButton}
                  onClick={() => setResultOpen(true)}
                >
                  Открыть результат
                </button>
              </div>
            )}

            {(error || listError) && <div className={styles.errorText}>{error ?? listError}</div>}

            {listLoading && <div className={styles.loadingText}>Загружаю историю…</div>}
          </div>
        </div>

        <aside className={styles.summaryCard}>
          <div className={styles.summaryTitle}>Как это работает</div>
          <ul className={styles.summaryList}>
            <li>файл отправляется в backend;</li>
            <li>backend сохраняет файл в MinIO;</li>
            <li>создаётся запись анализа и стартует обработка;</li>
            <li>мы поллим статус до completed/failed;</li>
            <li>результат можно открыть в модалке.</li>
          </ul>

          {latestFromList && (
            <div className={styles.miniHint}>
              Последний анализ в истории: <b>{latestFromList.label ?? "—"}</b>
            </div>
          )}
        </aside>
      </section>

      {analysis && (
        <section
          className={`${styles.resultPanel} ${styles.clickable}`}
          onClick={() => setResultOpen(true)}
        >
          <div className={styles.resultHeader}>
            <div>
              <div className={styles.resultTag}>Последний анализ</div>
              <div className={styles.resultLabel}>{analysis.label ?? "…"}</div>
            </div>
          </div>

          <div className={styles.resultMetricRow}>
            <div>
              <div className={styles.resultMetricLabel}>Оценка уверенности</div>
              <div className={styles.resultMetricValue}>
                {analysis.confidence == null ? "…" : `${(analysis.confidence * 100).toFixed(1)}%`}
              </div>
            </div>
            <div>
              <div className={styles.resultMetricLabel}>Keypoints</div>
              <div className={styles.resultMetricValue}>
                {analysis.keypoints_count == null ? "…" : analysis.keypoints_count}
              </div>
            </div>
          </div>
        </section>
      )}

      {captchaOpen && (
        <div className={styles.captchaOverlay} onClick={handleCaptchaCancel}>
          <div className={styles.captchaModal} onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.captchaTitle}>Подтвердите, что вы не робот</h3>
            <p className={styles.captchaText}>
              Сколько будет {captchaA} + {captchaB}?
            </p>

            <input
              type="number"
              value={captchaAnswer}
              onChange={(e) => setCaptchaAnswer(e.target.value)}
              placeholder="Ваш ответ"
              className={styles.captchaInput}
            />

            {captchaError && <div className={styles.captchaError}>{captchaError}</div>}

            <div className={styles.captchaButtons}>
              <button
                type="button"
                className={styles.captchaBtnCancel}
                onClick={handleCaptchaCancel}
              >
                Отмена
              </button>
              <button
                type="button"
                className={styles.captchaBtnSubmit}
                onClick={handleCaptchaConfirm}
              >
                Подтвердить
              </button>
            </div>
          </div>
        </div>
      )}

      {resultOpen && (
        <div className={styles.captchaOverlay} onClick={() => setResultOpen(false)}>
          <div className={styles.captchaModal} onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.captchaTitle}>Результат анализа</h3>

            {!downloadUrl ? (
              <p className={styles.captchaText}>Ссылка на файл ещё не готова.</p>
            ) : isImage ? (
              <img className={styles.modalMedia} src={downloadUrl} alt="analysis result" />
            ) : isVideo ? (
              <video className={styles.modalMedia} src={downloadUrl} controls />
            ) : (
              <p className={styles.captchaText}>Формат файла не распознан. Открой ссылку ниже.</p>
            )}

            {downloadUrl && (
              <div className={styles.modalLinkWrap}>
                <a className={styles.modalLink} href={downloadUrl} target="_blank" rel="noreferrer">
                  Открыть файл в новой вкладке
                </a>
              </div>
            )}

            <div className={styles.captchaButtons}>
              <button
                type="button"
                className={styles.captchaBtnSubmit}
                onClick={() => setResultOpen(false)}
              >
                Закрыть
              </button>
            </div>

            <p className={styles.modalHint}>
              Сейчас показывается файл из MinIO (то, что ты загрузил). Чтобы показывать “обработанную”
              картинку (скелет/разметка), бэк должен сохранять результат модели отдельно и отдавать ссылку
              (например result_url).
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default HomePage;
