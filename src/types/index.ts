export interface AresCompany {
  ico: string;
  obchodniJmeno: string;
  sidlo?: {
    textovaAdresa?: string;
    nazevObce?: string;
    nazevUlice?: string;
    cisloDomovni?: number;
    psc?: string;
  };
  pravniForma?: string;
  czNace?: string;
  czNace2008?: string;
  datumVzniku?: string;
  datumZapisu?: string;
  dic?: string;
  kategorieSubjektu?: string;
}

export interface AresSearchResult {
  pocetCelkem: number;
  ekonomickeSubjekty: AresCompany[];
}

export interface ManagementMember {
  role: string;
  name: string;
  address?: string;
  from?: string;
}

export interface Shareholder {
  name: string;
  share?: string;
  contribution?: string;
}

export interface CompanyDetail extends AresCompany {
  management: ManagementMember[];
  shareholders: Shareholder[];
}

export interface ScrapedContact {
  name: string;
  role?: string;
  phone?: string;
  email?: string;
}

export interface SearchFilters {
  query: string;
  city: string;
  legalForm: string;
  sort: string;
  page: number;
}

export const SORT_OPTIONS = [
  { value: 'obchodniJmeno',  label: 'Název A→Z' },
  { value: '-obchodniJmeno', label: 'Název Z→A' },
  { value: '-ico',           label: 'Nejnovější' },
  { value: 'ico',            label: 'Nejstarší' },
  { value: 'nazevObce',      label: 'Dle města' },
];

export const LEGAL_FORM_LABELS: Record<string, string> = {
  '112': 's.r.o.',
  '121': 'a.s.',
  '301': 'státní podnik',
  '325': 'OP',
  '421': 'z.s.',
  '801': 'obec',
  '101': 'OSVČ / FO',
  '113': 'k.s.',
  '111': 'v.o.s.',
};

export const LEGAL_FORM_OPTIONS = [
  { value: '112', label: 's.r.o.' },
  { value: '121', label: 'a.s.' },
  { value: '101', label: 'OSVČ' },
  { value: '421', label: 'spolek' },
];
