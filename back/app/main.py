import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.core.config import settings
from app.core.logging import setup_logging
from app.api.router import api_router
from app.services.ml_service import ml_service
from app.db.session import engine

@asynccontextmanager
async def lifespan(app: FastAPI):
    setup_logging()
    logger = logging.getLogger("app")
    logger.info("🚀 Starting application...")
    logger.info(f"🔧 Log level: {settings.LOG_LEVEL}")

    try:
        ml_service.load_model()
    except Exception as e:
        logger.error(f"Failed to load ML model: {e}")

    yield

    logger.info("⛔ Application shutdown")

    await engine.dispose()
app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    lifespan=lifespan
)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger = logging.getLogger("app.global_error")
    logger.error(f"Global error occurred: {exc}", exc_info=True)

    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal Server Error",
            "message": "Something went wrong on our side. Please try again later."
        },
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8067",
        "http://127.0.0.1:8067",
        "http://localhost",
        "http://127.0.0.1",
        "http://95.131.149.248:8067"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")



@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "app": settings.PROJECT_NAME,
        "mode": "dev"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
