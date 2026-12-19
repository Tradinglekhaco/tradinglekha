export default function PersonaLoading() {
  return (
    <div className="min-h-screen bg-[#0b0b0e] text-zinc-100 flex items-center justify-center p-4">
      <div className="w-[356px] max-w-[calc(100vw-24px)] rounded-[24px] border border-white/10 bg-[#121215] shadow-2xl overflow-hidden animate-pulse">
        <div className="relative px-4 h-11 border-b border-white/5 flex items-center justify-center">
          <div className="h-7 w-24 rounded bg-white/10" />
        </div>
        <div className="px-6 py-4 space-y-4">
          <div className="flex flex-col items-center gap-2">
            <div className="w-[76px] h-[76px] rounded-[20px] bg-white/10" />
            <div className="h-5 w-32 rounded bg-white/10" />
            <div className="h-3 w-20 rounded bg-white/5" />
            <div className="flex items-center gap-2 pt-0.5">
              <div className="h-6 w-6 rounded-full bg-white/5" />
              <div className="h-6 w-6 rounded-full bg-white/5" />
              <div className="h-6 w-6 rounded-full bg-white/5" />
            </div>
          </div>
          <div className="pt-3 border-t border-white/10 space-y-3">
            <div className="flex flex-col items-center gap-1">
              <div className="h-8 w-28 rounded bg-white/10" />
              <div className="h-2.5 w-14 rounded bg-white/5" />
            </div>
            <div className="pt-2 border-t border-white/10 flex items-end justify-between">
              <div className="h-7 w-16 rounded bg-white/5" />
              <div className="h-7 w-16 rounded bg-white/5" />
            </div>
          </div>
          <div className="pt-2.5 border-t border-white/10">
            <div className="h-[80px] w-full rounded-xl bg-white/[0.04]" />
          </div>
        </div>
      </div>
    </div>
  );
}
