import uuid
from typing import Any, List

from fastapi import APIRouter, UploadFile, File, Depends, BackgroundTasks, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import desc

from app.core.constants import ALLOWED_EXTENSIONS
from app.db.session import get_db
from app.models.analysis import Analysis
from app.schemas.analysis import AnalysisResponse
from app.services.analysis_service import analysis_service
from app.services.tasks import run_ml_task
from app.services.s3 import s3_client 
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter()

@router.post("/", response_model=AnalysisResponse, status_code=201)
async def create_analysis(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AnalysisResponse:
    """
    Загружает файл и запускает анализ. 
    Доступно только авторизованным пользователям.
    """
    filename = file.filename.lower()
    ext = filename.split(".")[-1] if "." in filename else ""
    
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400, 
            detail=f"Unsupported file format. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    analysis = await analysis_service.create_new_analysis(db, current_user.id, file)

    background_tasks.add_task(run_ml_task, analysis.id)

    return analysis

@router.get("/{analysis_id}", response_model=AnalysisResponse)
async def get_analysis(
    analysis_id: uuid.UUID, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    """
    Получает результат анализа.
    """
    analysis = await analysis_service.get_by_id(db, analysis_id)
    
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")
    
    if analysis.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    signed_url = await s3_client.get_presigned_url(analysis.media_url)
    
    response = AnalysisResponse.model_validate(analysis)
    response.download_url = signed_url

    return response

@router.get("/", response_model=List[AnalysisResponse])
async def read_analyses(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    """
    Получить список анализов текущего пользователя.
    Сортировка от новых к старым.
    """
    stmt = (
        select(Analysis)
        .where(Analysis.user_id == current_user.id)
        .order_by(desc(Analysis.created_at)) # Сначала новые
        .offset(skip)
        .limit(limit)
    )
    result = await db.execute(stmt)
    analyses = result.scalars().all()
    
    return analyses