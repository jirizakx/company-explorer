import { Search, Building2, TrendingUp } from 'lucide-react';

interface Props {
  query: string;
  onQueryChange: (v: string) => void;
  total: number | null;
  loading: boolean;
  hasSearched: boolean;
}

export default function SearchHeader({ query, onQueryChange, total, loading, hasSearched }: Props) {
  return (
    <header className="relative overflow-hidden">
      {/* Czech red accent line */}
      <div className="absolute top-0 left-0 right-0 h-[2px] z-10 bg-czech-red" />

      {/* Dot-grid background */}
      <div
        className="absolute inset-0 bg-navy-950"
        style={{
          backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px)`,
          backgroundSize: '28px 28px',
        }}
      />

      {/* Radial gradient overlay — dark vignette */}
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(10,15,30,0) 0%, rgba(10,15,30,0.85) 100%)',
        }}
      />

      {/* Czech red glow at top */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[200px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at top, rgba(215,38,61,0.12) 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-16 pb-10">
        {/* Logo / Brand */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-9 h-9 rounded-lg bg-czech-red/20 border border-czech-red/30 flex items-center justify-center">
            <Building2 size={18} className="text-czech-red" />
          </div>
          <span className="font-display text-sm font-semibold tracking-widest text-white/40 uppercase">
            Czech Company Explorer
          </span>
        </div>

        {/* Hero title */}
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-4">
          Prozkoumejte{' '}
          <span
            className="relative"
            style={{
              background: 'linear-gradient(135deg, #fff 0%, rgba(215,38,61,0.9) 60%, rgba(17,69,126,0.9) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            české firmy
          </span>
        </h1>
        <p className="text-white/40 text-base sm:text-lg mb-10 max-w-xl">
          Prohledávejte obchodní rejstřík — vedení, vlastníci, kontakty a finanční záznamy
          ze&nbsp;státních registrů v reálném čase.
        </p>

        {/* Search input */}
        <div className="relative group">
          <div className="absolute inset-0 rounded-xl bg-czech-red/20 blur-md opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none" />
          <div className="relative flex items-center gap-3 bg-white/[0.06] border border-white/[0.12] rounded-xl px-4 py-3.5 focus-within:border-white/30 focus-within:bg-white/[0.09] transition-all duration-200">
            <Search size={20} className="text-white/40 flex-shrink-0" />
            <input
              type="text"
              value={query}
              onChange={e => onQueryChange(e.target.value)}
              placeholder={'Název firmy, např. \u201eŠkoda\u201c, \u201eSeznam.cz\u201c\u2026'}
              className="flex-1 bg-transparent text-white placeholder-white/30 focus:outline-none text-base"
              autoFocus
              autoComplete="off"
              spellCheck={false}
            />
            {loading && (
              <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white/60 animate-spin flex-shrink-0" />
            )}
          </div>
        </div>

        {/* Stats bar */}
        {hasSearched && !loading && total !== null && (
          <div className="mt-4 flex items-center gap-2 text-sm animate-fade-in">
            <TrendingUp size={14} className="text-czech-red" />
            <span className="text-white/50">
              Nalezeno{' '}
              <span className="text-white font-medium">{total.toLocaleString('cs-CZ')}</span>
              {' '}výsledků
            </span>
          </div>
        )}
        {hasSearched && loading && (
          <div className="mt-4 h-5 w-48 rounded bg-white/[0.05] animate-pulse" />
        )}
      </div>
    </header>
  );
}
