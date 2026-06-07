// frontend\components\ResultViewer.tsx

export default function ResultViewer() {
  return (
    <div className="rounded-3xl border border-pink-200 bg-white p-8 shadow-lg">
      <div className="flex aspect-[9/16] max-h-[600px] items-center justify-center rounded-3xl bg-pink-50">
        <div className="text-center">
          <p className="text-5xl">🎬</p>
          <h2 className="mt-4 text-2xl font-bold text-black">
            Vertical Promo Preview
          </h2>
          <p className="mt-2 max-w-sm text-gray-500">
            This area will display the final 9:16 reframed video after YOLO tracking and Kalman smoothing.
          </p>
        </div>
      </div>
    </div>
  );
}