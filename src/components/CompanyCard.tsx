import { MapPin, Hash, Calendar, ChevronRight, Briefcase } from 'lucide-react';
import type { AresCompany } from '../types';
import { LEGAL_FORM_LABELS } from '../types';

interface Props {
  company: AresCompany;
  onClick: () => void;
  isSelected: boolean;
}

function formatAddress(sidlo: AresCompany['sidlo']): string | null {
  if (!sidlo) return null;
  if (sidlo.textovaAdresa) return sidlo.textovaAdresa;
  const parts: string[] = [];
  if (sidlo.nazevUlice) {
    parts.push(sidlo.cisloDomovni
      ? `${sidlo.nazevUlice} ${sidlo.cisloDomovni}`
      : sidlo.nazevUlice);
  }
  if (sidlo.nazevObce) parts.push(sidlo.nazevObce);
  if (sidlo.psc) parts.push(sidlo.psc);
  return parts.join(', ') || null;
}

function legalFormBadgeClass(code: string | undefined): string {
  switch (code) {
    case '112': return 'bg-blue-500/15 text-blue-300 border border-blue-500/25';
    case '121': return 'bg-purple-500/15 text-purple-300 border border-purple-500/25';
    case '101': return 'bg-orange-500/15 text-orange-300 border border-orange-500/25';
    case '421': return 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25';
    case '301': return 'bg-sky-500/15 text-sky-300 border border-sky-500/25';
    case '801': return 'bg-teal-500/15 text-teal-300 border border-teal-500/25';
    default:    return 'bg-white/[0.06] text-white/50 border border-white/10';
  }
}

function formatDate(iso: string | undefined): string | null {
  if (!iso) return null;
  const d = iso.split('T')[0];
  const [y, m, day] = d.split('-');
  if (!y || !m || !day) return null;
  return `${day}.${m}.${y}`;
}

export default function CompanyCard({ company, onClick, isSelected }: Props) {
  const address = formatAddress(company.sidlo);
  const legalLabel = company.pravniForma ? LEGAL_FORM_LABELS[company.pravniForma] : null;
  const nace = company.czNace2008 ?? company.czNace;
  const regDate = formatDate(company.datumZapisu ?? company.datumVzniku);

  return (
    <article
      onClick={onClick}
      className={[
        'group relative glass-card-hover p-4 flex flex-col gap-3 animate-slide-up',
        isSelected ? 'ring-1 ring-czech-red/50 bg-white/[0.06] border-white/[0.15]' : '',
      ].join(' ')}
    >
      {/* Top row: name + arrow */}
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-display font-semibold text-white text-sm leading-snug line-clamp-2 flex-1">
          {company.obchodniJmeno}
        </h2>
        <ChevronRight
          size={16}
          className="text-white/20 group-hover:text-white/60 group-hover:translate-x-0.5 transition-all duration-200 flex-shrink-0 mt-0.5"
        />
      </div>

      {/* Address */}
      {address && (
        <div className="flex items-center gap-1.5 text-white/40 text-xs">
          <MapPin size={11} className="flex-shrink-0 text-white/25" />
          <span className="truncate">{address}</span>
        </div>
      )}

      {/* Bottom row: badges */}
      <div className="flex items-center gap-2 flex-wrap mt-auto pt-1 border-t border-white/[0.05]">
        {/* ICO */}
        <div className="flex items-center gap-1 text-white/30 text-xs">
          <Hash size={10} />
          <span className="font-mono tabular-nums">{company.ico}</span>
        </div>

        {/* Legal form */}
        {legalLabel && (
          <span className={`badge text-[11px] ${legalFormBadgeClass(company.pravniForma)}`}>
            {legalLabel}
          </span>
        )}

        {/* NACE */}
        {nace && (
          <div className="flex items-center gap-1 text-white/25 text-xs ml-auto">
            <Briefcase size={10} />
            <span>{nace}</span>
          </div>
        )}

        {/* Registration date */}
        {regDate && !nace && (
          <div className="flex items-center gap-1 text-white/25 text-xs ml-auto">
            <Calendar size={10} />
            <span>{regDate}</span>
          </div>
        )}
      </div>
    </article>
  );
}
