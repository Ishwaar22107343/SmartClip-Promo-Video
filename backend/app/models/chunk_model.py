#backend\app\models\chunk_model.py

from sqlalchemy import Column, Integer, String, ForeignKey

from app.database import Base


class Chunk(Base):
    __tablename__ = "chunks"

    id = Column(Integer, primary_key=True, index=True)

    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)

    chunk_number = Column(Integer, nullable=False)

    total_chunks = Column(Integer, nullable=False)

    start_time = Column(Integer, nullable=False)

    end_time = Column(Integer, nullable=False)

    file_path = Column(String, nullable=False)