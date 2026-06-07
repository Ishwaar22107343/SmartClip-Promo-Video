from pathlib import Path
import os
import subprocess

from fastapi import APIRouter
from fastapi import HTTPException
from fastapi.responses import FileResponse

from app.database import SessionLocal

from app.models.project_model import Project
from app.models.event_model import Event
from app.models.scene_model import Scene


router = APIRouter()


def extract_final_scene_clip(
    input_video: str,
    output_path: str,
    start_time: float,
    end_time: float
):

    duration = end_time - start_time

    if duration <= 0:
        raise ValueError("Invalid scene duration")

    command = [
        "ffmpeg",
        "-y",
        "-ss", str(start_time),
        "-i", input_video,
        "-t", str(duration),
        "-c", "copy",
        output_path
    ]

    subprocess.run(
        command,
        check=True
    )


@router.post("/projects/{project_id}/extract-scenes")
def extract_scenes(project_id: int):

    db = SessionLocal()

    project = (
        db.query(Project)
        .filter(Project.id == project_id)
        .first()
    )

    if not project:
        db.close()

        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    refined_events = (
        db.query(Event)
        .filter(Event.project_id == project_id)
        .filter(Event.status == "REFINED")
        .order_by(Event.start_global_time)
        .all()
    )

    if not refined_events:
        db.close()

        raise HTTPException(
            status_code=400,
            detail="No refined events found. Run refine-highlights first."
        )

    scenes_dir = Path("storage/scenes") / f"project_{project_id}"

    scenes_dir.mkdir(
        parents=True,
        exist_ok=True
    )

    existing_scenes = (
        db.query(Scene)
        .filter(Scene.project_id == project_id)
        .all()
    )

    for scene in existing_scenes:
        db.delete(scene)

    db.commit()

    response_scenes = []

    for event in refined_events:

        start_time = float(event.start_global_time)
        end_time = float(event.end_global_time)
        duration = end_time - start_time

        if duration <= 0:
            continue

        output_path = scenes_dir / f"scene_event_{event.id}.mp4"

        if output_path.exists():
            try:
                os.remove(output_path)
            except PermissionError:
                output_path = scenes_dir / f"scene_event_{event.id}_new.mp4"

        try:
            extract_final_scene_clip(
                input_video=project.file_path,
                output_path=str(output_path),
                start_time=start_time,
                end_time=end_time
            )

        except subprocess.CalledProcessError:
            db.close()

            raise HTTPException(
                status_code=500,
                detail=f"FFmpeg failed while extracting scene for event {event.id}"
            )

        scene = Scene(
            project_id=project_id,
            event_id=event.id,
            file_path=str(output_path),
            start_global_time=start_time,
            end_global_time=end_time,
            duration=duration,
            status="EXTRACTED"
        )

        db.add(scene)
        db.flush()

        response_scenes.append(
            {
                "scene_id": scene.id,
                "event_id": event.id,
                "title": event.title,
                "file_path": scene.file_path,
                "video_url": f"http://localhost:8000/scenes/{scene.id}/video",
                "start_global_time": scene.start_global_time,
                "end_global_time": scene.end_global_time,
                "duration": scene.duration,
                "target_subject": event.target_subject,
                "status": scene.status
            }
        )

    project.status = "SCENES_EXTRACTED"

    db.commit()

    db.close()

    return {
        "project_id": project_id,
        "extracted_count": len(response_scenes),
        "scenes": response_scenes,
        "status": "SCENES_EXTRACTED"
    }


@router.get("/projects/{project_id}/scenes")
def get_scenes(project_id: int):

    db = SessionLocal()

    scenes = (
        db.query(Scene)
        .filter(Scene.project_id == project_id)
        .order_by(Scene.start_global_time)
        .all()
    )

    response_scenes = []

    for scene in scenes:
        event = (
            db.query(Event)
            .filter(Event.id == scene.event_id)
            .first()
        )

        response_scenes.append(
            {
                "scene_id": scene.id,
                "event_id": scene.event_id,
                "title": event.title if event else None,
                "file_path": scene.file_path,
                "video_url": f"http://localhost:8000/scenes/{scene.id}/video",
                "start_global_time": scene.start_global_time,
                "end_global_time": scene.end_global_time,
                "duration": scene.duration,
                "target_subject": event.target_subject if event else None,
                "status": scene.status
            }
        )

    db.close()

    return {
        "project_id": project_id,
        "scenes": response_scenes
    }


@router.get("/scenes/{scene_id}/video")
def get_scene_video(scene_id: int):

    db = SessionLocal()

    scene = (
        db.query(Scene)
        .filter(Scene.id == scene_id)
        .first()
    )

    db.close()

    if not scene:
        raise HTTPException(
            status_code=404,
            detail="Scene not found"
        )

    file_path = Path(scene.file_path)

    if not file_path.exists():
        raise HTTPException(
            status_code=404,
            detail="Scene video file not found"
        )

    return FileResponse(
        path=str(file_path),
        media_type="video/mp4",
        filename=file_path.name
    ) 