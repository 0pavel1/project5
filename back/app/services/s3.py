from __future__ import annotations

import uuid
from pathlib import Path
from datetime import datetime, timezone

import aioboto3
from botocore.client import Config
from fastapi import UploadFile

from app.core.config import settings

class S3Client:
    def __init__(self) -> None:
        self._bucket = settings.MINIO_BUCKET_NAME

        # Параметры подключения
        self._internal_endpoint = settings.MINIO_ENDPOINT
        self._public_endpoint = "http://95.131.149.248:8067"

        self._root_user = settings.MINIO_ROOT_USER
        self._root_password = settings.MINIO_ROOT_PASSWORD

        # Настройка подписи S3v4 (критично для MinIO)
        self._config = Config(signature_version="s3v4", s3={"addressing_style": "path"})
        self._region = "us-east-1"

        # Создаем единую сессию для всех методов
        self.session = aioboto3.Session()

    def _get_client_kwargs(self, endpoint_url: str):
        """Вспомогательный метод для получения параметров клиента"""
        return {
            "service_name": "s3",
            "endpoint_url": endpoint_url,
            "aws_access_key_id": self._root_user,
            "aws_secret_access_key": self._root_password,
            "region_name": self._region,
            "config": self._config,
        }

    async def upload_file(self, file: UploadFile, user_id: uuid.UUID) -> str:
        """Загрузка файла через API"""
        suffix = Path(file.filename or "").suffix or ".bin"
        now = datetime.now(timezone.utc)
        key = f"users/{user_id}/{now.year}/{now.month}/{uuid.uuid4().hex}{suffix}"

        data = await file.read()
        async with self.session.client(**self._get_client_kwargs(self._internal_endpoint)) as s3:
            await s3.put_object(
                Bucket=self._bucket,
                Key=key,
                Body=data,
                ContentType=file.content_type or "application/octet-stream",
            )
        return key

    async def upload_local_file(self, file_path: str, object_name: str):
        """Загрузка локального файла (из фоновых задач)"""
        async with self.session.client(**self._get_client_kwargs(self._internal_endpoint)) as s3:
            with open(file_path, "rb") as f:
                await s3.upload_fileobj(f, self._bucket, object_name)

    async def get_presigned_url(self, key: str, expires_seconds: int = 3600) -> str:
        """Генерирует URL для браузера с подменой на белый IP"""
        async with self.session.client(**self._get_client_kwargs(self._internal_endpoint)) as s3:
            url = await s3.generate_presigned_url(
                'get_object',
                Params={'Bucket': self._bucket, 'Key': key},
                ExpiresIn=expires_seconds
            )

        internal_prefix = f"{self._internal_endpoint}/{self._bucket}"
        public_prefix = f"{self._public_endpoint}/{self._bucket}"

        return url.replace(internal_prefix, public_prefix)

s3_client = S3Client()
