// C:\Users\ishwa\OneDrive\Desktop\promo-video-ai\frontend\app\upload\page.tsx

import UploadBox from "@/components/UploadBox";

export default function UploadPage() {
  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <h1 className="text-center text-5xl font-bold text-black">
          Upload Source Video
        </h1>

        <p className="mt-4 text-center text-gray-500">
          Upload a horizontal video to begin the automated promo video generation pipeline.
        </p>

        <div className="mt-12">
          <UploadBox />
        </div>
      </div>
    </main>
  );
}