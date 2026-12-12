export default function LoadingSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          data-testid="event-skeleton"
          className="bg-white rounded-2xl border border-[#E8E3DC] overflow-hidden animate-pulse"
        >
          <div className="h-48 bg-[#E8E3DC]/70" />
          <div className="p-5 space-y-3">
            <div className="h-5 bg-[#E8E3DC]/70 rounded w-3/4" />
            <div className="h-4 bg-[#E8E3DC]/50 rounded w-1/2" />
            <div className="h-4 bg-[#E8E3DC]/50 rounded w-2/3" />
            <div className="pt-3 border-t border-[#E8E3DC] flex justify-between">
              <div className="h-5 bg-[#E8E3DC]/70 rounded w-16" />
              <div className="h-4 bg-[#E8E3DC]/50 rounded w-20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
