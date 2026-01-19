from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase
from app.core.config import settings

# Создаем движок
engine = create_async_engine(settings.DATABASE_URL, echo=True) # echo=True покажет SQL запросы в консоли

# Фабрика сессий
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False
)

# Базовый класс для всех моделей
class Base(DeclarativeBase):
    pass

# Функция для получения сессии (Dependency Injection для FastAPI)
async def get_db():
    async with AsyncSessionLocal() as session:
        yield session