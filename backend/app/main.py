from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.auth.routes import router as auth_router
from app.config import get_settings
from app.error_handlers import register_error_handlers
from app.inventory.routes import router as inventory_router
from app.logging_config import configure_logging
from app.notifications.routes import router as notifications_router
from app.stops.routes import router as stops_router
from app.vendors.routes import router as vendors_router

API_PREFIX = "/api/v1"


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging(settings.LOG_LEVEL)

    app = FastAPI(
        title="VENDIGO API",
        description="Backend API for the VENDIGO street vendor assistance platform",
        version="1.0.0",
    )

    # The browser app calls this API from another origin. It authenticates with a bearer
    # token (not cookies), so credentials are not needed.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )
    register_error_handlers(app)

    for router in (auth_router, vendors_router, inventory_router, stops_router, notifications_router):
        app.include_router(router, prefix=API_PREFIX)

    @app.get("/", include_in_schema=False)
    def root():
        return {"message": "Welcome to VENDIGO API", "status": "running"}

    @app.get("/health", tags=["Health"])
    def health_check():
        return {"status": "healthy", "service": "VENDIGO Backend"}

    return app


app = create_app()
