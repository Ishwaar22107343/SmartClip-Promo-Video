from pathlib import Path
import subprocess
import os

from fastapi import APIRouter
from fastapi import HTTPException

from app.database import SessionLocal

from app.models.project_model import Project
from app.models.chunk_model import Chunk
from app.models.event_model import Event

from app.services.gemini_service import analyze_chunk
from app.services.gemini_service import select_highlights_from_events
from app.services.gemini_service import refine_highlight_clip

router = APIRouter()


def extract_temp_clip(
    input_video: str,
    output_path: str,
    start_time: float,
    end_time: float
):

    duration = end_time - start_time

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


@router.post("/projects/{project_id}/analyze-scenes")
def analyze_scenes(project_id: int):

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

    chunks = (
        db.query(Chunk)
        .filter(Chunk.project_id == project_id)
        .order_by(Chunk.chunk_number)
        .all()
    )

    if not chunks:
        db.close()

        raise HTTPException(
            status_code=400,
            detail="No chunks found"
        )

    project.status = "SEMANTIC_ANALYSIS_RUNNING"
    db.commit()

    existing_events = (
        db.query(Event)
        .filter(Event.project_id == project_id)
        .all()
    )

    for event in existing_events:
        db.delete(event)

    db.commit()

    total_events = 0

    try:
        for chunk in chunks:

            project.status = (
                f"SEMANTIC_ANALYSIS_RUNNING_CHUNK_"
                f"{chunk.chunk_number}_OF_{len(chunks)}"
            )
            db.commit()

            analysis = analyze_chunk(
                chunk.file_path
            )

            scenes = analysis.get(
                "scenes",
                []
            )

            for index, scene in enumerate(
                scenes,
                start=1
            ):

                global_start = (
                    chunk.start_time
                    + scene["start"]
                )

                global_end = (
                    chunk.start_time
                    + scene["end"]
                )

                event = Event(
                    project_id=project.id,
                    chunk_id=chunk.id,
                    title=f"Chunk {chunk.chunk_number} Scene {index}",
                    reason=scene["reason"],
                    importance_score=scene["importance_score"],
                    start_global_time=global_start,
                    end_global_time=global_end,
                    status="DISCOVERED"
                )

                db.add(event)

                total_events += 1

            db.commit()

        project.status = "SEMANTIC_ANALYSIS_COMPLETE"
        db.commit()

    except Exception as error:

        project.status = "SEMANTIC_ANALYSIS_FAILED"
        db.commit()
        db.close()

        raise HTTPException(
            status_code=500,
            detail=f"Semantic analysis failed: {str(error)}"
        )

    db.close()

    return {
        "project_id": project_id,
        "chunks_analyzed": len(chunks),
        "events_created": total_events,
        "status": "SEMANTIC_ANALYSIS_COMPLETE"
    }


@router.post("/projects/{project_id}/select-highlights")
def select_highlights(project_id: int):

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

    events = (
        db.query(Event)
        .filter(Event.project_id == project_id)
        .order_by(Event.start_global_time)
        .all()
    )

    if not events:
        db.close()

        raise HTTPException(
            status_code=400,
            detail="No events found. Run semantic analysis first."
        )

    project.status = "HIGHLIGHT_SELECTION_RUNNING"
    db.commit()

    event_payload = []

    for event in events:

        event_payload.append(
            {
                "event_id": event.id,
                "chunk_id": event.chunk_id,
                "title": event.title,
                "reason": event.reason,
                "importance_score": event.importance_score,
                "start_global_time": event.start_global_time,
                "end_global_time": event.end_global_time,
                "status": event.status
            }
        )

    try:
        selection = select_highlights_from_events(
            event_payload
        )

    except Exception as error:

        project.status = "HIGHLIGHT_SELECTION_FAILED"
        db.commit()
        db.close()

        raise HTTPException(
            status_code=500,
            detail=f"Highlight selection failed: {str(error)}"
        )

    for event in events:
        event.status = "REJECTED"

    selected_results = []

    selected_scenes = selection.get(
        "selected_scenes",
        []
    )

    for selected_scene in selected_scenes:

        source_event_ids = selected_scene.get(
            "source_event_ids",
            []
        )

        if not source_event_ids:
            continue

        primary_event_id = source_event_ids[0]

        primary_event = (
            db.query(Event)
            .filter(Event.id == primary_event_id)
            .filter(Event.project_id == project_id)
            .first()
        )

        if not primary_event:
            continue

        primary_event.title = selected_scene["title"]
        primary_event.reason = selected_scene["reason"]
        primary_event.importance_score = selected_scene["importance_score"]
        primary_event.start_global_time = selected_scene["start_global_time"]
        primary_event.end_global_time = selected_scene["end_global_time"]
        primary_event.status = "SELECTED"

        for merged_event_id in source_event_ids[1:]:

            merged_event = (
                db.query(Event)
                .filter(Event.id == merged_event_id)
                .filter(Event.project_id == project_id)
                .first()
            )

            if merged_event:
                merged_event.status = "MERGED"

        selected_results.append(
            {
                "id": primary_event.id,
                "title": primary_event.title,
                "source_event_ids": source_event_ids,
                "reason": primary_event.reason,
                "importance_score": primary_event.importance_score,
                "start_global_time": primary_event.start_global_time,
                "end_global_time": primary_event.end_global_time,
                "status": primary_event.status
            }
        )

    project.status = "HIGHLIGHTS_SELECTED"

    db.commit()

    db.close()

    return {
        "project_id": project_id,
        "overall_summary": selection.get(
            "overall_summary",
            ""
        ),
        "selected_count": len(selected_results),
        "selected_scenes": selected_results,
        "status": "HIGHLIGHTS_SELECTED"
    }


@router.post("/projects/{project_id}/refine-highlights")
def refine_highlights(project_id: int):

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

    selected_events = (
        db.query(Event)
        .filter(Event.project_id == project_id)
        .filter(
            Event.status.in_(
                [
                    "SELECTED",
                    "REFINED"
                ]
            )
        )
        .order_by(Event.start_global_time)
        .all()
    )

    if not selected_events:
        db.close()

        raise HTTPException(
            status_code=400,
            detail="No selected or refined events found. Run select-highlights first."
        )

    project.status = "HIGHLIGHT_REFINEMENT_RUNNING"
    db.commit()

    temp_dir = Path("storage/temp") / f"project_{project_id}"
    temp_dir.mkdir(
        parents=True,
        exist_ok=True
    )

    refined_results = []

    buffer_seconds = 10
    max_duration = 90

    try:
        for event in selected_events:

            temp_start = max(
                0,
                event.start_global_time - buffer_seconds
            )

            temp_end = (
                event.end_global_time
                + buffer_seconds
            )

            temp_clip_path = (
                temp_dir
                / f"event_{event.id}_temp.mp4"
            )

            extract_temp_clip(
                input_video=project.file_path,
                output_path=str(temp_clip_path),
                start_time=temp_start,
                end_time=temp_end
            )

            refinement = refine_highlight_clip(
                clip_path=str(temp_clip_path),
                event_title=event.title,
                event_reason=event.reason,
                temp_clip_global_start=temp_start,
                temp_clip_global_end=temp_end
            )

            refined_start = refinement[
                "refined_start_global_time"
            ]

            refined_end = refinement[
                "refined_end_global_time"
            ]

            refined_start = max(
                temp_start,
                refined_start
            )

            refined_end = min(
                temp_end,
                refined_end
            )

            if refined_end <= refined_start:
                refined_start = event.start_global_time
                refined_end = event.end_global_time

            if refined_end - refined_start > max_duration:
                refined_end = refined_start + max_duration

            event.start_global_time = refined_start
            event.end_global_time = refined_end
            event.reason = refinement["reason"]
            event.importance_score = refinement["confidence"]
            event.target_subject = refinement["target_subject"]
            event.status = "REFINED"

            refined_results.append(
                {
                    "id": event.id,
                    "title": event.title,
                    "start_global_time": event.start_global_time,
                    "end_global_time": event.end_global_time,
                    "duration": event.end_global_time - event.start_global_time,
                    "reason": event.reason,
                    "confidence": event.importance_score,
                    "target_subject": event.target_subject,
                    "target_subject_type": refinement["target_subject_type"],
                    "target_subject_reason": refinement["target_subject_reason"],
                    "status": event.status
                }
            )

            if temp_clip_path.exists():
                os.remove(temp_clip_path)

    except Exception as error:

        project.status = "HIGHLIGHT_REFINEMENT_FAILED"
        db.commit()
        db.close()

        raise HTTPException(
            status_code=500,
            detail=f"Highlight refinement failed: {str(error)}"
        )

    project.status = "HIGHLIGHTS_REFINED"

    db.commit()

    db.close()

    return {
        "project_id": project_id,
        "refined_count": len(refined_results),
        "refined_scenes": refined_results,
        "status": "HIGHLIGHTS_REFINED"
    }