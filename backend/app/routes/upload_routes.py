#backend\app\routes\upload_routes.py

from pathlib import Path
import shutil
import uuid
from fastapi import APIRouter
from fastapi import File
from fastapi import UploadFile

from app.database import SessionLocal
from app.models.project_model import Project

router = APIRouter()

UPLOAD_DIR = Path("storage/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.post("/upload")
async def upload_video(
    file: UploadFile = File(...)
):

    unique_name = f"{uuid.uuid4()}_{file.filename}"

    file_path = UPLOAD_DIR / unique_name

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    db = SessionLocal()

    project = Project(
        filename=unique_name,
        file_path=str(file_path),
        status="UPLOADED"
    )

    db.add(project)
    db.commit()
    db.refresh(project)

    db.close()

    return {
        "project_id": project.id,
        "filename": project.filename,
        "status": project.status
    }