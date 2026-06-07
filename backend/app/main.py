from fastapi import FastAPI

from fastapi.middleware.cors import CORSMiddleware

from app.database import Base
from app.database import engine

from app.routes.upload_routes import router as upload_router
from app.routes.project_routes import router as project_router
from app.routes.processing_routes import router as processing_router
from app.routes.chunk_routes import router as chunk_router
from app.routes.event_routes import router as event_router
from app.routes.scene_routes import router as scene_router
from app.routes.tracking_routes import router as tracking_router

from app.models.tracking_model import Tracking
from app.models.chunk_model import Chunk
from app.models.event_model import Event
from app.models.scene_model import Scene

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Promo Video AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload_router)
app.include_router(project_router)
app.include_router(processing_router)
app.include_router(chunk_router)
app.include_router(event_router)
app.include_router(scene_router)
app.include_router(tracking_router)

@app.get("/")
def root():
    return {
        "message": "Backend running"
    }