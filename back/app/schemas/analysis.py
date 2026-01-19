from pydantic import BaseModel, UUID4
from datetime import datetime
from typing import Optional

class AnalysisBase(BaseModel):
    pass

# Схема для возврата данных фронту
class AnalysisResponse(BaseModel):
    id: UUID4
    status: str
    created_at: datetime
    label: Optional[str] = None
    confidence: Optional[float] = None
    keypoints_count: Optional[int] = 0
    download_url: Optional[str] = None

    class Config:
        from_attributes = True