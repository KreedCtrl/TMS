from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models, schemas
from app.core.config import CORS_ORIGINS
from app.core.database import engine
from app.core.migrations import run_schema_upgrades
from app.routers import dispatch, orders, resources

models.Base.metadata.create_all(bind=engine)
run_schema_upgrades()

app = FastAPI(
    title="TMS API",
    version="0.2.0",
    description="Transportation Management System REST API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=schemas.HealthStatus, tags=["System"])
def healthcheck():
    return {"status": "ok"}


app.include_router(resources.router)
app.include_router(orders.router)
app.include_router(dispatch.router)
