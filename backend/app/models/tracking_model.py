from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy import Float
from sqlalchemy import Boolean

from app.database import Base


class Tracking(Base):
    __tablename__ = "tracking"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    scene_id = Column(
        Integer,
        nullable=False
    )

    track_id = Column(
        Integer,
        nullable=False
    )

    subject_label = Column(
        String,
        nullable=True
    )

    subject_type = Column(
        String,
        nullable=True
    )

    screen_time = Column(
        Float,
        default=0
    )

    average_confidence = Column(
        Float,
        default=0
    )

    frame_count = Column(
        Integer,
        default=0
    )

    tracking_file = Column(
        String,
        nullable=True
    )

    is_recommended = Column(
        Boolean,
        default=False
    )

    is_selected = Column(
        Boolean,
        default=False
    )