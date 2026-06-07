//C:\Users\ishwa\OneDrive\Desktop\promo-video-ai\frontend\app\page.tsx

import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white">
      <section className="mx-auto flex min-h-screen max-w-6xl flex-col items-center justify-center px-6 text-center">
        <div className="rounded-full bg-pink-100 px-5 py-2 text-sm font-semibold text-pink-600">
          Multimodal AI Video Reframing
        </div>

        <h1 className="mt-6 text-6xl font-bold tracking-tight text-black">
          Promo Video AI
        </h1>

        <p className="mt-5 max-w-2xl text-lg text-gray-600">
          Automatically select high-impact scenes, track important subjects, smooth camera motion, and generate vertical promo videos.
        </p>

        <Link
          href="/upload"
          className="mt-10 rounded-2xl bg-pink-500 px-8 py-4 font-bold text-white shadow-lg hover:bg-pink-600"
        >
          Start Demo
        </Link>
      </section>
    </main>
  );
}