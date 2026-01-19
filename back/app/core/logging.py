import logging
import sys
from app.core.config import settings

# Формат логов: Время | Уровень | Файл:Строка | Сообщение
LOG_FORMAT = "%(asctime)s | %(levelname)-8s | %(name)s:%(lineno)d | %(message)s"

LOGGING_CONFIG = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "standard": {
            "format": LOG_FORMAT,
            "datefmt": "%Y-%m-%d %H:%M:%S",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "standard",
            "stream": sys.stdout, # Вывод в stdout (стандарт для Docker/K8s)
        },
    },
    "loggers": {
        # Логгер нашего приложения
        "app": {
            "handlers": ["console"],
            "level": settings.LOG_LEVEL,
            "propagate": False,
        },
        # Логгер FastAPI / Uvicorn (запросы)
        "uvicorn.access": {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
        "uvicorn.error": {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
        # Логгер SQLAlchemy (SQL запросы)
        # Если включить DEBUG, будет видно каждый SQL запрос
        "sqlalchemy.engine": {
            "handlers": ["console"],
            "level": "WARN" if settings.LOG_LEVEL != "DEBUG" else "INFO", 
            "propagate": False,
        },
    },
    # Корневой логгер (на всякий случай)
    "root": {
        "handlers": ["console"],
        "level": settings.LOG_LEVEL,
    },
}

def setup_logging():
    """Применяет конфигурацию"""
    logging.config.dictConfig(LOGGING_CONFIG)