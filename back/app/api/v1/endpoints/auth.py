from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.services.auth_service import auth_service
from app.schemas.user import UserCreate, UserResponse
from app.schemas.token import Token
from app.models.user import User
from app.api.deps import get_current_user

router = APIRouter()

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(
    user_in: UserCreate,
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Регистрация нового пользователя.
    """
    user = await auth_service.register_user(db, user_in)
    return user

@router.post("/login", response_model=Token)
async def login(
    db: AsyncSession = Depends(get_db),
    form_data: OAuth2PasswordRequestForm = Depends()
) -> Any:
    """
    Получение OAuth2 токена (Login).
    Swagger отправляет username и password в виде формы.
    Мы используем username как email.
    """
    user = await auth_service.authenticate_user(
        db, 
        email=form_data.username, # В поле username лежит email
        password=form_data.password
    )
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    return auth_service.create_token_for_user(user)

@router.get("/me", response_model=UserResponse)
async def read_users_me(
    current_user: User = Depends(get_current_user),
) -> Any:
    """
    Получить данные текущего пользователя.
    """
    return current_user

@router.post("/logout")
async def logout(
    current_user: User = Depends(get_current_user) 
) -> Any:
    """
    Выход из системы.
    Примечание: В архитектуре JWT сервер не хранит сессию.
    Фронтенд должен удалить токен из localStorage при получении ответа 200.
    """

    return {"message": "Successfully logged out"}