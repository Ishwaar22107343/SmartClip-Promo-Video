// frontend\components\ChunkCard.tsx

type ChunkCardProps = {
  chunk_number: number;
  total_chunks: number;
  start_time: number;
  end_time: number;
  file_path: string;
};

export default function ChunkCard({
  chunk_number,
  total_chunks,
  start_time,
  end_time,
  file_path,
}: ChunkCardProps) {
  return (
    <div className="rounded-2xl border border-pink-200 bg-pink-50 p-5">
      <h3 className="font-bold text-black">
        Chunk {chunk_number} / {total_chunks}
      </h3>

      <p className="mt-2 text-sm text-gray-600">
        {start_time}s - {end_time}s
      </p>

      <p className="mt-3 break-all font-mono text-xs text-pink-700">
        {file_path}
      </p>
    </div>
  );
}
