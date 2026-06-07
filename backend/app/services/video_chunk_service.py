#backend\app\services\video_chunk_service.py

from pathlib import Path
import subprocess
import shutil


def chunk_video(
    input_video: str,
    base_output_dir: str = "storage/chunks",
    segment_time: int = 300
):
    input_path = Path(input_video)
    video_name = input_path.name
    video_stem = input_path.stem

    output_folder = Path(base_output_dir) / video_name

    if output_folder.exists():
        shutil.rmtree(output_folder)

    output_folder.mkdir(parents=True, exist_ok=True)

    temp_pattern = str(output_folder / "temp_chunk_%03d.mp4")

    command = [
        "ffmpeg",
        "-i", str(input_path),
        "-c", "copy",
        "-map", "0",
        "-segment_time", str(segment_time),
        "-f", "segment",
        temp_pattern,
        "-y",
    ]

    subprocess.run(command, check=True)

    temp_chunks = sorted(output_folder.glob("temp_chunk_*.mp4"))
    total_chunks = len(temp_chunks)

    final_chunks = []

    for index, temp_chunk in enumerate(temp_chunks, start=1):
        final_name = f"{video_stem}_{index}_{total_chunks}.mp4"
        final_path = output_folder / final_name

        temp_chunk.rename(final_path)
        final_chunks.append(final_path)

    return final_chunks