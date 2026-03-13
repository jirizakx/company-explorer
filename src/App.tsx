import { useState, useEffect, useCallback, useRef } from 'react';
import type { AresCompany, SearchFilters } from './types';
import { searchCompanies, TooManyResultsError } from './services/api';
import SearchHeader from './components/SearchHeader';
import FilterBar from './components/FilterBar';
import CompanyCard from './components/CompanyCard';
import CompanyDetailPanel from './components/CompanyDetailPanel';
import EmptyState from './components/EmptyState';

const PAGE_SIZE = 20;

export default function App() {
  const [companies, setCompanies] = useState<AresCompany[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedICO, setSelectedICO] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    city: '',
    legalForm: '',
    sort: 'obchodniJmeno',
    page: 0,
  });

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const doSearch = useCallback(async (f: SearchFilters) => {
    // Don't search with empty filters
    if (!f.query && !f.city && !f.legalForm) {
      setCompanies([]);
      setTotal(null);
      setHasSearched(false);
      setLoading(false);
      return;
    }

    // Cancel previous request
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const result = await searchCompanies(f);
      setCompanies(result.ekonomickeSubjekty ?? []);
      setTotal(result.pocetCelkem ?? 0);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      if (err instanceof TooManyResultsError) {
        const hint = err.count ? ` (${err.count.toLocaleString('cs-CZ')} shod)` : '';
        setError(`Dotaz je příliš obecný${hint} — ARES povoluje max. 1 000 výsledků. Zpřesněte hledání přidáním dalšího slova nebo filtru.`);
      } else {
        setError('Nepodařilo se načíst výsledky. Zkuste to znovu.');
      }
      setCompanies([]);
      setTotal(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounce filter changes (reset to page 0 on query/city/legalForm change)
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      doSearch(filters);
    }, 500);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [filters, doSearch]);

  const handleFilterChange = (patch: Partial<SearchFilters>) => {
    setFilters(prev => ({
      ...prev,
      ...patch,
      // Reset page when non-page filters change
      page: 'page' in patch ? (patch.page ?? 0) : 0,
    }));
  };

  const handleResetFilters = () => {
    setFilters({ query: '', city: '', legalForm: '', sort: 'obchodniJmeno', page: 0 });
  };

  const totalPages = total !== null ? Math.ceil(total / PAGE_SIZE) : 0;
  const hasActiveFilters = !!(filters.city || filters.legalForm || filters.sort !== 'obchodniJmeno');

  return (
    <div className="min-h-screen bg-navy-900">
      <SearchHeader
        query={filters.query}
        onQueryChange={q => handleFilterChange({ query: q })}
        total={total}
        loading={loading}
        hasSearched={hasSearched}
      />

      {(hasSearched || hasActiveFilters) && (
        <FilterBar
          city={filters.city}
          legalForm={filters.legalForm}
          sort={filters.sort}
          total={total}
          loading={loading}
          onCityChange={city => handleFilterChange({ city })}
          onLegalFormChange={legalForm => handleFilterChange({ legalForm })}
          onSortChange={sort => handleFilterChange({ sort })}
          onReset={handleResetFilters}
          hasActiveFilters={hasActiveFilters}
        />
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {error && (
          <div className="mt-6 p-4 rounded-xl bg-czech-red/10 border border-czech-red/30 text-czech-red text-sm animate-fade-in">
            {error}
          </div>
        )}

        {loading && companies.length === 0 && (
          <div className="mt-10 flex flex-col gap-3 animate-fade-in">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-xl bg-white/[0.03] border border-white/[0.06] animate-pulse"
                style={{ animationDelay: `${i * 60}ms` }}
              />
            ))}
          </div>
        )}

        {!loading && hasSearched && companies.length === 0 && !error && (
          <EmptyState type="no-results" query={filters.query} />
        )}

        {!hasSearched && !loading && (
          <EmptyState type="initial" />
        )}

        {companies.length > 0 && (
          <>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 animate-fade-in">
              {companies.map(company => (
                <CompanyCard
                  key={company.ico}
                  company={company}
                  onClick={() => setSelectedICO(company.ico)}
                  isSelected={selectedICO === company.ico}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  disabled={filters.page === 0}
                  onClick={() => handleFilterChange({ page: filters.page - 1 })}
                  className="btn-ghost disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  ← Předchozí
                </button>
                <span className="text-white/40 text-sm px-3">
                  {filters.page + 1} / {totalPages}
                </span>
                <button
                  disabled={filters.page >= totalPages - 1}
                  onClick={() => handleFilterChange({ page: filters.page + 1 })}
                  className="btn-ghost disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  Další →
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {selectedICO && (
        <CompanyDetailPanel
          ico={selectedICO}
          onClose={() => setSelectedICO(null)}
        />
      )}
    </div>
  );
}
