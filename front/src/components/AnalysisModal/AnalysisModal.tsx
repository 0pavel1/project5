import { useEffect } from "react";
import styles from "./AnalysisModal.module.css";

type Props = {
  open: boolean;
  onClose: () => void;
  title?: string;
  imageUrl?: string | null;
  loading?: boolean;
  error?: string | null;
};

export default function AnalysisModal({
  open,
  onClose,
  title = "Результат анализа",
  imageUrl,
  loading = false,
  error = null,
}: Props) {
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const showImage = !loading && !error && !!imageUrl;

  return (
    <div
      className={styles.backdrop}
      onMouseDown={onClose}
      role="presentation"
    >
      <div
        className={styles.modal}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="analysis-modal-title"
      >
        <div className={styles.header}>
          <h2 id="analysis-modal-title" className={styles.title}>
            {title}
          </h2>

          <button className={styles.iconClose} onClick={onClose} type="button" aria-label="Закрыть">
            ✕
          </button>
        </div>

        <div className={styles.body}>
          {loading && <p className={styles.info}>Загрузка...</p>}
          {error && <p className={styles.error}>Ошибка: {error}</p>}

          {!loading && !error && !imageUrl && (
            <p className={styles.info}>Ссылка на изображение не пришла.</p>
          )}

          {showImage && (
            <img className={styles.image} src={imageUrl as string} alt="analysis result" />
          )}

          {!loading && !error && imageUrl && (
            <a className={styles.link} href={imageUrl} target="_blank" rel="noreferrer">
              Открыть файл в новой вкладке
            </a>
          )}
        </div>

        <div className={styles.footer}>
          <button className={styles.closeBtn} onClick={onClose} type="button">
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
}
