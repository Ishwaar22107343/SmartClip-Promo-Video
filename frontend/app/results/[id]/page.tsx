// app/results/[id]/page.tsx

import Link from "next/link";

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const outputs = [
    {
      id: 1,
      title: "Output 1",
      duration: "32 sec",
      score: 9.2,
      scene: "High Impact Scene 1",
    },
    {
      id: 2,
      title: "Output 2",
      duration: "41 sec",
      score: 8.7,
      scene: "High Impact Scene 2",
    },
    {
      id: 3,
      title: "Output 3",
      duration: "28 sec",
      score: 8.4,
      scene: "High Impact Scene 3",
    },
  ];

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <Link
          href={`/project/${id}/reframing`}
          className="text-sm font-semibold text-pink-600"
        >
          ← Back to Reframing
        </Link>

        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">
              Final Results
            </p>

            <h1 className="mt-2 text-5xl font-bold text-black">
              Generated Outputs
            </h1>

            <p className="mt-3 max-w-3xl text-gray-600">
              One uploaded video produced multiple high-impact scenes. Each
              scene has been converted into its own vertical short-form output.
            </p>
          </div>

          <div className="rounded-2xl bg-pink-50 px-5 py-4">
            <p className="text-sm text-gray-500">
              Total Outputs Generated
            </p>

            <p className="text-3xl font-bold text-pink-600">
              {outputs.length}
            </p>
          </div>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-2 xl:grid-cols-3">
          {outputs.map((output) => (
            <div
              key={output.id}
              className="rounded-3xl border border-pink-200 bg-white p-5 shadow-lg"
            >
              <div className="mx-auto flex aspect-[9/16] max-h-[500px] items-center justify-center rounded-3xl bg-pink-50">
                <div className="text-center">
                  <p className="text-5xl">🎬</p>

                  <p className="mt-3 font-semibold text-black">
                    {output.title}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <h2 className="text-xl font-bold text-black">
                  {output.title}
                </h2>

                <p className="mt-2 text-gray-600">
                  Source: {output.scene}
                </p>

                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">
                      Duration
                    </p>

                    <p className="font-semibold text-black">
                      {output.duration}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">
                      Impact Score
                    </p>

                    <p className="font-semibold text-pink-600">
                      {output.score}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex gap-3">
                  <button className="flex-1 rounded-xl bg-pink-500 px-4 py-3 font-semibold text-white hover:bg-pink-600">
                    Preview
                  </button>

                  <button className="flex-1 rounded-xl border border-pink-300 px-4 py-3 font-semibold text-pink-600 hover:bg-pink-50">
                    Download
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <section className="mt-12 rounded-3xl border border-pink-200 bg-pink-50 p-8">
          <h2 className="text-2xl font-bold text-black">
            Pipeline Summary
          </h2>

          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl bg-white p-5">
              <p className="text-sm text-gray-500">
                Video Upload
              </p>

              <p className="mt-2 font-semibold text-black">
                Completed
              </p>
            </div>

            <div className="rounded-2xl bg-white p-5">
              <p className="text-sm text-gray-500">
                FFmpeg Chunking
              </p>

              <p className="mt-2 font-semibold text-black">
                Completed
              </p>
            </div>

            <div className="rounded-2xl bg-white p-5">
              <p className="text-sm text-gray-500">
                Gemini Analysis
              </p>

              <p className="mt-2 font-semibold text-black">
                Completed
              </p>
            </div>

            <div className="rounded-2xl bg-white p-5">
              <p className="text-sm text-gray-500">
                Scene Merge Review
              </p>

              <p className="mt-2 font-semibold text-black">
                Completed
              </p>
            </div>

            <div className="rounded-2xl bg-white p-5">
              <p className="text-sm text-gray-500">
                YOLO Tracking
              </p>

              <p className="mt-2 font-semibold text-black">
                Completed
              </p>
            </div>

            <div className="rounded-2xl bg-white p-5">
              <p className="text-sm text-gray-500">
                Kalman Reframing
              </p>

              <p className="mt-2 font-semibold text-black">
                Completed
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}