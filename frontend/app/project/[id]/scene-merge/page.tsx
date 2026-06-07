"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import {
  extractScenes,
  getEvents,
  getProject,
  getScenes,
  refineHighlights,
  selectHighlights,
} from "@/lib/api";

type Project = {
  id: number;
  filename: string;
  status: string;
  file_path: string;
};

type Event = {
  id: number;
  chunk_id: number;
  title: string;
  reason: string;
  importance_score: number;
  start_global_time: number;
  end_global_time: number;
  status: string;
};

type Scene = {
  scene_id: number;
  event_id: number;
  title: string | null;
  file_path: string;
  video_url: string;
  start_global_time: number;
  end_global_time: number;
  duration: number;
  target_subject: string | null;
  status: string;
};

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function getReadableStatus(status: string) {
  if (status === "HIGHLIGHT_SELECTION_RUNNING") {
    return "Gemini Pass 2 is selecting and merging the strongest scenes...";
  }

  if (status === "HIGHLIGHTS_SELECTED") {
    return "Gemini Pass 2 completed. Selected highlights are ready.";
  }

  if (status === "HIGHLIGHT_REFINEMENT_RUNNING") {
    return "Gemini Pass 3 is refining timestamps and identifying the target subject...";
  }

  if (status === "HIGHLIGHTS_REFINED") {
    return "Gemini Pass 3 completed. Extracting final clips next.";
  }

  if (status === "SCENES_EXTRACTED") {
    return "Final scene clips are ready for YOLO tracking.";
  }

  if (status === "HIGHLIGHT_SELECTION_FAILED") {
    return "Gemini Pass 2 failed. Check backend terminal.";
  }

  if (status === "HIGHLIGHT_REFINEMENT_FAILED") {
    return "Gemini Pass 3 failed. Check backend terminal.";
  }

  return status;
}

export default function SceneMergePage() {
  const params = useParams();
  const router = useRouter();

  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [overallSummary, setOverallSummary] = useState("");

  const [loading, setLoading] = useState(true);
  const [runningPass2, setRunningPass2] = useState(false);
  const [preparingYolo, setPreparingYolo] = useState(false);
  const [error, setError] = useState("");

  const selectedEvents = useMemo(() => {
    return events.filter((event) => event.status === "SELECTED");
  }, [events]);

  const refinedEvents = useMemo(() => {
    return events.filter((event) => event.status === "REFINED");
  }, [events]);

  const mergedEvents = useMemo(() => {
    return events.filter((event) => event.status === "MERGED");
  }, [events]);

  const rejectedEvents = useMemo(() => {
    return events.filter((event) => event.status === "REJECTED");
  }, [events]);

  const visibleHighlights = refinedEvents.length > 0 ? refinedEvents : selectedEvents;

  const pass2AlreadyDone = useMemo(() => {
    return (
      selectedEvents.length > 0 ||
      refinedEvents.length > 0 ||
      scenes.length > 0 ||
      project?.status === "HIGHLIGHTS_SELECTED" ||
      project?.status === "HIGHLIGHTS_REFINED" ||
      project?.status === "SCENES_EXTRACTED"
    );
  }, [selectedEvents, refinedEvents, scenes, project]);

  async function loadData() {
    try {
      setError("");

      const projectData = await getProject(projectId);
      const eventData = await getEvents(projectId);
      const sceneData = await getScenes(projectId);

      setProject(projectData);
      setEvents(eventData.events || []);
      setScenes(sceneData.scenes || []);
    } catch (err) {
      setError("Failed to load scene merge data.");
    } finally {
      setLoading(false);
    }
  }

  async function runPass2IfNeeded() {
    try {
      setRunningPass2(true);
      setError("");

      const selectionData = await selectHighlights(projectId);
      setOverallSummary(selectionData.overall_summary || "");

      await loadData();
    } catch (err) {
      setError("Gemini Pass 2 failed. Check backend terminal.");
      await loadData();
    } finally {
      setRunningPass2(false);
    }
  }

  async function prepareForYolo() {
    try {
      setPreparingYolo(true);
      setError("");

      await refineHighlights(projectId);
      await extractScenes(projectId);

      await loadData();

      router.push(`/project/${projectId}/tracking`);
    } catch (err) {
      setError("Gemini Pass 3 or scene extraction failed. Check backend terminal.");
      await loadData();
    } finally {
      setPreparingYolo(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [projectId]);

  useEffect(() => {
    if (loading) return;
    if (runningPass2) return;
    if (pass2AlreadyDone) return;

    runPass2IfNeeded();
  }, [loading, pass2AlreadyDone, runningPass2]);

  const isBusy = runningPass2 || preparingYolo;

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <Link
          href={`/project/${projectId}/semantic-analysis`}
          className="text-sm font-semibold text-pink-600"
        >
          ← Back to Semantic Analysis
        </Link>

        <section className="mt-8 rounded-3xl border border-pink-200 bg-white p-8 shadow-lg">
          <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">
            Stage 3
          </p>

          <div className="mt-3">
            <h1 className="text-4xl font-bold text-black">
              Gemini Pass 2: Scene Selection
            </h1>

            <p className="mt-3 max-w-3xl text-gray-600">
              Gemini is selecting the best promotional scenes from Pass 1. After
              this, you can continue to YOLO. Before YOLO opens, Gemini Pass 3
              will refine the timestamps and extract the final scene clips.
            </p>
          </div>

          {project && (
            <div className="mt-6 rounded-2xl border border-pink-200 bg-pink-50 p-5">
              <p className="text-sm font-semibold text-gray-500">
                Current Status
              </p>

              <p className="mt-2 text-xl font-bold text-black">
                {getReadableStatus(project.status)}
              </p>
            </div>
          )}

          {error && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-600">
              {error}
            </div>
          )}

          {loading || runningPass2 ? (
            <div className="mt-10 rounded-3xl border border-pink-200 bg-pink-50 p-10 text-center">
              <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-pink-200 border-t-pink-500" />

              <h2 className="mt-6 text-2xl font-bold text-black">
                Running Gemini Pass 2
              </h2>

              <p className="mt-2 text-gray-600">
                Selecting strongest highlights and merging repeated or
                continuous scenes.
              </p>
            </div>
          ) : preparingYolo ? (
            <div className="mt-10 rounded-3xl border border-pink-200 bg-pink-50 p-10 text-center">
              <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-pink-200 border-t-pink-500" />

              <h2 className="mt-6 text-2xl font-bold text-black">
                Preparing YOLO Tracking
              </h2>

              <p className="mt-2 text-gray-600">
                Running Gemini Pass 3, refining timestamps, identifying target
                subjects, and extracting final scene clips.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-8 grid gap-4 md:grid-cols-4">
                <div className="rounded-2xl bg-pink-50 p-5">
                  <p className="text-sm text-gray-500">Selected Highlights</p>
                  <p className="mt-1 text-3xl font-bold text-pink-600">
                    {selectedEvents.length}
                  </p>
                </div>

                <div className="rounded-2xl bg-pink-50 p-5">
                  <p className="text-sm text-gray-500">Merged Events</p>
                  <p className="mt-1 text-3xl font-bold text-pink-600">
                    {mergedEvents.length}
                  </p>
                </div>

                <div className="rounded-2xl bg-pink-50 p-5">
                  <p className="text-sm text-gray-500">Rejected Events</p>
                  <p className="mt-1 text-3xl font-bold text-pink-600">
                    {rejectedEvents.length}
                  </p>
                </div>

                <div className="rounded-2xl bg-pink-50 p-5">
                  <p className="text-sm text-gray-500">Final Clips</p>
                  <p className="mt-1 text-3xl font-bold text-pink-600">
                    {scenes.length}
                  </p>
                </div>
              </div>

              {overallSummary && (
                <div className="mt-8 rounded-3xl border border-pink-200 bg-pink-50 p-6">
                  <h2 className="text-xl font-bold text-black">
                    Gemini Summary
                  </h2>

                  <p className="mt-3 text-gray-700">{overallSummary}</p>
                </div>
              )}

              <div className="mt-10">
                <h2 className="text-2xl font-bold text-black">
                  Selected Scenes
                </h2>

                <p className="mt-2 text-gray-600">
                  These are the scenes Gemini selected from the full video. Any
                  repeated or continuous events are already merged by Pass 2.
                </p>

                <div className="mt-5 space-y-5">
                  {visibleHighlights.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-pink-300 bg-pink-50 p-8 text-center text-gray-600">
                      No selected scenes found. Go back and make sure Gemini Pass
                      1 completed successfully.
                    </div>
                  ) : (
                    visibleHighlights.map((event, index) => (
                      <div
                        key={event.id}
                        className="rounded-3xl border border-pink-200 bg-pink-50 p-6"
                      >
                        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                          <div>
                            <p className="text-sm font-bold text-pink-600">
                              Selected Scene {index + 1}
                            </p>

                            <h3 className="mt-1 text-2xl font-bold text-black">
                              {event.title}
                            </h3>

                            <p className="mt-2 text-sm text-gray-600">
                              {formatTime(event.start_global_time)} -{" "}
                              {formatTime(event.end_global_time)}
                            </p>
                          </div>

                          <span className="rounded-full bg-pink-500 px-4 py-2 text-sm font-bold text-white">
                            {event.status}
                          </span>
                        </div>

                        <p className="mt-4 text-gray-700">{event.reason}</p>

                        <div className="mt-5 grid gap-3 md:grid-cols-3">
                          <div className="rounded-2xl bg-white p-4">
                            <p className="text-sm text-gray-500">Score</p>
                            <p className="mt-1 font-bold text-pink-600">
                              {event.importance_score}
                            </p>
                          </div>

                          <div className="rounded-2xl bg-white p-4">
                            <p className="text-sm text-gray-500">Duration</p>
                            <p className="mt-1 font-bold text-black">
                              {(
                                event.end_global_time - event.start_global_time
                              ).toFixed(1)}
                              s
                            </p>
                          </div>

                          <div className="rounded-2xl bg-white p-4">
                            <p className="text-sm text-gray-500">Event ID</p>
                            <p className="mt-1 font-bold text-black">
                              {event.id}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <button
                onClick={prepareForYolo}
                disabled={visibleHighlights.length === 0}
                className="mt-8 rounded-xl bg-pink-500 px-6 py-3 font-bold text-white hover:bg-pink-600 disabled:cursor-not-allowed disabled:bg-pink-300"
              >
                Continue to YOLO Tracking
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}