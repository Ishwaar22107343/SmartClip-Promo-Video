from app.services.video_chunk_service import chunk_video

chunks = chunk_video(
    input_video="storage/uploads/d43958b8-0b8a-4bde-9757-14ff1cba2d4d_mdtp.mp4",
    base_output_dir="storage/chunks",
    segment_time=300
)

for chunk in chunks:
    print(chunk)