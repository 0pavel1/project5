import { useEffect, useState } from "react";
import styles from "./CaptchaModal.module.css";

type Props = {
    open: boolean;
    onClose: () => void;
    onSuccess: () => void;
};

const CaptchaModal: React.FC<Props> = ({ open, onClose, onSuccess }) => {
    const [a, setA] = useState(0);
    const [b, setB] = useState(0);
    const [answer, setAnswer] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (open) {
            const x = Math.floor(Math.random() * 8) + 1;
            const y = Math.floor(Math.random() * 8) + 1;
            setA(x);
            setB(y);
            setAnswer("");
            setError("");
        }
    }, [open]);

    if (!open) return null;

    const handleSubmit = () => {
        if (parseInt(answer) === a + b) {
            onSuccess();
        } else {
            setError("Неправильный ответ. Попробуйте ещё раз.");
        }
    };

    return (
        <div className={styles.overlay}>
            <div className={styles.modal}>
                <h3>Подтвердите, что вы не робот</h3>
                <p>Сколько будет {a} + {b}?</p>

                <input
                    type="number"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    className={styles.input}
                    placeholder="Ваш ответ"
                />

                {error && <div className={styles.error}>{error}</div>}

                <div className={styles.buttons}>
                    <button onClick={onClose}>Отмена</button>
                    <button onClick={handleSubmit} className={styles.ok}>Подтвердить</button>
                </div>
            </div>
        </div>
    );
};

export default CaptchaModal;
