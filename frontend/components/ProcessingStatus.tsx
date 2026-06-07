// components/ProcessingStatus.tsx

type ProcessingStatusProps = {
  title: string;
  description: string;
};

export default function ProcessingStatus({
  title,
  description,
}: ProcessingStatusProps) {
  return (
    <div className="rounded-3xl border border-pink-200 bg-pink-50 p-8">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-pink-200 border-t-pink-500 animate-spin" />

      <h2 className="mt-8 text-center text-2xl font-bold text-black">
        {title}
      </h2>

      <p className="mt-3 text-center text-gray-600">
        {description}
      </p>
    </div>
  );
}