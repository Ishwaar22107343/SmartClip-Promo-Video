from pathlib import Path
import json

from fastapi import APIRouter
from fastapi import HTTPException

from app.database import SessionLocal

from app.models.project_model import Project
from app.models.scene_model import Scene
from app.models.event_model import Event
from app.models.tracking_model import Tracking

from app.services.yolo_service import track_subject_in_scene
from app.services.yolo_service import normalize_target_subject_type

router = APIRouter()


@router.post("/projects/{project_id}/track-subjects")
def track_subjects(project_id: int):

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

    scenes = (
        db.query(Scene)
        .filter(Scene.project_id == project_id)
        .order_by(Scene.start_global_time)
        .all()
    )

    if not scenes:
        db.close()
        raise HTTPException(
            status_code=400,
            detail="No scenes found"
        )

    for scene in scenes:

        old_tracks = (
            db.query(Tracking)
            .filter(
                Tracking.scene_id == scene.id
            )
            .all()
        )

        for track in old_tracks:
            db.delete(track)

    db.commit()

    response_scenes = []

    for scene in scenes:

        event = (
            db.query(Event)
            .filter(Event.id == scene.event_id)
            .first()
        )

        if not event:
            continue

        target_subject = (
            event.target_subject
            or "unknown"
        )

        normalized_subject_type = (
            normalize_target_subject_type(
                target_subject
            )
        )

        scene_tracking_dir = (
            Path("storage/tracking")
            / f"project_{project_id}"
            / f"scene_{scene.id}"
        )

        scene_tracking_dir.mkdir(
            parents=True,
            exist_ok=True
        )

        tracking_output = track_subject_in_scene(
            video_path=scene.file_path,
            target_subject_type=normalized_subject_type,
            output_dir=str(scene_tracking_dir)
        )

        recommended_track = (
            tracking_output["recommended_track"]
        )

        scene_tracks = []

        for track in tracking_output["tracks"]:

            db_track = Tracking(
                scene_id=scene.id,
                track_id=track["track_id"],
                subject_label=target_subject,
                subject_type=track["subject_type"],
                screen_time=track["screen_time"],
                average_confidence=track["average_confidence"],
                frame_count=track["frame_count"],
                tracking_file=track["tracking_file"],
                is_recommended=(
                    track["track_id"]
                    == recommended_track
                ),
                is_selected=(
                    track["track_id"]
                    == recommended_track
                )
            )

            db.add(db_track)
            db.flush()

            scene_tracks.append(
                {
                    "id": db_track.id,
                    "track_id": db_track.track_id,
                    "subject_label": db_track.subject_label,
                    "subject_type": db_track.subject_type,
                    "screen_time": db_track.screen_time,
                    "average_confidence": db_track.average_confidence,
                    "frame_count": db_track.frame_count,
                    "tracking_file": db_track.tracking_file,
                    "is_recommended": db_track.is_recommended,
                    "is_selected": db_track.is_selected
                }
            )

        response_scenes.append(
            {
                "scene_id": scene.id,
                "event_id": event.id,
                "title": event.title,
                "target_subject": target_subject,
                "normalized_subject_type": normalized_subject_type,
                "recommended_track": recommended_track,
                "frame_width": tracking_output["frame_width"],
                "frame_height": tracking_output["frame_height"],
                "fps": tracking_output["fps"],
                "tracks": scene_tracks
            }
        )

    project.status = "TRACKING_COMPLETE"

    db.commit()
    db.close()

    return {
        "project_id": project_id,
        "scenes": response_scenes,
        "status": "TRACKING_COMPLETE"
    }


@router.get("/projects/{project_id}/tracking")
def get_tracking(project_id: int):

    db = SessionLocal()

    scenes = (
        db.query(Scene)
        .filter(Scene.project_id == project_id)
        .order_by(Scene.start_global_time)
        .all()
    )

    response = []

    for scene in scenes:

        event = (
            db.query(Event)
            .filter(Event.id == scene.event_id)
            .first()
        )

        tracks = (
            db.query(Tracking)
            .filter(
                Tracking.scene_id == scene.id
            )
            .all()
        )

        response.append(
            {
                "scene_id": scene.id,
                "event_id": scene.event_id,
                "title": event.title if event else None,
                "scene_file_path": scene.file_path,
                "start_global_time": scene.start_global_time,
                "end_global_time": scene.end_global_time,
                "duration": scene.duration,
                "target_subject": (
                    event.target_subject
                    if event
                    else None
                ),
                "tracks": [
                    {
                        "id": track.id,
                        "track_id": track.track_id,
                        "subject_label": track.subject_label,
                        "subject_type": track.subject_type,
                        "screen_time": track.screen_time,
                        "average_confidence": track.average_confidence,
                        "frame_count": track.frame_count,
                        "tracking_file": track.tracking_file,
                        "is_recommended": track.is_recommended,
                        "is_selected": track.is_selected
                    }
                    for track in tracks
                ]
            }
        )

    db.close()

    return {
        "project_id": project_id,
        "scenes": response
    }


@router.get("/tracking/file/{tracking_id}")
def get_tracking_file(tracking_id: int):

    db = SessionLocal()

    tracking = (
        db.query(Tracking)
        .filter(
            Tracking.id == tracking_id
        )
        .first()
    )

    db.close()

    if not tracking:
        raise HTTPException(
            status_code=404,
            detail="Tracking record not found"
        )

    file_path = Path(
        tracking.tracking_file
    )

    if not file_path.exists():
        raise HTTPException(
            status_code=404,
            detail="Tracking file not found"
        )

    with open(
        file_path,
        "r",
        encoding="utf-8"
    ) as file:

        tracking_frames = json.load(file)

    return {
        "tracking_id": tracking.id,
        "track_id": tracking.track_id,
        "subject_label": tracking.subject_label,
        "subject_type": tracking.subject_type,
        "frames": tracking_frames
    }


@router.post("/projects/{project_id}/tracking/select/{tracking_id}")
def select_track(
    project_id: int,
    tracking_id: int
):

    db = SessionLocal()

    selected_track = (
        db.query(Tracking)
        .filter(
            Tracking.id == tracking_id
        )
        .first()
    )

    if not selected_track:
        db.close()
        raise HTTPException(
            status_code=404,
            detail="Track not found"
        )

    scene = (
        db.query(Scene)
        .filter(
            Scene.id == selected_track.scene_id
        )
        .first()
    )

    if (
        not scene
        or scene.project_id != project_id
    ):
        db.close()
        raise HTTPException(
            status_code=404,
            detail="Track does not belong to this project"
        )

    scene_tracks = (
        db.query(Tracking)
        .filter(
            Tracking.scene_id
            == selected_track.scene_id
        )
        .all()
    )

    for track in scene_tracks:
        track.is_selected = False

    selected_track.is_selected = True

    db.commit()
    db.close()

    return {
        "message": "Track selected",
        "tracking_id": tracking_id
    }