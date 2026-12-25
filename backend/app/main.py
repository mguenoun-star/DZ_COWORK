from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="API pour la plateforme DZ-Cowork",
)

# Configuration CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {
        "message": "Bienvenue sur l'API DZ-Cowork",
        "docs": "/docs",
        "version": "1.0.0",
    }


@app.get("/health")
async def health_check():
    """Endpoint de santé pour le monitoring"""
    return {"status": "healthy"}


# Include routers
from app.routes import auth_router, rooms_router, reservations_router, holidays_router

app.include_router(auth_router, prefix=f"{settings.API_V1_PREFIX}")
app.include_router(rooms_router, prefix=f"{settings.API_V1_PREFIX}")
app.include_router(reservations_router, prefix=f"{settings.API_V1_PREFIX}")
app.include_router(holidays_router, prefix=f"{settings.API_V1_PREFIX}")
