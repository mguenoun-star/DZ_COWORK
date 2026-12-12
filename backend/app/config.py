from pydantic_settings import BaseSettings
from typing import List, Optional


class Settings(BaseSettings):
    # Database (Supabase PostgreSQL)
    DATABASE_URL: str = "postgresql://postgres:password@db.pfcxybaxhwqcpkjrqxbf.supabase.co:5432/postgres"
    
    # Supabase
    SUPABASE_URL: Optional[str] = "https://pfcxybaxhwqcpkjrqxbf.supabase.co"
    SUPABASE_ANON_KEY: Optional[str] = "sb_publishable_hVZQ94Clc6AGrdvz-iCT-Q_VSq4kQMt"
    
    # JWT
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # API
    API_V1_PREFIX: str = "/api/v1"
    PROJECT_NAME: str = "DZ-Cowork API"
    DEBUG: bool = True
    
    # External APIs
    HOLIDAYS_API_URL: str = "https://date.nager.at/api/v3"
    
    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://localhost:3000"]
    
    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
