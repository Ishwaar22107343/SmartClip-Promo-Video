from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy import Float

from app.database import Base


class Scene(Base):
    __tablename__ = "scenes"

    id = Column(Integer, primary_key=True, index=True)

    project_id = Column(Integer, nullable=False)

    event_id = Column(Integer, nullable=False)

    file_path = Column(String, nullable=False)

    start_global_time = Column(Float, nullable=False)

    end_global_time = Column(Float, nullable=False)

    duration = Column(Float, nullable=False)

    status = Column(
        String,
        default="EXTRACTED"
    )