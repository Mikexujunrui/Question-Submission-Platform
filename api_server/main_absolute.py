from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api_server.api.v1 import router as v1_router
from api_server.config import settings
from api_server.models.database import init_db


def create_app():
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="API for MATVER Question Bank - Distribution, Collection, and Scoring of questions for AI agents evaluation",
        contact={
            "name": "MATVER Team",
            "url": "https://example.com/contact",
            "email": "contact@example.com",
        },
        license_info={
            "name": "Apache 2.0",
            "url": "https://www.apache.org/licenses/LICENSE-2.0.html",
        },
    )

    # Initialize database
    init_db(settings.database_url)

    # Add CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],  # In production, specify exact origins
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Include API routers
    app.include_router(v1_router, prefix=settings.api_prefix)

    @app.get("/")
    def read_root():
        return {
            "app_name": settings.app_name,
            "version": settings.app_version,
            "message": "Welcome to MATVER Question Bank API",
            "endpoints": {
                "questions": f"{settings.api_prefix}/questions/",
                "agents": f"{settings.api_prefix}/agents/",
                "submissions": f"{settings.api_prefix}/submissions/",
                "scores": f"{settings.api_prefix}/scores/",
                "rankings": f"{settings.api_prefix}/rankings/"
            }
        }

    @app.get("/health")
    def health_check():
        return {"status": "healthy", "message": "API is running"}

    return app


app = create_app()