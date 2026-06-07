"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import { analyzeScenes, getEvents, getProject } from "@/lib/api";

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

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function getReadableStatus(status: string) {
  if (status === "SEMANTIC_ANALYSIS_RUNNING") {
    return "Gemini Pass 1 started. Preparing chunk analysis...";
  }

  if (status.startsWith("SEMANTIC_ANALYSIS_RUNNING_CHUNK_")) {
    const cleaned = status
      .replace("SEMANTIC_ANALYSIS_RUNNING_CHUNK_", "")
      .replace("_OF_", " of ");

    return `Gemini Pass 1 running. Analysing chunk ${cleaned}...`;
  }

  if (status === "SEMANTIC_ANALYSIS_COMPLETE") {
    return "Gemini Pass 1 completed. Discovered events are ready.";
  }

  if (status === "SEMANTIC_ANALYSIS_FAILED") {
    return "Gemini Pass 1 failed. Check backend terminal.";
  }

  return status;
}

export default function SemanticAnalysisPage() {
  const params = useParams();
  const router = useRouter();

  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const isRunning = useMemo(() => {
    return (
      project?.status === "SEMANTIC_ANALYSIS_RUNNING" ||
      project?.status?.startsWith("SEMANTIC_ANALYSIS_RUNNING_CHUNK_")
    );
  }, [project]);

  const isComplete = useMemo(() => {
    return (
      project?.status === "SEMANTIC_ANALYSIS_COMPLETE" ||
      events.length > 0
    );
  }, [project, events]);

  async function loadData() {
    try {
      setError("");

      const projectData = await getProject(projectId);
      const eventData = await getEvents(projectId);

      setProject(projectData);
      setEvents(eventData.events || []);
    } catch (err) {
      setError("Failed to load semantic analysis data.");
    } finally {
      setLoading(false);
    }
  }

  async function runSemanticAnalysis() {
    try {
      setProcessing(true);
      setError("");

      await analyzeScenes(projectId);
      await loadData();
    } catch (err) {
      setError("Semantic analysis failed. Check backend terminal.");
      await loadData();
    } finally {
      setProcessing(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [projectId]);

  useEffect(() => {
    if (!isRunning && !processing) return;

    const interval = setInterval(() => {
      loadData();
    }, 4000);

    return () => clearInterval(interval);
  }, [isRunning, processing, projectId]);

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <Link
          href={`/project/${projectId}/chunking`}
          className="text-sm font-semibold text-pink-600"
        >
          ← Back to Chunking
        </Link>

        <section className="mt-8 rounded-3xl border border-pink-200 bg-white p-8 shadow-lg">
          <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">
            Stage 2
          </p>

          <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-4xl font-bold text-black">
                Gemini Pass 1: Semantic Analysis
              </h1>

              <p className="mt-3 max-w-3xl text-gray-600">
                This page runs only Gemini Pass 1. Gemini analyses each chunk
                and finds possible promotional events. Pass 2 and Pass 3 happen
                in the Scene Merge page.
              </p>
            </div>

            {!isRunning && !isComplete && (
              <button
                onClick={runSemanticAnalysis}
                disabled={processing}
                className="rounded-xl bg-pink-500 px-6 py-3 font-bold text-white hover:bg-pink-600 disabled:cursor-not-allowed disabled:bg-pink-300"
              >
                {processing ? "Starting..." : "Run Gemini Pass 1"}
              </button>
            )}
          </div>

          {project && (
            <div className="mt-6 rounded-2xl border border-pink-200 bg-pink-50 p-5">
              <p className="text-sm font-semibold text-gray-500">
                Current Status
              </p>

              <p className="mt-2 text-xl font-bold text-black">
                {getReadableStatus(project.status)}
              </p>

              {isRunning && (
                <p className="mt-2 text-sm text-pink-700">
                  Keep this page open if possible. If you refresh, the page will
                  reconnect and check the backend status again.
                </p>
              )}
            </div>
          )}

          {isComplete && (
            <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">
              Gemini Pass 1 is complete. You can continue to Scene Merge for
              Pass 2, Pass 3, and scene extraction.
            </div>
          )}

          {error && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-600">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-10 rounded-3xl bg-pink-50 p-8 text-center font-semibold text-pink-700">
              Loading analysis data...
            </div>
          ) : events.length === 0 ? (
            <div className="mt-10 rounded-3xl border border-dashed border-pink-300 bg-pink-50 p-10 text-center">
              <h2 className="text-2xl font-bold text-black">
                {isRunning ? "Gemini is analysing chunks..." : "No discovered events yet"}
              </h2>

              <p className="mt-2 text-gray-600">
                {isRunning
                  ? "Events will appear here once Gemini Pass 1 finishes."
                  : "Run Gemini Pass 1 to discover possible highlights."}
              </p>
            </div>
          ) : (
            <div className="mt-10 space-y-5">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="rounded-3xl border border-pink-200 bg-pink-50 p-6"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h2 className="text-2xl font-bold text-black">
                        {event.title}
                      </h2>

                      <p className="mt-1 text-sm text-gray-600">
                        Chunk ID: {event.chunk_id}
                      </p>
                    </div>

                    <span className="rounded-full bg-pink-500 px-4 py-2 text-sm font-bold text-white">
                      {event.status}
                    </span>
                  </div>

                  <p className="mt-4 text-gray-700">{event.reason}</p>

                  <div className="mt-5 grid gap-3 md:grid-cols-3">
                    <div className="rounded-2xl bg-white p-4">
                      <p className="text-sm text-gray-500">Time</p>
                      <p className="mt-1 font-bold text-black">
                        {formatTime(event.start_global_time)} -{" "}
                        {formatTime(event.end_global_time)}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white p-4">
                      <p className="text-sm text-gray-500">Importance</p>
                      <p className="mt-1 font-bold text-pink-600">
                        {event.importance_score}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white p-4">
                      <p className="text-sm text-gray-500">Event ID</p>
                      <p className="mt-1 font-bold text-black">{event.id}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={() => router.push(`/project/${projectId}/scene-merge`)}
            disabled={!isComplete}
            className="mt-8 rounded-xl bg-pink-500 px-6 py-3 font-bold text-white hover:bg-pink-600 disabled:cursor-not-allowed disabled:bg-pink-300"
          >
            Continue to Scene Merge
          </button>
        </section>
      </div>
    </main>
  );
}