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


# TODO: Inclure les routers
# from app.routes import auth, rooms, reservations
# app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
# app.include_router(rooms.router, prefix="/api/v1/rooms", tags=["rooms"])
# app.include_router(reservations.router, prefix="/api/v1/reservations", tags=["reservations"])
