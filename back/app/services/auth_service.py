from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from fastapi import HTTPException

from app.models.user import User
from app.schemas.user import UserCreate
from app.core.security import get_password_hash, verify_password, create_access_token
from app.schemas.token import Token

class AuthService:
    async def register_user(self, db: AsyncSession, user_in: UserCreate) -> User:
        """Регистрация нового пользователя."""
        # 1. Проверяем, есть ли такой email
        stmt = select(User).where(User.email == user_in.email)
        result = await db.execute(stmt)
        existing_user = result.scalar_one_or_none()
        
        if existing_user:
            raise HTTPException(
                status_code=400,
                detail="User with this email already exists"
            )

        # 2. Создаем юзера с хэшированным паролем
        db_user = User(
    email=user_in.email,
    password_hash=get_password_hash(user_in.password),
    name=user_in.name,
    surname=user_in.surname,
    )

        
        db.add(db_user)
        await db.commit()
        await db.refresh(db_user)
        return db_user

    async def authenticate_user(self, db: AsyncSession, email: str, password: str) -> Optional[User]:
        """Проверка логина и пароля."""
        stmt = select(User).where(User.email == email)
        result = await db.execute(stmt)
        user = result.scalar_one_or_none()

        if not user:
            return None
        if not verify_password(password, user.password_hash):
            return None
        
        return user

    def create_token_for_user(self, user: User) -> Token:
        """Генерация токена для пользователя."""
        access_token = create_access_token(subject=user.id)
        return Token(access_token=access_token, token_type="bearer")

auth_service = AuthService()