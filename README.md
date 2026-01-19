### Backend
*   **Framework**: FastAPI (Python 3.12+)
*   **Database**: PostgreSQL + SQLAlchemy 2.0 (Async)
*   **Migrations**: Alembic
*   **Task Queue**: FastAPI Background Tasks (интегрировано в пайплайн)
*   **Security**: JWT (OAuth2), Argon2id (хеширование паролей)

### ML Engine
*   **Pose Estimation**: Google MediaPipe
*   **Classification**: Scikit-Learn (Random Forest)
*   **Dataset**: NTU RGB+D 120

### Frontend
*   **Library**: React 18 + Vite
*   **Proxy**: Nginx

### Infrastructure
*   **Containerization**: Docker, Docker Compose
*   **S3 Storage**: MinIO

---

## Установка и запуск

### 1. Подготовка окружения
Клонируйте репозиторий и создайте файл переменных окружения в папке `back/.env`:
```ini
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password
POSTGRES_SERVER=db
POSTGRES_PORT=5432
POSTGRES_DB=pose_recognition_db

SECRET_KEY=generate_random_hex_key
ALGORITHM=HS256

MINIO_ROOT_USER=minioadmin
MINIO_ROOT_PASSWORD=minioadmin
MINIO_ENDPOINT=http://minio:9000
MINIO_BUCKET_NAME=pose-videos
```
`front/.env.local`:
```ini
VITE_API_URL=localhost:8001
```


### 2. Установка ML модели (ВАЖНО)
Файл весов модели (`rf_ntu120.joblib`) не включен в репозиторий из-за большого размера (~2 ГБ).
https://drive.google.com/file/d/1K5RBz68ilPKsiAFXymW9z3q21AxXUy9S/view?usp=sharing
*   Поместите ваш файл модели в директорию: `back/app/ml_engine/models/`.
*   Убедитесь, что имя файла совпадает с указанным в `back/app/services/ml_service.py`.

### 3. Запуск через Docker Compose
Выполните команду в корне проекта:
```bash
docker-compose up -d --build
```

### 4. Инициализация базы данных
После запуска контейнеров необходимо применить миграции для создания таблиц:
```bash
docker-compose exec backend alembic upgrade head
```
