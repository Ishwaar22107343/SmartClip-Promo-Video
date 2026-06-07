// frontend\components\PipelineStep.tsx

type PipelineStepProps = {
  number: number;
  title: string;
  description: string;
  status: "done" | "active" | "pending";
};

export default function PipelineStep({
  number,
  title,
  description,
  status,
}: PipelineStepProps) {
  const style =
    status === "done"
      ? "border-pink-300 bg-pink-50"
      : status === "active"
      ? "border-pink-500 bg-white shadow-lg"
      : "border-gray-200 bg-white";

  return (
    <div className={`rounded-2xl border p-5 ${style}`}>
      <div className="flex items-center gap-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-pink-500 font-bold text-white">
          {number}
        </div>

        <div>
          <h3 className="font-bold text-black">{title}</h3>
          <p className="text-sm text-gray-500">{description}</p>
        </div>
      </div>
    </div>
  );
}