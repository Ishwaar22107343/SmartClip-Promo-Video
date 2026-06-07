"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import { getProject } from "@/lib/api";

type Project = {
  id: number;
  filename: string;
  status: string;
  file_path: string;
};

export default function ProjectPage() {
  const params = useParams();
  const router = useRouter();

  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProject() {
      try {
        setLoading(true);
        setError("");

        const data = await getProject(projectId);
        setProject(data);
      } catch (err) {
        setError("Failed to load project.");
      } finally {
        setLoading(false);
      }
    }

    loadProject();
  }, [projectId]);

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <Link href="/upload" className="text-sm font-semibold text-pink-600">
          ← Back to Upload
        </Link>

        <section className="mt-8 rounded-3xl border border-pink-200 bg-white p-8 shadow-lg">
          <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">
            Project Overview
          </p>

          <h1 className="mt-3 text-4xl font-bold text-black">
            Promo Video Pipeline
          </h1>

          <p className="mt-3 max-w-3xl text-gray-600">
            Your video has been uploaded. Continue through each stage to create
            short vertical promotional clips.
          </p>

          {error && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-600">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-10 rounded-3xl bg-pink-50 p-8 text-center font-semibold text-pink-700">
              Loading project...
            </div>
          ) : project ? (
            <>
              <div className="mt-8 rounded-3xl bg-pink-50 p-6">
                <p className="text-sm font-semibold text-gray-500">
                  Uploaded Video
                </p>

                <h2 className="mt-2 break-all text-2xl font-bold text-black">
                  {project.filename}
                </h2>

                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl bg-white p-4">
                    <p className="text-sm text-gray-500">Project ID</p>
                    <p className="mt-1 text-xl font-bold text-black">
                      {project.id}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white p-4">
                    <p className="text-sm text-gray-500">Current Status</p>
                    <p className="mt-1 text-xl font-bold text-pink-600">
                      {project.status}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white p-4">
                    <p className="text-sm text-gray-500">Storage</p>
                    <p className="mt-1 break-all text-sm font-semibold text-black">
                      {project.file_path}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-3xl border border-pink-200 bg-white p-6 shadow-sm">
                  <p className="text-sm font-bold text-pink-600">Stage 1</p>
                  <h3 className="mt-2 text-xl font-bold text-black">
                    Chunking
                  </h3>
                  <p className="mt-2 text-sm text-gray-600">
                    Split the uploaded video into smaller chunks.
                  </p>
                </div>

                <div className="rounded-3xl border border-pink-200 bg-white p-6 shadow-sm">
                  <p className="text-sm font-bold text-pink-600">Stage 2</p>
                  <h3 className="mt-2 text-xl font-bold text-black">
                    Gemini Pass 1
                  </h3>
                  <p className="mt-2 text-sm text-gray-600">
                    Analyse chunks and discover possible highlight events.
                  </p>
                </div>

                <div className="rounded-3xl border border-pink-200 bg-white p-6 shadow-sm">
                  <p className="text-sm font-bold text-pink-600">Stage 3</p>
                  <h3 className="mt-2 text-xl font-bold text-black">
                    Scene Selection
                  </h3>
                  <p className="mt-2 text-sm text-gray-600">
                    Run Gemini Pass 2 and Pass 3 before YOLO.
                  </p>
                </div>

                <div className="rounded-3xl border border-pink-200 bg-white p-6 shadow-sm">
                  <p className="text-sm font-bold text-pink-600">Stage 4</p>
                  <h3 className="mt-2 text-xl font-bold text-black">
                    YOLO Tracking
                  </h3>
                  <p className="mt-2 text-sm text-gray-600">
                    Track subjects and choose the target box.
                  </p>
                </div>

                <div className="rounded-3xl border border-pink-200 bg-white p-6 shadow-sm">
                  <p className="text-sm font-bold text-pink-600">Stage 5</p>
                  <h3 className="mt-2 text-xl font-bold text-black">
                    Reframing
                  </h3>
                  <p className="mt-2 text-sm text-gray-600">
                    Smooth the selected track and prepare vertical crop.
                  </p>
                </div>

                <div className="rounded-3xl border border-pink-200 bg-white p-6 shadow-sm">
                  <p className="text-sm font-bold text-pink-600">Stage 6</p>
                  <h3 className="mt-2 text-xl font-bold text-black">
                    Results
                  </h3>
                  <p className="mt-2 text-sm text-gray-600">
                    Preview and download generated vertical clips.
                  </p>
                </div>
              </div>

              <button
                onClick={() => router.push(`/project/${projectId}/chunking`)}
                className="mt-10 rounded-xl bg-pink-500 px-6 py-3 font-bold text-white hover:bg-pink-600"
              >
                Start Chunking
              </button>
            </>
          ) : (
            <div className="mt-10 rounded-3xl bg-pink-50 p-8 text-center font-semibold text-gray-600">
              Project not found.
            </div>
          )}
        </section>
      </div>
    </main>
  );
}