import cv2
import numpy as np
import mediapipe as mp
import logging

logger = logging.getLogger("app.ml.mediapipe")

mp_pose = mp.solutions.pose
MP = mp_pose.PoseLandmark

class PoseExtractor:
    def __init__(self):
        self.pose = mp_pose.Pose(
            static_image_mode=False,
            model_complexity=1,
            enable_segmentation=False,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )

    def mediapipe_to_ntu_frame(self, frame33):
        ntu = np.zeros((25, 3), dtype=np.float32)
        p = frame33

        def avg(a, b):
            return (a + b) / 2.0

        # Вспомогательная функция для извлечения координат
        def get_coords(landmark):
            return np.array([landmark.x, landmark.y, landmark.z], dtype=np.float32)

        # Массив numpy векторов для удобства математики
        vecs = [get_coords(lm) for lm in p]

        # 0 SpineBase = (Left Hip + Right Hip)/2
        ntu[0] = avg(vecs[MP.LEFT_HIP.value], vecs[MP.RIGHT_HIP.value])

        # 12 HipLeft, 16 HipRight
        ntu[12] = vecs[MP.LEFT_HIP.value]
        ntu[16] = vecs[MP.RIGHT_HIP.value]

        # 20 SpineShoulder
        ntu[20] = avg(vecs[MP.LEFT_SHOULDER.value], vecs[MP.RIGHT_SHOULDER.value])

        # 1 SpineMid
        ntu[1] = avg(ntu[0], ntu[20])

        # 2 Neck
        ntu[2] = ntu[20]

        # 3 Head
        ntu[3] = vecs[MP.NOSE.value]

        # Shoulders 4, 8
        ntu[4] = vecs[MP.LEFT_SHOULDER.value]
        ntu[8] = vecs[MP.RIGHT_SHOULDER.value]

        # Elbows 5, 9
        ntu[5] = vecs[MP.LEFT_ELBOW.value]
        ntu[9] = vecs[MP.RIGHT_ELBOW.value]

        # Wrists 6, 10
        ntu[6] = vecs[MP.LEFT_WRIST.value]
        ntu[10] = vecs[MP.RIGHT_WRIST.value]

        # Hands 7, 11
        ntu[7] = (vecs[MP.LEFT_WRIST.value] + vecs[MP.LEFT_INDEX.value] + vecs[MP.LEFT_PINKY.value]) / 3.0
        ntu[11] = (vecs[MP.RIGHT_WRIST.value] + vecs[MP.RIGHT_INDEX.value] + vecs[MP.RIGHT_PINKY.value]) / 3.0

        # Knees 13, 17
        ntu[13] = vecs[MP.LEFT_KNEE.value]
        ntu[17] = vecs[MP.RIGHT_KNEE.value]

        # Ankles 14, 18
        ntu[14] = vecs[MP.LEFT_ANKLE.value]
        ntu[18] = vecs[MP.RIGHT_ANKLE.value]

        # Feet 15, 19
        ntu[15] = vecs[MP.LEFT_FOOT_INDEX.value]
        ntu[19] = vecs[MP.RIGHT_FOOT_INDEX.value]

        # Fingers 21-24
        ntu[21] = vecs[MP.LEFT_INDEX.value]
        ntu[22] = vecs[MP.LEFT_THUMB.value]
        ntu[23] = vecs[MP.RIGHT_INDEX.value]
        ntu[24] = vecs[MP.RIGHT_THUMB.value]

        return ntu

    def convert_mediapipe_to_ntu(self, all_keypoints):
        T = len(all_keypoints)
        # 25 суставов, 3 координаты (x,y,z)
        out = np.zeros((T, 25, 3), dtype=np.float32)
        for t in range(T):
            if all_keypoints[t] is not None:
                out[t] = self.mediapipe_to_ntu_frame(all_keypoints[t])
            # Иначе оставляем нули
        return out

    def process_video(self, input_path, output_path):
        cap = cv2.VideoCapture(input_path)
        if not cap.isOpened():
            raise RuntimeError(f"Cannot open video: {input_path}")

        # Настройка записи видео
        fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
        w  = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        h  = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

        # Используем 'mp4v' (работает почти везде локально)
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        out = cv2.VideoWriter(output_path, fourcc, fps, (w, h))

        all_landmarks_raw = []

        logger.info(f"Processing video: {input_path} -> {output_path}")

        while True:
            ret, frame = cap.read()
            if not ret:
                break

            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            results = self.pose.process(rgb)

            if results.pose_landmarks:
                # Сохраняем сырые данные для конвертации
                all_landmarks_raw.append(results.pose_landmarks.landmark)

                # Рисуем на кадре
                mp.solutions.drawing_utils.draw_landmarks(
                    frame,
                    results.pose_landmarks,
                    mp_pose.POSE_CONNECTIONS,
                    mp.solutions.drawing_styles.get_default_pose_landmarks_style()
                )
            else:
                all_landmarks_raw.append(None)

            out.write(frame)

        cap.release()
        out.release()

        # Конвертируем в NTU формат для ML модели
        keypoints_ntu = self.convert_mediapipe_to_ntu(all_landmarks_raw)
        return keypoints_ntu
