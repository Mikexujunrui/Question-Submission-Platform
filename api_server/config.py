from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Application settings
    app_name: str = "MATVER Question Bank API"
    app_version: str = "1.0.0"
    api_prefix: str = "/api/v1"

    # Database settings
    database_url: str = "sqlite:///./matver_question_bank.db"

    # Security settings
    secret_key: str = "your-secret-key-here-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # File upload settings
    max_file_size: int = 10 * 1024 * 1024  # 10MB
    allowed_extensions: list = [".yaml", ".yml", ".json"]

    class Config:
        env_file = ".env"


settings = Settings()