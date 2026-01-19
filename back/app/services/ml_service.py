import os
import shutil
import tempfile
import logging
from fastapi import UploadFile
import numpy as np
from app.ml_engine.skeleton_ml.recognizer import SkeletonActionRecognizer
from app.ml_engine.skeleton_ml.ntu_parser import read_skeleton_file
from app.core.constants import NTU_LABELS

logger = logging.getLogger("app.services.ml")

class MLService:
    def __init__(self):
        self.model = None
        self.model_path = "app/ml_engine/models/rf_ntu60.joblib"

    def load_model(self):
        """Загружает модель в память. Вызывается при старте."""
        if not os.path.exists(self.model_path):
            logger.error(f"Model file not found at {self.model_path}")
            raise FileNotFoundError("ML Model file missing")
        
        logger.info(f"Loading ML model from {self.model_path}...")
        self.model = SkeletonActionRecognizer.load(self.model_path)
        logger.info("ML Model loaded successfully.")

    def predict(self, file_path: str):
        if not self.model:
            raise RuntimeError("Model not loaded")

        try:
            # frames shape: [Frames, Persons, Joints, 3]
            frames = read_skeleton_file(file_path)
            if frames.shape[0] > 0:
                first_body = frames[0, 0] 
                valid_joints = np.sum(np.abs(first_body), axis=1) > 0
                k_count = int(np.sum(valid_joints))
            else:
                k_count = 0

            prediction = self.model.predict_with_proba(frames)
            label_text = NTU_LABELS.get(prediction.label, "Unknown")
            
            return {
                "label": label_text,
                "confidence": prediction.proba,
                "keypoints_count": k_count  # <--- Возвращаем количество
            }
            
        except Exception as e:
            logger.error(f"Error during inference: {e}")
            raise e

# Создаем глобальный инстанс
ml_service = MLService()