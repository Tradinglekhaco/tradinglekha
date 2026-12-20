export default function PersonaLoading() {
  return (
    <div className="min-h-screen w-full bg-background flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-2xl rounded-3xl border border-border/60 bg-card/80 p-6 sm:p-8 space-y-6 animate-pulse shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-secondary/70 shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="h-5 w-40 rounded-lg bg-secondary/70" />
            <div className="h-3.5 w-28 rounded-lg bg-secondary/50" />
          </div>
          <div className="h-9 w-24 rounded-xl bg-secondary/60 shrink-0" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="h-20 rounded-2xl bg-secondary/50" />
          <div className="h-20 rounded-2xl bg-secondary/50" />
          <div className="h-20 rounded-2xl bg-secondary/50" />
          <div className="h-20 rounded-2xl bg-secondary/50" />
        </div>
        <div className="h-36 w-full rounded-2xl bg-secondary/40" />
      </div>
    </div>
  );
}
