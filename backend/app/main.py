from fastapi import FastAPI
from app.vendors.routes import router as vendors_router

from app.auth.routes import router as auth_router
from app.inventory.routes import router as inventory_router

app = FastAPI(
    title="VENDIGO API",
    description="Backend API for the VENDIGO street vendor assistance platform",
    version="1.0.0",
)

# Register authentication routes
app.include_router(auth_router, prefix="/api/v1")


@app.get("/")
def root():
    return {
        "message": "Welcome to VENDIGO API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "VENDIGO Backend"
    }
app.include_router(vendors_router, prefix="/api/v1")
app.include_router(inventory_router, prefix="/api/v1")
