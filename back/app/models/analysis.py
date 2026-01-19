from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Enum as SqEnum, JSON, Text, Index
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.session import Base
import uuid
from sqlalchemy.dialects.postgresql import UUID
import enum

# Статусы задачи
class AnalysisStatus(str, enum.Enum):
    PENDING = "PENDING"       # В очереди
    PROCESSING = "PROCESSING" # ML работает
    COMPLETED = "COMPLETED"   # Готово
    FAILED = "FAILED"         # Ошибка

class Analysis(Base):
    __tablename__ = "analyses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    
    # Ссылка на файл в MinIO
    media_url = Column(String, nullable=False)
    
    # Поля для асинхронной работы
    status = Column(SqEnum(AnalysisStatus), default=AnalysisStatus.PENDING, nullable=False)
    error_message = Column(Text, nullable=True)

    # Результаты ML (могут быть пустыми, пока статус != COMPLETED)
    label = Column(String, nullable=True)       # Например "Walking"
    confidence = Column(Float, nullable=True)   # Например 0.95
    keypoints_count = Column(Integer, nullable=True)
    
    # JSON поле на случай, если ML вернет сложную структуру (графики, таймкоды и т.д.)
    meta_data = Column(JSON, nullable=True) 

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        Index('ix_analyses_user_created_at', 'user_id', 'created_at'),
    )

    user = relationship("User", back_populates="analyses")