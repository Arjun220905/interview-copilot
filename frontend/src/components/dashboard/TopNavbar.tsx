export default function TopNavBar() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-muted">Interview Copilot AI</p>
          <h1 className="truncate text-base font-semibold text-ink sm:text-lg">Live Interview Session</h1>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-accent bg-accent-soft px-3 py-1.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" />
          </span>
          <span className="text-xs font-medium text-accent">Session Live</span>
        </div>
      </div>
    </header>
  );
}
