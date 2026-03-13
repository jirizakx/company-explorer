import { useEffect, useState } from 'react';
import {
  X, Building2, Hash, MapPin, Calendar, Briefcase, Scale,
  Users, UserCheck, Phone, Mail, ExternalLink, FileText,
  ChevronRight, Globe, AlertCircle
} from 'lucide-react';
import type { CompanyDetail, ScrapedContact } from '../types';
import { LEGAL_FORM_LABELS } from '../types';
import { getCompanyDetail, scrapeContacts } from '../services/api';

interface Props {
  ico: string;
  onClose: () => void;
}

type Tab = 'prehled' | 'vedeni' | 'vlastnici' | 'kontakty' | 'finance';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'prehled',   label: 'Přehled',   icon: <Building2 size={14} /> },
  { id: 'vedeni',    label: 'Vedení',    icon: <UserCheck size={14} /> },
  { id: 'vlastnici', label: 'Vlastníci', icon: <Users size={14} /> },
  { id: 'kontakty',  label: 'Kontakty',  icon: <Phone size={14} /> },
  { id: 'finance',   label: 'Finance',   icon: <FileText size={14} /> },
];

function formatAddress(sidlo: CompanyDetail['sidlo']): string | null {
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

function formatDate(iso: string | undefined): string | null {
  if (!iso) return null;
  const d = iso.split('T')[0];
  const [y, m, day] = d.split('-');
  if (!y || !m || !day) return null;
  return `${day}.${m}.${y}`;
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-3 border-b border-white/[0.05]">
      <div className="text-white/25 mt-0.5 flex-shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-white/35 mb-0.5">{label}</div>
        <div className="text-sm text-white/80 break-words">{value}</div>
      </div>
    </div>
  );
}

export default function CompanyDetailPanel({ ico, onClose }: Props) {
  const [detail, setDetail] = useState<CompanyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('prehled');
  const [contacts, setContacts] = useState<ScrapedContact[] | null>(null);
  const [contactsLoading, setContactsLoading] = useState(false);

  useEffect(() => {
    setDetail(null);
    setLoading(true);
    setError(null);
    setActiveTab('prehled');
    setContacts(null);

    getCompanyDetail(ico)
      .then(d => setDetail(d))
      .catch(() => setError('Nepodařilo se načíst detail firmy.'))
      .finally(() => setLoading(false));
  }, [ico]);

  // Lazy-load contacts when tab is opened
  useEffect(() => {
    if (activeTab === 'kontakty' && contacts === null && !contactsLoading) {
      setContactsLoading(true);
      scrapeContacts(ico)
        .then(c => setContacts(c))
        .catch(() => setContacts([]))
        .finally(() => setContactsLoading(false));
    }
  }, [activeTab, ico, contacts, contactsLoading]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const address = detail ? formatAddress(detail.sidlo) : null;
  const legalLabel = detail?.pravniForma ? LEGAL_FORM_LABELS[detail.pravniForma] : null;
  const nace = detail?.czNace2008 ?? detail?.czNace;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-navy-950/70 backdrop-blur-[2px] z-40 animate-fade-in"
        onClick={onClose}
      />

      {/* Panel */}
      <aside className="fixed top-0 right-0 h-full w-full sm:w-[520px] z-50 flex flex-col bg-navy-800 border-l border-white/[0.08] shadow-2xl animate-slide-in-right overflow-hidden">
        {/* Czech red accent line */}
        <div className="absolute top-0 left-0 right-0 h-[2px] z-10 bg-czech-red" />

        {/* Gradient header */}
        <div
          className="relative pt-5 pb-5 px-6 flex-shrink-0"
          style={{
            background: 'linear-gradient(180deg, rgba(15,24,41,0.95) 0%, rgba(15,24,41,0.6) 100%)',
          }}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/[0.08] transition-all"
          >
            <X size={18} />
          </button>

          {loading ? (
            <div className="space-y-2 mt-2">
              <div className="h-6 w-3/4 bg-white/[0.06] rounded animate-pulse" />
              <div className="h-4 w-1/3 bg-white/[0.04] rounded animate-pulse" />
            </div>
          ) : error ? (
            <div className="flex items-center gap-2 text-czech-red mt-2">
              <AlertCircle size={16} />
              <span className="text-sm">{error}</span>
            </div>
          ) : detail ? (
            <div className="mt-1 pr-8">
              <h2 className="font-display font-bold text-white text-lg leading-tight mb-1.5">
                {detail.obchodniJmeno}
              </h2>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1 text-xs text-white/35">
                  <Hash size={11} />
                  <span className="font-mono">{detail.ico}</span>
                </span>
                {legalLabel && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-czech-blue/20 text-blue-300 border border-czech-blue/30">
                    {legalLabel}
                  </span>
                )}
                {detail.dic && (
                  <span className="text-xs text-white/30">DIC: {detail.dic}</span>
                )}
              </div>
            </div>
          ) : null}
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-0.5 px-4 py-2 border-b border-white/[0.06] flex-shrink-0 overflow-x-auto scrollbar-thin">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={[
                'flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150',
                activeTab === tab.id
                  ? 'bg-white/[0.08] text-white border border-white/[0.12]'
                  : 'text-white/40 hover:text-white/70 hover:bg-white/[0.04]',
              ].join(' ')}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto scrollbar-thin px-6 py-4">
          {loading && (
            <div className="space-y-3 animate-pulse">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-12 bg-white/[0.03] rounded-lg" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="text-center py-12 text-white/30 text-sm">{error}</div>
          )}

          {!loading && detail && (
            <>
              {/* ── Přehled ── */}
              {activeTab === 'prehled' && (
                <div className="space-y-0 animate-fade-in">
                  <DetailRow icon={<MapPin size={14} />} label="Sídlo" value={address} />
                  <DetailRow icon={<Scale size={14} />} label="Právní forma" value={legalLabel} />
                  <DetailRow icon={<Hash size={14} />} label="IČO" value={detail.ico} />
                  <DetailRow icon={<Hash size={14} />} label="DIČ" value={detail.dic} />
                  <DetailRow
                    icon={<Calendar size={14} />}
                    label="Datum vzniku"
                    value={formatDate(detail.datumVzniku)}
                  />
                  <DetailRow
                    icon={<Calendar size={14} />}
                    label="Datum zápisu"
                    value={formatDate(detail.datumZapisu)}
                  />
                  <DetailRow icon={<Briefcase size={14} />} label="CZ-NACE" value={nace} />
                  <DetailRow
                    icon={<Building2 size={14} />}
                    label="Kategorie subjektu"
                    value={detail.kategorieSubjektu}
                  />
                </div>
              )}

              {/* ── Vedení ── */}
              {activeTab === 'vedeni' && (
                <div className="animate-fade-in">
                  {detail.management.length === 0 ? (
                    <div className="text-center py-12 text-white/30">
                      <UserCheck size={32} className="mx-auto mb-3 opacity-30" />
                      <p className="text-sm">Vedení není v rejstříku dostupné</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {detail.management.map((m, i) => (
                        <div key={i} className="glass-card p-3.5 space-y-1">
                          <div className="font-medium text-sm text-white">{m.name || '–'}</div>
                          <div className="text-xs text-czech-red/80">{m.role}</div>
                          {m.address && (
                            <div className="flex items-center gap-1 text-xs text-white/30">
                              <MapPin size={10} />
                              {m.address}
                            </div>
                          )}
                          {m.from && (
                            <div className="flex items-center gap-1 text-xs text-white/25">
                              <Calendar size={10} />
                              od {formatDate(m.from)}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Vlastníci ── */}
              {activeTab === 'vlastnici' && (
                <div className="animate-fade-in">
                  {detail.shareholders.length === 0 ? (
                    <div className="text-center py-12 text-white/30">
                      <Users size={32} className="mx-auto mb-3 opacity-30" />
                      <p className="text-sm">Vlastníci nejsou v rejstříku dostupní</p>
                      <p className="text-xs mt-1 text-white/20">
                        Pro a.s. jsou akcionáři zpravidla neveřejní.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {detail.shareholders.map((s, i) => (
                        <div key={i} className="glass-card p-3.5 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-medium text-sm text-white truncate">{s.name}</div>
                            {s.contribution && (
                              <div className="text-xs text-white/30 mt-0.5">
                                Splaceno: {s.contribution}
                              </div>
                            )}
                          </div>
                          {s.share && (
                            <span className="text-xs font-medium bg-czech-blue/20 text-blue-300 border border-czech-blue/30 px-2 py-0.5 rounded-full flex-shrink-0">
                              {s.share}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Kontakty ── */}
              {activeTab === 'kontakty' && (
                <div className="animate-fade-in">
                  {contactsLoading && (
                    <div className="space-y-3">
                      <p className="text-xs text-white/30 mb-4">
                        Načítám kontakty z kurzy.cz…
                      </p>
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="h-14 bg-white/[0.03] rounded-lg animate-pulse" />
                      ))}
                    </div>
                  )}

                  {!contactsLoading && contacts !== null && contacts.length === 0 && (
                    <div className="text-center py-12 text-white/30">
                      <Phone size={32} className="mx-auto mb-3 opacity-30" />
                      <p className="text-sm">Kontakty nenalezeny</p>
                      <p className="text-xs mt-1 text-white/20">
                        Přímý odkaz na kurzy.cz v záložce Finance.
                      </p>
                    </div>
                  )}

                  {!contactsLoading && contacts && contacts.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-white/30 mb-3">
                        Zdroj: kurzy.cz (best-effort scraping)
                      </p>
                      {contacts.map((c, i) => (
                        <div key={i} className="glass-card p-3.5 space-y-1.5">
                          {c.name && <div className="font-medium text-sm text-white">{c.name}</div>}
                          {c.role && <div className="text-xs text-white/40">{c.role}</div>}
                          {c.phone && (
                            <a
                              href={`tel:${c.phone}`}
                              className="flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
                            >
                              <Phone size={12} />
                              {c.phone}
                            </a>
                          )}
                          {c.email && (
                            <a
                              href={`mailto:${c.email}`}
                              className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors"
                            >
                              <Mail size={12} />
                              {c.email}
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Finance ── */}
              {activeTab === 'finance' && (
                <div className="animate-fade-in space-y-4">
                  {/* Info note */}
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/[0.08] border border-amber-500/20">
                    <AlertCircle size={15} className="text-amber-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-200/70 leading-relaxed">
                      Finanční data (tržby, EBITDA, zisk) nejsou dostupná přes veřejné API.
                      Výroční zprávy naleznete v obchodním rejstříku.
                    </p>
                  </div>

                  {/* External links */}
                  <div className="space-y-2">
                    <p className="text-xs text-white/30 uppercase tracking-wider mb-3">
                      Zdroje dat
                    </p>

                    <ExternalLinkRow
                      icon={<FileText size={14} />}
                      title="Výroční zprávy & sbírka listin"
                      subtitle="or.justice.cz"
                      href={`https://or.justice.cz/ias/ui/rejstrik-$firma?typHledani=PODLE_ICO&ico=${ico}&jenPlatne=PLATNY`}
                    />
                    <ExternalLinkRow
                      icon={<Globe size={14} />}
                      title="Firemní profil (kurzy.cz)"
                      subtitle="rejstrik-firem.kurzy.cz"
                      href={`https://rejstrik-firem.kurzy.cz/${ico}/`}
                    />
                    <ExternalLinkRow
                      icon={<Building2 size={14} />}
                      title="Záznam v ARES"
                      subtitle="ares.gov.cz"
                      href={`https://ares.gov.cz/ekonomicke-subjekty?ico=${ico}`}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </>
  );
}

function ExternalLinkRow({
  icon,
  title,
  subtitle,
  href,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  href: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] hover:bg-white/[0.06] hover:border-white/[0.15] transition-all duration-200 group"
    >
      <div className="text-white/30 group-hover:text-white/60 transition-colors">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-white/70 group-hover:text-white transition-colors">{title}</div>
        <div className="text-xs text-white/30">{subtitle}</div>
      </div>
      <ChevronRight size={14} className="text-white/20 group-hover:text-white/50 group-hover:translate-x-0.5 transition-all duration-200" />
      <ExternalLink size={12} className="text-white/20 group-hover:text-white/40 transition-colors" />
    </a>
  );
}
