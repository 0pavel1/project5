import numpy as np
import logging
from app.ml_engine.mediapipe.processor import PoseExtractor

logger = logging.getLogger("app.services.video")

class VideoProcessor:
    def __init__(self):
        self.extractor = PoseExtractor()

    def process_video(self, input_video_path: str, output_video_path: str, output_skeleton_path: str):
        """
        1. Обрабатывает видео, рисует скелет, сохраняет новое видео.
        2. Возвращает numpy массив скелета.
        3. Сохраняет этот массив в .skeleton файл для ML модели.
        """
        # Запускаем MediaPipe (рисуем видео + получаем координаты)
        ntu_data = self.extractor.process_video(input_video_path, output_video_path)

        # Сохраняем .skeleton файл (текстовый формат NTU)
        self._save_as_ntu_format(ntu_data, output_skeleton_path)

        return output_skeleton_path

    def _save_as_ntu_format(self, frames_data, output_path):
        """
        Запись данных в текстовый формат NTU .skeleton
        frames_data: [T, 25, 3]
        """
        num_frames = len(frames_data)
        with open(output_path, "w") as f:
            f.write(f"{num_frames}\n") # Кол-во кадров
            for frame in frames_data:
                f.write("1\n") # 1 тело
                f.write("0 0 0 0 0 0 0 0 0 0\n") # Мета-инфо
                f.write("25\n") # 25 суставов
                for joint in frame:
                    # x y z depth ... (NTU требует X Y Z)
                    f.write(f"{joint[0]:.4f} {joint[1]:.4f} {joint[2]:.4f} 0 0 0 0\n")

video_processor = VideoProcessor()
