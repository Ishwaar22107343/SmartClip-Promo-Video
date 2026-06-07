// frontend\components\UploadBox.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadVideo } from "@/lib/api";

export default function UploadBox() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleUpload() {
    if (!file) {
      alert("Please choose a video first.");
      return;
    }

    try {
      setUploading(true);
      const result = await uploadVideo(file);
      router.push(`/project/${result.project_id}`);
    } catch (error) {
      console.error(error);
      alert("Upload failed. Make sure FastAPI is running.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-pink-200 bg-white p-8 shadow-xl">
      <h2 className="mb-6 text-2xl font-semibold text-black">
        Select Video
      </h2>

      <input
        type="file"
        accept="video/*"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        className="w-full rounded-xl border border-pink-200 bg-white p-4 text-black file:mr-4 file:rounded-lg file:border-0 file:bg-pink-500 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-pink-600"
      />

      {file && (
        <p className="mt-4 text-sm font-medium text-pink-600">
          Selected: {file.name}
        </p>
      )}

      <button
        type="button"
        onClick={handleUpload}
        disabled={uploading}
        className="mt-6 block w-full rounded-xl bg-pink-500 px-6 py-4 text-center font-bold text-white shadow-md transition hover:bg-pink-600 disabled:cursor-not-allowed disabled:bg-pink-300"
      >
        {uploading ? "Uploading..." : "Upload Video"}
      </button>
    </div>
  );
}