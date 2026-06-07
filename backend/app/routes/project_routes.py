# backend\app\routes\project_routes.py

from fastapi import APIRouter
from fastapi import HTTPException

from app.database import SessionLocal
from app.models.project_model import Project

router = APIRouter()


@router.get("/projects/{project_id}")
def get_project(project_id: int):

    db = SessionLocal()

    project = (
        db.query(Project)
        .filter(Project.id == project_id)
        .first()
    )

    db.close()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    return {
        "id": project.id,
        "filename": project.filename,
        "status": project.status,
        "file_path": project.file_path
    }