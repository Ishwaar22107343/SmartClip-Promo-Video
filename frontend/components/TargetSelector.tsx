// components/TargetSelector.tsx

"use client";

type Target = {
  id: number;
  name: string;
  confidence: number;
  description: string;
};

type TargetSelectorProps = {
  selectedTarget: string;
  onSelect: (target: string) => void;
};

export default function TargetSelector({
  selectedTarget,
  onSelect,
}: TargetSelectorProps) {
  const targets: Target[] = [
    {
      id: 1,
      name: "Main Speaker",
      confidence: 94,
      description: "Primary person speaking or presenting in the scene.",
    },
    {
      id: 2,
      name: "Product",
      confidence: 89,
      description: "Main product or object being promoted.",
    },
    {
      id: 3,
      name: "Brand Logo",
      confidence: 82,
      description: "Visible logo or branding element in the frame.",
    },
  ];

  return (
    <div className="space-y-4">
      {targets.map((target) => {
        const isSelected = selectedTarget === target.name;

        return (
          <button
            key={target.id}
            type="button"
            onClick={() => onSelect(target.name)}
            className={`w-full rounded-2xl border p-5 text-left transition ${
              isSelected
                ? "border-pink-500 bg-pink-50 shadow-md"
                : "border-pink-100 bg-white hover:border-pink-300"
            }`}
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-black">{target.name}</h3>
                <p className="mt-1 text-sm text-gray-600">
                  {target.description}
                </p>
              </div>

              <span className="rounded-full bg-pink-500 px-3 py-1 text-sm font-semibold text-white">
                {target.confidence}%
              </span>
            </div>

            <div className="mt-4 h-3 overflow-hidden rounded-full bg-pink-100">
              <div
                className="h-full rounded-full bg-pink-500"
                style={{ width: `${target.confidence}%` }}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}