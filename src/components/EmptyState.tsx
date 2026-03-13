import { Building2, SearchX, Landmark } from 'lucide-react';

interface Props {
  type: 'initial' | 'no-results';
  query?: string;
}

export default function EmptyState({ type, query }: Props) {
  if (type === 'initial') {
    return (
      <div className="max-w-2xl mx-auto text-center py-20 px-4 animate-fade-in">
        {/* Icon cluster */}
        <div className="relative inline-flex mb-8">
          <div className="w-20 h-20 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
            <Building2 size={36} className="text-white/20" />
          </div>
          <div className="absolute -top-2 -right-2 w-9 h-9 rounded-xl bg-czech-red/10 border border-czech-red/20 flex items-center justify-center">
            <Landmark size={16} className="text-czech-red/50" />
          </div>
        </div>

        <h2 className="font-display font-bold text-2xl text-white mb-3">
          Prohledejte obchodní rejstřík
        </h2>
        <p className="text-white/35 text-sm leading-relaxed max-w-md mx-auto mb-8">
          Zadejte název firmy do vyhledávacího pole výše. Vyhledáváme v databázi ARES — více než&nbsp;
          <span className="text-white/60">3 miliony subjektů</span> v&nbsp;reálném čase.
        </p>

        {/* Feature pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {[
            'Vedení a jednatelé',
            'Vlastnická struktura',
            'Kontakty',
            'Výroční zprávy',
            'Právní forma',
            'Datum vzniku',
          ].map(feature => (
            <span
              key={feature}
              className="text-xs text-white/30 px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.07]"
            >
              {feature}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="text-center py-20 px-4 animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mx-auto mb-5">
        <SearchX size={28} className="text-white/20" />
      </div>
      <h2 className="font-display font-semibold text-lg text-white mb-2">
        Žádné výsledky
      </h2>
      <p className="text-white/35 text-sm max-w-sm mx-auto">
        {query
          ? `Pro „${query}" nebyly nalezeny žádné firmy. Zkuste jiný název nebo odeberte filtry.`
          : 'Nebyla nalezena žádná firma. Zkuste jiné vyhledávání.'}
      </p>
    </div>
  );
}
