from fastapi import APIRouter

from app.database import SessionLocal
from app.models.event_model import Event

router = APIRouter()


@router.get("/projects/{project_id}/events")
def get_events(project_id: int):

    db = SessionLocal()

    events = (
        db.query(Event)
        .filter(
            Event.project_id == project_id
        )
        .order_by(
            Event.start_global_time
        )
        .all()
    )

    db.close()

    return {
        "project_id": project_id,
        "events": [
            {
                "id": event.id,
                "chunk_id": event.chunk_id,
                "title": event.title,
                "reason": event.reason,
                "importance_score": event.importance_score,
                "start_global_time": event.start_global_time,
                "end_global_time": event.end_global_time,
                "status": event.status
            }
            for event in events
        ]
    }