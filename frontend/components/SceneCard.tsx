
// frontend\components\SceneCard.tsx
type SceneCardProps = {
  scene: number;
  start: number;
  end: number;
  reason: string;
};

export default function SceneCard({
  scene,
  start,
  end,
  reason,
}: SceneCardProps) {
  return (
    <div className="rounded-2xl border border-pink-200 bg-pink-50 p-5">

      <h3 className="font-bold text-black">
        Scene {scene}
      </h3>

      <p className="mt-2 text-sm text-gray-600">
        {start}s - {end}s
      </p>

      <p className="mt-3 text-pink-700">
        {reason}
      </p>

    </div>
  );
}