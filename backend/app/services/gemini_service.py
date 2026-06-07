from google import genai
from google.genai import types
from dotenv import load_dotenv

import os
import time
import json

load_dotenv()

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)


def _clean_json_response(text: str):
    cleaned = text.strip()

    if cleaned.startswith("```json"):
        cleaned = cleaned.replace("```json", "")
        cleaned = cleaned.replace("```", "")
        cleaned = cleaned.strip()

    if cleaned.startswith("```"):
        cleaned = cleaned.replace("```", "")
        cleaned = cleaned.strip()

    return json.loads(cleaned)


def analyze_chunk(chunk_path: str):

    video_file = client.files.upload(
        file=chunk_path
    )

    while video_file.state.name == "PROCESSING":

        time.sleep(5)

        video_file = client.files.get(
            name=video_file.name
        )

    response = client.models.generate_content(
        model="gemini-3.1-flash-lite",
        contents=[
            video_file,
            """
            Analyze this video chunk.

            Return promotional scenes from this chunk only.

            Timestamps must be relative to this chunk only.
            Do not return timestamps beyond the actual chunk duration.

            Return JSON only.
            """
        ],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema={
                "type": "object",
                "properties": {
                    "summary": {
                        "type": "string"
                    },
                    "scenes": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "start": {
                                    "type": "number"
                                },
                                "end": {
                                    "type": "number"
                                },
                                "reason": {
                                    "type": "string"
                                },
                                "importance_score": {
                                    "type": "number"
                                }
                            },
                            "required": [
                                "start",
                                "end",
                                "reason",
                                "importance_score"
                            ]
                        }
                    }
                },
                "required": [
                    "summary",
                    "scenes"
                ]
            }
        )
    )

    return _clean_json_response(
        response.text
    )


def select_highlights_from_events(events: list):

    prompt = f"""
    You are selecting the final high-impact promotional scenes from a full video.

    You will receive events discovered from multiple video chunks.

    Your tasks:
    1. Understand the whole video story.
    2. Remove weak scenes.
    3. Remove credits, intro-only, repeated, or low-impact scenes.
    4. Merge overlapping or continuous scenes.
    5. Select only the strongest promotional highlights.
    6. Return final timestamps in GLOBAL video time.
    7. Prefer emotional, dramatic, romantic, conflict, action, or visually engaging moments.

    Important:
    - If multiple events describe the same moment, merge them.
    - Use source_event_ids to show which original events were merged.
    - Keep the number of selected scenes small and useful.
    - Do not invent scenes that are not in the input.

    Events:
    {json.dumps(events, indent=2)}
    """

    response = client.models.generate_content(
        model="gemini-3.1-flash-lite",
        contents=[
            prompt
        ],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema={
                "type": "object",
                "properties": {
                    "overall_summary": {
                        "type": "string"
                    },
                    "selected_scenes": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "title": {
                                    "type": "string"
                                },
                                "source_event_ids": {
                                    "type": "array",
                                    "items": {
                                        "type": "integer"
                                    }
                                },
                                "start_global_time": {
                                    "type": "number"
                                },
                                "end_global_time": {
                                    "type": "number"
                                },
                                "reason": {
                                    "type": "string"
                                },
                                "importance_score": {
                                    "type": "number"
                                }
                            },
                            "required": [
                                "title",
                                "source_event_ids",
                                "start_global_time",
                                "end_global_time",
                                "reason",
                                "importance_score"
                            ]
                        }
                    }
                },
                "required": [
                    "overall_summary",
                    "selected_scenes"
                ]
            }
        )
    )

    return _clean_json_response(
        response.text
    )


def refine_highlight_clip(
    clip_path: str,
    event_title: str,
    event_reason: str,
    temp_clip_global_start: float,
    temp_clip_global_end: float
):

    video_file = client.files.upload(
        file=clip_path
    )

    while video_file.state.name == "PROCESSING":

        time.sleep(5)

        video_file = client.files.get(
            name=video_file.name
        )

    prompt = f"""
    You are refining a promotional video highlight and identifying the main subject for tracking.

    This temporary clip was extracted from the original video.

    Temporary clip global start time:
    {temp_clip_global_start}

    Temporary clip global end time:
    {temp_clip_global_end}

    Existing selected highlight title:
    {event_title}

    Existing selected highlight reason:
    {event_reason}

    Your tasks:
    1. Watch this temporary clip.
    2. Find the strongest short promotional moment inside it.
    3. Remove unnecessary lead-in, dead time, weak dialogue, credits, repeated parts, or slow filler.
    4. Keep the emotional/dramatic/promotional core.
    5. Return refined timestamps in GLOBAL video time, not clip-relative time.
    6. Identify the main visual subject that should be tracked for vertical reframing.
    7. The main subject can be a person, couple, car, animal, tree, product, object, or any visually important focus.
    8. Choose the subject that should stay centered in the final 9:16 vertical video.

    Timestamp Rules:
    - refined_start_global_time must be between the temporary clip global start and end.
    - refined_end_global_time must be between the temporary clip global start and end.
    - refined_end_global_time must be greater than refined_start_global_time.
    - The refined highlight must be between 15 and 90 seconds.
    - Do not return a clip longer than 90 seconds.
    - If the useful scene is longer than 90 seconds, choose only the strongest continuous 90-second moment.
    - If the useful scene is shorter than 15 seconds, only return it if it is clearly strong and meaningful.
    - Do not invent timestamps outside the temporary clip.

    Subject Rules:
    - target_subject must describe the main subject clearly.
    - target_subject should be human-readable, for example:
      "bride in red saree",
      "groom",
      "couple dancing",
      "white car",
      "moving motorcycle",
      "large tree",
      "dog",
      "product on table".
    - target_subject_type must be a simple object class YOLO can search for when possible.
    - Use simple types like:
      person,
      car,
      motorcycle,
      bicycle,
      dog,
      cat,
      horse,
      bus,
      truck,
      bird,
      tree,
      object,
      product,
      unknown.
    - If the subject is a couple or group of people, use target_subject_type = "person".
    - If the subject is not a standard YOLO class, use the closest useful type.
    - If uncertain, set target_subject_type = "unknown".
    - Explain briefly why this subject should be tracked.

    Return JSON only.
    """

    response = client.models.generate_content(
        model="gemini-3.1-flash-lite",
        contents=[
            video_file,
            prompt
        ],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema={
                "type": "object",
                "properties": {
                    "refined_start_global_time": {
                        "type": "number"
                    },
                    "refined_end_global_time": {
                        "type": "number"
                    },
                    "reason": {
                        "type": "string"
                    },
                    "confidence": {
                        "type": "number"
                    },
                    "target_subject": {
                        "type": "string"
                    },
                    "target_subject_type": {
                        "type": "string"
                    },
                    "target_subject_reason": {
                        "type": "string"
                    }
                },
                "required": [
                    "refined_start_global_time",
                    "refined_end_global_time",
                    "reason",
                    "confidence",
                    "target_subject",
                    "target_subject_type",
                    "target_subject_reason"
                ]
            }
        )
    )

    return _clean_json_response(
        response.text
    )