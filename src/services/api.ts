import type { AresSearchResult, CompanyDetail, ScrapedContact, SearchFilters } from '../types';

const BASE = '/api';

export class TooManyResultsError extends Error {
  count: number | null;
  constructor(count: number | null) {
    super('too_many_results');
    this.name = 'TooManyResultsError';
    this.count = count;
  }
}

export async function searchCompanies(filters: SearchFilters): Promise<AresSearchResult> {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.city) params.set('city', filters.city);
  if (filters.legalForm) params.set('legalForm', filters.legalForm);
  if (filters.sort) params.set('sort', filters.sort);
  params.set('page', String(filters.page));

  const res = await fetch(`${BASE}/companies/search?${params}`);

  if (res.status === 422) {
    const body = await res.json();
    throw new TooManyResultsError(body.count ?? null);
  }

  if (!res.ok) throw new Error('Search failed');
  return res.json();
}

export async function getCompanyDetail(ico: string): Promise<CompanyDetail> {
  const res = await fetch(`${BASE}/companies/${ico}`);
  if (!res.ok) throw new Error('Detail fetch failed');
  return res.json();
}

export async function scrapeContacts(ico: string): Promise<ScrapedContact[]> {
  try {
    const res = await fetch(`${BASE}/companies/${ico}/scrape`);
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}
