// app/project/[id]/reframing/page.tsx

"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import ProcessingStatus from "@/components/ProcessingStatus";

type ReframeScene = {
  id: number;
  title: string;
  time: string;
  score: number;
  selectedSubject: string;
};

const scenes: ReframeScene[] = [
  {
    id: 1,
    title: "High Impact Scene 1",
    time: "04:48 - 06:15",
    score: 9.2,
    selectedSubject: "Product",
  },
  {
    id: 2,
    title: "High Impact Scene 2",
    time: "12:20 - 13:40",
    score: 8.7,
    selectedSubject: "Main Speaker",
  },
  {
    id: 3,
    title: "High Impact Scene 3",
    time: "18:30 - 19:08",
    score: 8.4,
    selectedSubject: "Product",
  },
];

export default function ReframingPage() {
  const router = useRouter();
  const params = useParams();

  const projectId = params.id as string;

  const [processing, setProcessing] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setProcessing(false);
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <Link
          href={`/project/${projectId}/tracking`}
          className="text-sm font-semibold text-pink-600"
        >
          ← Back to Tracking
        </Link>

        <section className="mt-8 rounded-3xl border border-pink-200 bg-white p-8 shadow-lg">
          <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">
            Stage 5
          </p>

          <h1 className="mt-3 text-4xl font-bold text-black">
            Scene-by-Scene Vertical Reframing
          </h1>

          <p className="mt-3 max-w-3xl text-gray-600">
            Each high-impact scene is reframed separately based on its selected
            tracking subject. This produces multiple vertical outputs from one
            uploaded source video.
          </p>

          {processing ? (
            <div className="mt-8">
              <ProcessingStatus
                title="Generating Vertical Outputs..."
                description="Applying tracking, Kalman smoothing, and 9:16 reframing for each high-impact scene."
              />
            </div>
          ) : (
            <>
              <div className="mt-10 space-y-8">
                {scenes.map((scene) => (
                  <div
                    key={scene.id}
                    className="rounded-3xl border border-pink-200 bg-pink-50 p-6"
                  >
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <h2 className="text-2xl font-bold text-black">
                          {scene.title}
                        </h2>

                        <p className="mt-1 text-gray-600">
                          {scene.time}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <div className="rounded-full bg-white px-4 py-2 text-sm font-bold text-pink-600">
                          Subject: {scene.selectedSubject}
                        </div>

                        <div className="rounded-full bg-pink-500 px-4 py-2 text-sm font-bold text-white">
                          Score {scene.score}
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
                      <div className="rounded-3xl bg-white p-5">
                        <h3 className="mb-4 text-lg font-bold text-black">
                          Original Horizontal Scene
                        </h3>

                        <div className="relative aspect-video overflow-hidden rounded-2xl bg-neutral-900">
                          <div className="absolute inset-0 bg-gradient-to-br from-neutral-800 via-neutral-900 to-black" />

                          <div className="absolute left-[12%] top-[18%] h-[58%] w-[26%] rounded-full bg-pink-200/20" />
                          <div className="absolute left-[48%] top-[42%] h-[25%] w-[32%] rounded-xl bg-white/10" />
                          <div className="absolute right-[10%] top-[10%] h-[14%] w-[16%] rounded-lg bg-white/20" />

                          <div className="absolute left-[45%] top-[30%] h-[50%] w-[34%] rounded-xl border-4 border-pink-500 shadow-[0_0_30px_rgba(236,72,153,0.8)]">
                            <div className="absolute -top-9 left-0 rounded-lg bg-pink-500 px-3 py-1 text-sm font-bold text-white">
                              {scene.selectedSubject}
                            </div>
                          </div>

                          <div className="absolute bottom-4 left-4 rounded-full bg-black/60 px-4 py-2 text-sm font-semibold text-white">
                            16:9 tracked source
                          </div>
                        </div>
                      </div>

                      <div className="rounded-3xl bg-white p-5">
                        <h3 className="mb-4 text-lg font-bold text-black">
                          Vertical Output Preview
                        </h3>

                        <div className="relative mx-auto flex aspect-[9/16] max-h-[460px] items-center justify-center overflow-hidden rounded-2xl bg-neutral-900">
                          <div className="absolute inset-0 bg-gradient-to-b from-neutral-800 via-neutral-900 to-black" />

                          <div className="absolute top-[18%] h-[24%] w-[70%] rounded-full bg-pink-200/20" />
                          <div className="absolute top-[48%] h-[18%] w-[76%] rounded-2xl bg-white/10" />

                          <div className="relative z-10 text-center">
                            <p className="text-4xl">📱</p>
                            <p className="mt-2 text-sm font-semibold text-white">
                              Stable centered vertical crop
                            </p>
                          </div>

                          <div className="absolute bottom-5 rounded-full bg-pink-500 px-4 py-2 text-sm font-semibold text-white">
                            9:16 reframed output
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <section className="mt-8 rounded-3xl border border-pink-200 bg-white p-6">
                <h2 className="text-2xl font-bold text-black">
                  Reframing Summary
                </h2>

                <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl bg-pink-50 p-5">
                    <p className="text-sm text-gray-500">
                      Scenes Processed
                    </p>

                    <p className="mt-2 text-2xl font-bold text-pink-600">
                      {scenes.length}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-pink-50 p-5">
                    <p className="text-sm text-gray-500">
                      Tracking
                    </p>

                    <p className="mt-2 font-bold text-black">
                      Completed
                    </p>
                  </div>

                  <div className="rounded-2xl bg-pink-50 p-5">
                    <p className="text-sm text-gray-500">
                      Kalman Smoothing
                    </p>

                    <p className="mt-2 font-bold text-black">
                      Applied
                    </p>
                  </div>

                  <div className="rounded-2xl bg-pink-50 p-5">
                    <p className="text-sm text-gray-500">
                      Output Ratio
                    </p>

                    <p className="mt-2 font-bold text-black">
                      9:16
                    </p>
                  </div>
                </div>
              </section>

              <button
                onClick={() => router.push(`/results/${projectId}`)}
                className="mt-8 rounded-xl bg-pink-500 px-6 py-3 font-bold text-white hover:bg-pink-600"
              >
                View Final Outputs
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}