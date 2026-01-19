import uuid
import logging
from typing import Optional
from fastapi import UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import ALLOWED_EXTENSIONS
from app.models.analysis import Analysis, AnalysisStatus
from app.services.s3 import s3_client
from app.services.ml_service import ml_service

logger = logging.getLogger("app.services")

class AnalysisService:
    """
    Сервис для управления жизненным циклом анализа поз.
    Инкапсулирует бизнес-логику, изолируя её от API эндпоинтов.
    """

    async def create_new_analysis(
        self,
        db: AsyncSession,
        user_id: uuid.UUID,
        file: UploadFile
    ) -> Analysis:
        """
        Создает новую запись анализа, загружает файл в хранилище
        и инициализирует фоновую задачу.

        Args:
            db: Сессия базы данных.
            user_id: ID пользователя, инициировавшего запрос.
            file: Объект файла от FastAPI.

        Returns:
            Analysis: Созданный объект модели анализа.
        """
        ext = file.filename.split(".")[-1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            pass
        # 1. Загрузка в MinIO
        s3_key = await s3_client.upload_file(file, user_id)

        # 2. Запись в БД
        new_analysis = Analysis(
            user_id=user_id,
            media_url=s3_key,
            status=AnalysisStatus.PENDING
        )
        db.add(new_analysis)
        await db.commit()
        await db.refresh(new_analysis)

        logger.info(f"Analysis {new_analysis.id} initialized for user {user_id}")
        return new_analysis

    async def get_by_id(self, db: AsyncSession, analysis_id: uuid.UUID) -> Optional[Analysis]:
        """
        Получает запись анализа по ID.

        Args:
            db: Сессия базы данных.
            analysis_id: UUID анализа.

        Returns:
            Optional[Analysis]: Объект анализа или None.
        """
        return await db.get(Analysis, analysis_id)

analysis_service = AnalysisService()
