import os
import uuid
import logging
import tempfile
import aioboto3
from app.core.config import settings
from app.db.session import AsyncSessionLocal
from app.models.analysis import Analysis, AnalysisStatus
from app.services.ml_service import ml_service
from app.services.video_processor import video_processor

logger = logging.getLogger("app.tasks")

async def run_ml_task(analysis_id: uuid.UUID) -> None:
    """
    Фоновая задача: скачивание из S3 -> инференс ML -> обновление БД.
    """
    async with AsyncSessionLocal() as session:
        analysis = await session.get(Analysis, analysis_id)
        if not analysis:
            return

        analysis.status = AnalysisStatus.PROCESSING
        await session.commit()

        temp_input_path = None
        temp_output_video_path = None
        temp_skeleton_path = None

        try:
            # 1. Скачиваем (функция локальная, внизу файла)
            temp_input_path = await _download_from_s3(analysis.media_url)
            file_ext = analysis.media_url.split(".")[-1].lower()

            if file_ext in ["mp4", "mov", "avi", "mkv"]:
                logger.info(f"Processing video {analysis_id}...")

                video_fd, temp_output_video_path = tempfile.mkstemp(suffix=".mp4")
                os.close(video_fd)

                skeleton_fd, temp_skeleton_path = tempfile.mkstemp(suffix=".skeleton")
                os.close(skeleton_fd)

                # Обработка видео (MediaPipe)
                video_processor.process_video(
                    temp_input_path,
                    temp_output_video_path,
                    temp_skeleton_path
                )

                logger.info("Uploading processed video with skeleton overlay...")

                new_object_name = analysis.media_url.replace(f".{file_ext}", "_processed.mp4")

                # ИСПОЛЬЗУЕМ ЛОКАЛЬНУЮ ФУНКЦИЮ (она создает новую сессию)
                await _upload_to_s3(temp_output_video_path, new_object_name)

                # Обновляем ссылку в базе
                analysis.media_url = new_object_name
                final_skeleton_path = temp_skeleton_path

            elif file_ext == "skeleton":
                final_skeleton_path = temp_input_path
            else:
                raise ValueError("Unsupported format for processing")

            # 2. Инференс ML
            result = ml_service.predict(final_skeleton_path)

            # 3. Сохранение
            analysis.label = result["label"]
            analysis.confidence = result["confidence"]
            analysis.keypoints_count = result["keypoints_count"]
            analysis.status = AnalysisStatus.COMPLETED

            logger.info(f"Task {analysis_id} finished successfully.")

        except Exception as e:
            logger.error(f"Processing failed for {analysis_id}: {str(e)}", exc_info=True)
            analysis.status = AnalysisStatus.FAILED
            analysis.error_message = str(e)

        finally:
            # Чистим временные файлы
            for p in [temp_input_path, temp_output_video_path, temp_skeleton_path]:
                if p and os.path.exists(p):
                    try:
                        os.remove(p)
                    except:
                        pass

            await session.commit()

# --- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ---
# Они создают сессию внутри себя, что гарантирует работу в любом потоке

async def _download_from_s3(object_name: str) -> str:
    session = aioboto3.Session()
    config = {
        "endpoint_url": settings.MINIO_ENDPOINT,
        "aws_access_key_id": settings.MINIO_ROOT_USER,
        "aws_secret_access_key": settings.MINIO_ROOT_PASSWORD,
        "use_ssl": False,
    }
    ext = object_name.split(".")[-1] if "." in object_name else "bin"

    with tempfile.NamedTemporaryFile(delete=False, suffix=f".{ext}") as tmp:
        temp_path = tmp.name

    async with session.client("s3", **config) as s3:
        await s3.download_file(settings.MINIO_BUCKET_NAME, object_name, temp_path)
    return temp_path

async def _upload_to_s3(local_path: str, object_name: str) -> None:
    session = aioboto3.Session()
    config = {
        "endpoint_url": settings.MINIO_ENDPOINT,
        "aws_access_key_id": settings.MINIO_ROOT_USER,
        "aws_secret_access_key": settings.MINIO_ROOT_PASSWORD,
        "use_ssl": False,
    }
    async with session.client("s3", **config) as s3:
        with open(local_path, "rb") as f:
            await s3.upload_fileobj(f, settings.MINIO_BUCKET_NAME, object_name)
