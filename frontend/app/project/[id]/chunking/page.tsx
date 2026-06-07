"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import { chunkProject, getProject, getProjectChunks } from "@/lib/api";

type Project = {
  id: number;
  filename: string;
  status: string;
  file_path: string;
};

type Chunk = {
  id: number;
  chunk_number: number;
  total_chunks: number;
  start_time: number;
  end_time: number;
  file_path: string;
};

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

export default function ChunkingPage() {
  const params = useParams();
  const router = useRouter();

  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const projectData = await getProject(projectId);
      const chunkData = await getProjectChunks(projectId);

      setProject(projectData);
      setChunks(chunkData.chunks || []);
    } catch (err) {
      setError("Failed to load chunking data.");
    } finally {
      setLoading(false);
    }
  }

  async function runChunking() {
    try {
      setProcessing(true);
      setError("");

      await chunkProject(projectId);
      await loadData();
    } catch (err) {
      setError("Chunking failed. Check backend terminal.");
    } finally {
      setProcessing(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [projectId]);

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <Link
          href={`/project/${projectId}`}
          className="text-sm font-semibold text-pink-600"
        >
          ← Back to Project
        </Link>

        <section className="mt-8 rounded-3xl border border-pink-200 bg-white p-8 shadow-lg">
          <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">
            Stage 1
          </p>

          <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-4xl font-bold text-black">
                Video Chunking
              </h1>

              <p className="mt-3 max-w-3xl text-gray-600">
                The uploaded video is split into smaller clips so Gemini can
                analyse each part without losing context.
              </p>
            </div>

            <button
              onClick={runChunking}
              disabled={processing}
              className="rounded-xl bg-pink-500 px-6 py-3 font-bold text-white hover:bg-pink-600 disabled:cursor-not-allowed disabled:bg-pink-300"
            >
              {processing ? "Chunking..." : chunks.length > 0 ? "Re-run Chunking" : "Start Chunking"}
            </button>
          </div>

          {error && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-600">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-10 rounded-3xl bg-pink-50 p-8 text-center font-semibold text-pink-700">
              Loading chunking data...
            </div>
          ) : (
            <>
              <div className="mt-8 rounded-2xl bg-pink-50 p-5">
                <p className="text-sm font-semibold text-gray-500">
                  Uploaded Video
                </p>

                <p className="mt-1 text-xl font-bold text-black">
                  {project?.filename || "Unknown video"}
                </p>

                <p className="mt-2 text-sm text-gray-600">
                  Status:{" "}
                  <span className="font-bold text-pink-600">
                    {project?.status || "UNKNOWN"}
                  </span>
                </p>
              </div>

              {chunks.length === 0 ? (
                <div className="mt-10 rounded-3xl border border-dashed border-pink-300 bg-pink-50 p-10 text-center">
                  <h2 className="text-2xl font-bold text-black">
                    No chunks generated yet
                  </h2>

                  <p className="mt-2 text-gray-600">
                    Click Start Chunking to split the uploaded video.
                  </p>
                </div>
              ) : (
                <div className="mt-10 grid gap-5 md:grid-cols-2">
                  {chunks.map((chunk) => (
                    <div
                      key={chunk.id}
                      className="rounded-3xl border border-pink-200 bg-pink-50 p-6"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <h2 className="text-2xl font-bold text-black">
                          Chunk {chunk.chunk_number}
                        </h2>

                        <span className="rounded-full bg-pink-500 px-4 py-2 text-sm font-bold text-white">
                          {chunk.chunk_number}/{chunk.total_chunks}
                        </span>
                      </div>

                      <p className="mt-4 text-gray-600">
                        Time range:{" "}
                        <span className="font-semibold text-black">
                          {formatTime(chunk.start_time)} -{" "}
                          {formatTime(chunk.end_time)}
                        </span>
                      </p>

                      <p className="mt-3 break-all text-sm text-gray-500">
                        {chunk.file_path}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={() =>
                  router.push(`/project/${projectId}/semantic-analysis`)
                }
                disabled={chunks.length === 0}
                className="mt-8 rounded-xl bg-pink-500 px-6 py-3 font-bold text-white hover:bg-pink-600 disabled:cursor-not-allowed disabled:bg-pink-300"
              >
                Continue to Semantic Analysis
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}