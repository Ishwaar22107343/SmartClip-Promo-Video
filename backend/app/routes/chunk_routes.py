# backend\app\routes\chunk_routes.py

from fastapi import APIRouter, HTTPException

from app.database import SessionLocal
from app.models.project_model import Project
from app.models.chunk_model import Chunk
from app.services.video_chunk_service import chunk_video

router = APIRouter()


@router.post("/projects/{project_id}/chunk")
def create_chunks(project_id: int):

    db = SessionLocal()

    project = (
        db.query(Project)
        .filter(Project.id == project_id)
        .first()
    )

    if not project:
        db.close()
        raise HTTPException(status_code=404, detail="Project not found")

    chunk_paths = chunk_video(
        input_video=project.file_path,
        base_output_dir="storage/chunks",
        segment_time=300
    )

    total_chunks = len(chunk_paths)

    saved_chunks = []

    for index, chunk_path in enumerate(chunk_paths, start=1):

        chunk = Chunk(
            project_id=project.id,
            chunk_number=index,
            total_chunks=total_chunks,
            start_time=(index - 1) * 300,
            end_time=index * 300,
            file_path=str(chunk_path)
        )

        db.add(chunk)
        db.commit()
        db.refresh(chunk)

        saved_chunks.append({
            "id": chunk.id,
            "chunk_number": chunk.chunk_number,
            "total_chunks": chunk.total_chunks,
            "start_time": chunk.start_time,
            "end_time": chunk.end_time,
            "file_path": chunk.file_path
        })

    project.status = "CHUNKED"
    db.commit()

    db.close()

    return {
        "project_id": project_id,
        "total_chunks": total_chunks,
        "chunks": saved_chunks
    }


@router.get("/projects/{project_id}/chunks")
def get_project_chunks(project_id: int):

    db = SessionLocal()

    chunks = (
        db.query(Chunk)
        .filter(Chunk.project_id == project_id)
        .order_by(Chunk.chunk_number)
        .all()
    )

    db.close()

    return {
        "project_id": project_id,
        "chunks": [
            {
                "id": chunk.id,
                "chunk_number": chunk.chunk_number,
                "total_chunks": chunk.total_chunks,
                "start_time": chunk.start_time,
                "end_time": chunk.end_time,
                "file_path": chunk.file_path
            }
            for chunk in chunks
        ]
    }