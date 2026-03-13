import { MapPin, X, ArrowUpDown } from 'lucide-react';
import { LEGAL_FORM_OPTIONS, SORT_OPTIONS } from '../types';

interface Props {
  city: string;
  legalForm: string;
  sort: string;
  total: number | null;
  loading: boolean;
  onCityChange: (v: string) => void;
  onLegalFormChange: (v: string) => void;
  onSortChange: (v: string) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export default function FilterBar({
  city,
  legalForm,
  sort,
  total,
  loading,
  onCityChange,
  onLegalFormChange,
  onSortChange,
  onReset,
  hasActiveFilters,
}: Props) {
  return (
    <div className="sticky top-0 z-20 bg-navy-900/80 backdrop-blur-md border-b border-white/[0.06]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* City filter */}
          <div className="relative flex items-center">
            <MapPin size={14} className="absolute left-3 text-white/30 pointer-events-none" />
            <input
              type="text"
              value={city}
              onChange={e => onCityChange(e.target.value)}
              placeholder="Město…"
              className="input-base pl-8 py-2 text-sm w-36 sm:w-44"
            />
          </div>

          {/* Divider */}
          <div className="hidden sm:block w-px h-5 bg-white/10" />

          {/* Legal form toggles */}
          <div className="flex items-center gap-1.5">
            {LEGAL_FORM_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => onLegalFormChange(legalForm === opt.value ? '' : opt.value)}
                className={[
                  'text-xs font-medium px-3 py-1.5 rounded-lg border transition-all duration-150',
                  legalForm === opt.value
                    ? 'bg-czech-blue/30 border-czech-blue/60 text-white'
                    : 'bg-white/[0.04] border-white/[0.08] text-white/50 hover:text-white hover:bg-white/[0.08]',
                ].join(' ')}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Divider */}
          <div className="hidden sm:block w-px h-5 bg-white/10" />

          {/* Sort select */}
          <div className="relative flex items-center">
            <ArrowUpDown size={13} className="absolute left-3 text-white/30 pointer-events-none" />
            <select
              value={sort}
              onChange={e => onSortChange(e.target.value)}
              className="input-base pl-8 py-2 text-sm appearance-none cursor-pointer pr-8"
              style={{ backgroundImage: 'none' }}
            >
              {SORT_OPTIONS.map(o => (
                <option key={o.value} value={o.value} className="bg-navy-800 text-white">
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* Reset */}
          {hasActiveFilters && (
            <button
              onClick={onReset}
              className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white transition-colors ml-1"
            >
              <X size={13} />
              Resetovat
            </button>
          )}

          {/* Spacer + count */}
          <div className="flex-1" />
          {!loading && total !== null && (
            <span className="text-xs text-white/25 tabular-nums hidden sm:block">
              {total.toLocaleString('cs-CZ')} záznamů
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
