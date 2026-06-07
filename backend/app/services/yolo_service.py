from pathlib import Path
import json

import cv2
from ultralytics import YOLO


MODEL = YOLO("yolo11n.pt")


def normalize_target_subject_type(target_subject: str | None):

    if not target_subject:
        return "unknown"

    text = target_subject.lower()

    person_words = [
        "person",
        "man",
        "woman",
        "girl",
        "boy",
        "female",
        "male",
        "character",
        "couple",
        "people",
        "group",
        "speaker",
        "bride",
        "groom",
        "student",
        "doctor",
        "patient"
    ]

    car_words = [
        "car",
        "vehicle"
    ]

    motorcycle_words = [
        "motorcycle",
        "bike",
        "motorbike"
    ]

    dog_words = [
        "dog"
    ]

    cat_words = [
        "cat"
    ]

    for word in person_words:
        if word in text:
            return "person"

    for word in car_words:
        if word in text:
            return "car"

    for word in motorcycle_words:
        if word in text:
            return "motorcycle"

    for word in dog_words:
        if word in text:
            return "dog"

    for word in cat_words:
        if word in text:
            return "cat"

    return "unknown"


def _calculate_iou(box_a, box_b):

    x1 = max(box_a[0], box_b[0])
    y1 = max(box_a[1], box_b[1])

    x2 = min(box_a[2], box_b[2])
    y2 = min(box_a[3], box_b[3])

    intersection = max(0, x2 - x1) * max(0, y2 - y1)

    area_a = (box_a[2] - box_a[0]) * (box_a[3] - box_a[1])
    area_b = (box_b[2] - box_b[0]) * (box_b[3] - box_b[1])

    union = area_a + area_b - intersection

    if union <= 0:
        return 0

    return intersection / union


def track_subject_in_scene(
    video_path: str,
    target_subject_type: str,
    output_dir: str = "storage/tracking"
):

    Path(output_dir).mkdir(parents=True, exist_ok=True)

    cap = cv2.VideoCapture(video_path)

    fps = cap.get(cv2.CAP_PROP_FPS)

    if fps <= 0:
        fps = 30

    frame_width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    frame_height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    frame_index = 0
    active_tracks = {}
    next_track_id = 1

    while True:

        success, frame = cap.read()

        if not success:
            break

        frame_index += 1

        results = MODEL(frame, verbose=False)

        detections = []

        for result in results:

            boxes = result.boxes

            if boxes is None:
                continue

            for box in boxes:

                cls_id = int(box.cls[0])
                class_name = MODEL.names[cls_id]
                confidence = float(box.conf[0])

                if target_subject_type != "unknown":
                    if class_name != target_subject_type:
                        continue

                x1, y1, x2, y2 = box.xyxy[0].cpu().numpy().tolist()

                detections.append(
                    {
                        "class_name": class_name,
                        "confidence": confidence,
                        "bbox": [x1, y1, x2, y2]
                    }
                )

        for detection in detections:

            best_track = None
            best_iou = 0

            for track_id, track in active_tracks.items():

                if track["class_name"] != detection["class_name"]:
                    continue

                iou = _calculate_iou(
                    detection["bbox"],
                    track["last_bbox"]
                )

                if iou > best_iou:
                    best_iou = iou
                    best_track = track_id

            if best_track is not None and best_iou > 0.25:

                track_id = best_track

                active_tracks[track_id]["last_bbox"] = detection["bbox"]

                active_tracks[track_id]["frames"].append(
                    {
                        "frame": frame_index,
                        "time": frame_index / fps,
                        "bbox": detection["bbox"],
                        "confidence": detection["confidence"]
                    }
                )

            else:

                track_id = next_track_id
                next_track_id += 1

                active_tracks[track_id] = {
                    "class_name": detection["class_name"],
                    "last_bbox": detection["bbox"],
                    "frames": [
                        {
                            "frame": frame_index,
                            "time": frame_index / fps,
                            "bbox": detection["bbox"],
                            "confidence": detection["confidence"]
                        }
                    ]
                }

    cap.release()

    track_results = []

    for track_id, track in active_tracks.items():

        frames = track["frames"]

        if len(frames) < 5:
            continue

        average_confidence = (
            sum(frame["confidence"] for frame in frames) / len(frames)
        )

        screen_time = len(frames) / fps

        track_file = Path(output_dir) / f"track_{track_id}.json"

        with open(track_file, "w", encoding="utf-8") as file:
            json.dump(frames, file, indent=4)

        track_results.append(
            {
                "track_id": track_id,
                "subject_type": track["class_name"],
                "screen_time": screen_time,
                "average_confidence": average_confidence,
                "frame_count": len(frames),
                "tracking_file": str(track_file)
            }
        )

    if not track_results:

        return {
            "recommended_track": None,
            "frame_width": frame_width,
            "frame_height": frame_height,
            "fps": fps,
            "tracks": []
        }

    recommended_track = max(
        track_results,
        key=lambda x: (
            x["screen_time"],
            x["average_confidence"]
        )
    )

    return {
        "recommended_track": recommended_track["track_id"],
        "frame_width": frame_width,
        "frame_height": frame_height,
        "fps": fps,
        "tracks": track_results
    }