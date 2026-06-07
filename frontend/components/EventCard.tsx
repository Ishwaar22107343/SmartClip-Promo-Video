// frontend\components\EventCard.tsx

type EventCardProps = {
  title: string;
  time: string;
  score: number;
  target: string;
  reason: string;
};

export default function EventCard({
  title,
  time,
  score,
  target,
  reason,
}: EventCardProps) {
  return (
    <div className="rounded-2xl border border-pink-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-black">{title}</h3>
          <p className="mt-1 text-sm text-gray-500">{time}</p>
        </div>

        <div className="rounded-full bg-pink-100 px-4 py-2 text-sm font-bold text-pink-600">
          {score}/10
        </div>
      </div>

      <p className="mt-4 text-sm text-gray-600">
        <strong>Target:</strong> {target}
      </p>

      <p className="mt-3 text-gray-700">{reason}</p>
    </div>
  );
}