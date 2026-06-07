from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy import Float

from app.database import Base


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)

    project_id = Column(Integer, nullable=False)

    chunk_id = Column(Integer, nullable=False)

    title = Column(String)

    reason = Column(String)

    importance_score = Column(Float)

    start_global_time = Column(Float)

    end_global_time = Column(Float)

    target_subject = Column(String)

    status = Column(
        String,
        default="DISCOVERED"
    )