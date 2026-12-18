export default function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-brand-soft bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
        {/* 로고 마크 */}
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-dark shadow-card">
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 6h-2l-1 3h2l2.5 9h11l2-7h-13" />
            <circle cx="9.5" cy="20" r="1.2" />
            <circle cx="17" cy="20" r="1.2" />
          </svg>
        </div>
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-extrabold tracking-tight">FitCart</span>
            <span className="text-xs font-semibold text-brand">핏카트</span>
          </div>
          <p className="truncate text-xs text-ink-muted">내 통장에 딱 맞춘 결제 핏</p>
        </div>
      </div>
    </header>
  );
}
