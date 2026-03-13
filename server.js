import express from 'express';
import cors from 'cors';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || (process.env.NODE_ENV === 'production' ? 8080 : 3001);

const ARES_BASE = 'https://ares.gov.cz/ekonomicke-subjekty-v-be/rest';

const SCRAPE_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

// ── Middleware ──────────────────────────────────────────────────────────────

app.use(cors());
app.use(express.json());

// ── Helpers ─────────────────────────────────────────────────────────────────

function formatAddress(sidlo) {
  if (!sidlo) return null;
  if (sidlo.textovaAdresa) return sidlo.textovaAdresa;
  const parts = [];
  if (sidlo.nazevUlice) {
    parts.push(sidlo.cisloDomovni
      ? `${sidlo.nazevUlice} ${sidlo.cisloDomovni}`
      : sidlo.nazevUlice);
  }
  if (sidlo.nazevObce) parts.push(sidlo.nazevObce);
  if (sidlo.psc) parts.push(sidlo.psc);
  return parts.join(', ') || null;
}

function getPersonName(fo) {
  // fo = fyzickaOsoba object
  if (!fo) return '';
  const parts = [];
  if (fo.titulPred) parts.push(fo.titulPred);
  if (fo.jmeno) parts.push(fo.jmeno);
  if (fo.prijmeni) parts.push(fo.prijmeni);
  if (fo.titulZa) parts.push(fo.titulZa);
  return parts.join(' ').trim();
}

function getMemberName(person) {
  if (!person) return '';
  if (person.obchodniJmeno) return person.obchodniJmeno;
  return getPersonName(person.fyzickaOsoba || person);
}

function parseCzDate(str) {
  if (!str) return undefined;
  // ARES returns ISO 8601 strings like "2010-05-12" or "2010-05-12T00:00:00"
  return str.split('T')[0];
}

function extractManagement(vrData) {
  const members = [];
  const zaznamy = vrData?.zaznamy ?? [];

  const processOrgany = (organy, defaultLabel) => {
    for (const organ of organy ?? []) {
      const organName = organ.nazevOrganu ?? defaultLabel;
      for (const member of organ.clenoveOrganu ?? []) {
        // Skip historically deleted members (datumVymazu present)
        if (member.datumVymazu) continue;
        const fo = member.fyzickaOsoba;
        const po = member.pravnickaOsoba;
        const name = fo ? getPersonName(fo) : (po?.obchodniJmeno ?? '');
        members.push({
          role: member.clenstvi?.funkce?.nazev ?? organName,
          name,
          address: formatAddress(fo?.adresa ?? po?.adresa) ?? undefined,
          from: parseCzDate(member.clenstvi?.funkce?.vznikFunkce),
        });
      }
    }
  };

  for (const zaznam of zaznamy) {
    processOrgany(zaznam.statutarniOrgany, 'Statutární orgán');
    processOrgany(zaznam.ostatniOrgany, 'Orgán');
  }
  return members;
}

function extractShareholders(vrData) {
  const shareholders = [];
  const zaznamy = vrData?.zaznamy ?? [];
  const seen = new Set();

  for (const zaznam of zaznamy) {
    // spolecnici: zaznam.spolecnici is an array of groups, each with a .spolecnik array
    for (const group of zaznam.spolecnici ?? []) {
      for (const sp of group.spolecnik ?? []) {
        if (sp.datumVymazu) continue; // skip deleted
        const fo = sp.osoba?.fyzickaOsoba;
        const po = sp.osoba?.pravnickaOsoba;
        const name = fo ? getPersonName(fo) : (po?.obchodniJmeno ?? '–');
        if (seen.has(name)) continue;
        seen.add(name);

        // Get the most recent podil (no datumVymazu)
        const podil = (sp.podil ?? []).find(p => !p.datumVymazu) ?? sp.podil?.[0];
        const shareSize = podil?.velikostPodilu;
        let shareStr;
        if (shareSize) {
          shareStr = shareSize.typObnos === 'PROCENTA'
            ? `${shareSize.hodnota} %`
            : shareSize.hodnota;
        }
        const contribution = podil?.vklad?.hodnota
          ? `${podil.vklad.hodnota} CZK`
          : undefined;

        shareholders.push({ name, share: shareStr, contribution });
      }
    }
    // akcionari (for a.s.)
    for (const ak of zaznam.akcionari ?? []) {
      if (ak.datumVymazu) continue;
      const fo = ak.fyzickaOsoba;
      const po = ak.pravnickaOsoba;
      const name = fo ? getPersonName(fo) : (po?.obchodniJmeno ?? '–');
      shareholders.push({ name, share: ak.velikostPodilu ?? undefined });
    }
  }
  return shareholders;
}

// ── API Routes ───────────────────────────────────────────────────────────────

/**
 * GET /api/companies/search
 * Query params: q, city, legalForm, page
 */
app.get('/api/companies/search', async (req, res) => {
  try {
    const { q = '', city = '', legalForm = '', sort = 'obchodniJmeno', page = '0' } = req.query;
    const pageNum = Math.max(0, parseInt(page, 10) || 0);
    const PAGE_SIZE = 20;

    const ALLOWED_SORT = new Set(['obchodniJmeno', '-obchodniJmeno', 'ico', '-ico', 'nazevObce', 'pravniForma']);
    const razeni = ALLOWED_SORT.has(sort) ? sort : 'obchodniJmeno';
    const ageSort = sort === 'ico' || sort === '-ico';

    // For age-based sort: fetch entire result set (≤1000, ARES's own cap) so we can
    // sort globally by datumVzniku rather than per-page.
    const body = {
      start: ageSort ? 0 : pageNum * PAGE_SIZE,
      pocet: ageSort ? 1000 : PAGE_SIZE,
      razeni: [ageSort ? 'obchodniJmeno' : razeni], // age sort handled client-side below
    };

    if (q) body.obchodniJmeno = q;
    if (city) body.sidlo = { textovaAdresa: city };
    if (legalForm) body.pravniForma = [legalForm];

    const axiosCfg = {
      headers: { 'Content-Type': 'application/json; charset=utf-8', Accept: 'application/json' },
      timeout: 20000,
      validateStatus: (s) => s < 500,
    };

    const { data } = await axios.post(`${ARES_BASE}/ekonomicke-subjekty/vyhledat`, body, axiosCfg);

    if (data.subKod === 'VYSTUP_PRILIS_MNOHO_VYSLEDKU') {
      const countMatch = data.popis?.match(/\(([0-9\s\u00a0]+)\)/);
      const count = countMatch ? countMatch[1].replace(/\s|\u00a0/g, '') : null;
      return res.status(422).json({ error: 'too_many_results', count: count ? parseInt(count, 10) : null });
    }
    if (data.kod === 'CHYBA_VSTUPU') {
      return res.status(400).json({ error: 'invalid_query', detail: data.popis });
    }

    let all = data.ekonomickeSubjekty ?? [];
    const total = data.pocetCelkem ?? 0;

    if (ageSort) {
      // Sort the full list by datumVzniku, falling back to ICO as a proxy
      const desc = sort === '-ico';
      all = all.slice().sort((a, b) => {
        const da = a.datumVzniku ?? a.ico ?? '';
        const db = b.datumVzniku ?? b.ico ?? '';
        return desc ? db.localeCompare(da) : da.localeCompare(db);
      });
      // Slice to the requested page
      all = all.slice(pageNum * PAGE_SIZE, (pageNum + 1) * PAGE_SIZE);
    }

    res.json({ pocetCelkem: total, ekonomickeSubjekty: all });
  } catch (err) {
    console.error('[search] error:', err?.response?.status, err?.message);
    res.status(502).json({ error: 'Search failed', detail: err?.message });
  }
});

/**
 * GET /api/companies/:ico
 * Returns merged ARES detail + VR management/shareholders
 */
app.get('/api/companies/:ico', async (req, res) => {
  const { ico } = req.params;
  if (!/^\d{8}$/.test(ico)) {
    return res.status(400).json({ error: 'Invalid ICO format' });
  }

  try {
    const [detailRes, vrRes] = await Promise.allSettled([
      axios.get(`${ARES_BASE}/ekonomicke-subjekty/${ico}`, {
        headers: { Accept: 'application/json' },
        timeout: 15000,
      }),
      axios.get(`${ARES_BASE}/ekonomicke-subjekty-vr/${ico}`, {
        headers: { Accept: 'application/json' },
        timeout: 15000,
      }),
    ]);

    if (detailRes.status === 'rejected') {
      throw new Error(`ARES detail fetch failed: ${detailRes.reason?.message}`);
    }

    const detail = detailRes.value.data;
    const vrData = vrRes.status === 'fulfilled' ? vrRes.value.data : null;

    const company = {
      ...detail,
      management: extractManagement(vrData),
      shareholders: extractShareholders(vrData),
    };

    res.json(company);
  } catch (err) {
    console.error('[detail] error:', err?.response?.status, err?.message);
    res.status(502).json({ error: 'Company detail fetch failed', detail: err?.message });
  }
});

/**
 * GET /api/companies/:ico/scrape
 * Scrapes kurzy.cz for contact info. Returns [] on any failure.
 */
app.get('/api/companies/:ico/scrape', async (req, res) => {
  const { ico } = req.params;
  if (!/^\d{8}$/.test(ico)) {
    return res.json([]);
  }

  try {
    const url = `https://rejstrik-firem.kurzy.cz/${ico}/`;
    const { data: html } = await axios.get(url, {
      headers: {
        'User-Agent': SCRAPE_USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'cs,en;q=0.5',
        Referer: 'https://www.kurzy.cz/',
      },
      timeout: 10000,
      maxRedirects: 5,
    });

    const $ = cheerio.load(html);
    const contacts = [];

    // Try multiple selectors — kurzy.cz structure can vary
    // Strategy 1: .firma-kontakty section
    $('.firma-kontakty .kontakt, .firma-kontakty li').each((_, el) => {
      const text = $(el).text().trim();
      if (!text) return;
      const phoneMatch = text.match(/(\+420[\s\d]{9,}|\b\d{3}[\s-]?\d{3}[\s-]?\d{3}\b)/);
      const emailMatch = text.match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
      if (phoneMatch || emailMatch) {
        contacts.push({
          name: '',
          phone: phoneMatch?.[0]?.replace(/\s+/g, '') ?? undefined,
          email: emailMatch?.[0] ?? undefined,
        });
      }
    });

    // Strategy 2: generic table rows that look like person/contact data
    if (contacts.length === 0) {
      $('table tr, .person-row, .vedeni tr').each((_, el) => {
        const cells = $(el).find('td');
        if (cells.length >= 2) {
          const name = $(cells[0]).text().trim();
          const roleOrInfo = $(cells[1]).text().trim();
          const allText = $(el).text();
          const phoneMatch = allText.match(/(\+420[\s\d]{9,}|\b\d{3}[\s-]?\d{3}[\s-]?\d{3}\b)/);
          const emailMatch = allText.match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
          if ((phoneMatch || emailMatch) && name) {
            contacts.push({
              name,
              role: roleOrInfo || undefined,
              phone: phoneMatch?.[0]?.replace(/\s+/g, '') ?? undefined,
              email: emailMatch?.[0] ?? undefined,
            });
          }
        }
      });
    }

    // Strategy 3: scan page body for any phone/email patterns near names
    if (contacts.length === 0) {
      const bodyText = $('body').text();
      const emailRegex = /[\w.+-]+@[\w-]+\.[a-z]{2,}/gi;
      const phoneRegex = /(\+420\s?\d{3}\s?\d{3}\s?\d{3}|\b\d{3}\s?\d{3}\s?\d{3}\b)/g;
      const emails = [...bodyText.matchAll(emailRegex)].map(m => m[0]);
      const phones = [...bodyText.matchAll(phoneRegex)].map(m => m[0].replace(/\s+/g, ''));

      const maxItems = Math.max(emails.length, phones.length);
      for (let i = 0; i < Math.min(maxItems, 5); i++) {
        contacts.push({
          name: '',
          phone: phones[i] ?? undefined,
          email: emails[i] ?? undefined,
        });
      }
    }

    res.json(contacts.slice(0, 10));
  } catch (err) {
    // Graceful fallback — scraping is best-effort
    console.warn('[scrape] failed for ICO', ico, ':', err?.message);
    res.json([]);
  }
});

// ── Static file serving (production) ────────────────────────────────────────

if (process.env.NODE_ENV === 'production') {
  const distPath = join(__dirname, 'dist');
  if (existsSync(distPath)) {
    app.use(express.static(distPath));
    // SPA fallback — serve index.html for all non-API routes
    app.get('*', (req, res) => {
      if (!req.path.startsWith('/api')) {
        res.sendFile(join(distPath, 'index.html'));
      }
    });
  } else {
    console.warn('[server] dist/ not found — static serving disabled');
  }
}

// ── Start ────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`[server] Czech Company Explorer running on port ${PORT}`);
  console.log(`[server] NODE_ENV=${process.env.NODE_ENV ?? 'development'}`);
});
