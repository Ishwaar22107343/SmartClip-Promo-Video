// components/VideoPreview.tsx

type VideoPreviewProps = {
  mode: "horizontal" | "vertical";
  title: string;
};

export default function VideoPreview({
  mode,
  title,
}: VideoPreviewProps) {
  return (
    <div className="rounded-3xl border border-pink-200 bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-lg font-bold text-black">{title}</h3>

      {mode === "horizontal" ? (
        <div className="flex aspect-video items-center justify-center rounded-2xl bg-pink-50">
          <div className="text-center">
            <p className="text-4xl">🎥</p>
            <p className="mt-2 font-semibold text-black">
              Original 16:9 Video
            </p>
          </div>
        </div>
      ) : (
        <div className="mx-auto flex aspect-[9/16] max-h-[500px] items-center justify-center rounded-2xl bg-pink-50">
          <div className="text-center">
            <p className="text-4xl">📱</p>
            <p className="mt-2 font-semibold text-black">
              Vertical 9:16 Output
            </p>
          </div>
        </div>
      )}
    </div>
  );
}