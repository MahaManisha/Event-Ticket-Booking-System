import { Sparkles } from 'lucide-react';

function App() {
  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1B1A] flex flex-col items-center justify-center px-6">
      <div className="max-w-xl text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#E8E3DC] bg-white text-xs font-medium tracking-wide uppercase text-[#6B6762]">
          <Sparkles className="w-3.5 h-3.5 text-[#D94E28]" />
          <span>Eventora</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight">
          Discover. Experience. Remember.
        </h1>
        <p className="text-[#6B6762] text-base sm:text-lg leading-relaxed">
          A curated event discovery and ticket booking platform.
        </p>
      </div>
    </div>
  );
}

export default App;
