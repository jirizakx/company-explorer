# Czech Company Explorer — Technical Context

## AI Tooling
Claude code was used to generate most of the codebase and infrastructure.

## Data Sources

### 1. ARES API v3 (ares.gov.cz)
The primary data source. A free, publicly accessible REST API maintained by the Czech Ministry of Finance.

**What it provides:**
- Company search by name, city, legal form (`POST /ekonomicke-subjekty/vyhledat`)
- Company detail: address, ICO, DIC, legal form, registration dates, CZ-NACE industry code (`GET /ekonomicke-subjekty/{ico}`)
- Management and shareholders via the VR (Veřejný rejstřík) endpoint (`GET /ekonomicke-subjekty-vr/{ico}`)

**Why ARES:** It is the canonical official source, requires no authentication, has no rate-limit documentation (though aggressive scraping would be irresponsible), and returns structured JSON.

### 2. kurzy.cz (scraping)
A popular Czech financial portal that aggregates company contact information. There is no public API, so this app scrapes the HTML with `cheerio`.

**What it provides:** Contact details (phones, emails) for some companies — quality varies by company and is crowd-sourced.

**Limitation:** Scraping is inherently fragile. kurzy.cz may change their markup at any time, block our requests, or return no useful data. All scraping failures are handled gracefully — the Contacts tab simply shows "not found" rather than an error.

### 3. or.justice.cz (link only)
The Czech Commercial Register (obchodní rejstřík). No API is available. This app only generates deep-links to the company's public profile where users can download annual reports, deeds of incorporation, and financial statements in PDF.

---

## What Was Achievable vs Not Achievable

### Achievable with Free APIs
- Full-text company search by name
- Filtering by city and legal form
- Company detail: address, IDs, industry code, dates
- Management/board members (for s.r.o. and companies in VR)
- Shareholders / společníci (for s.r.o. with < ~10 shareholders)
- Links to annual reports and financial documents
- Best-effort contact scraping

### Not Achievable via Free Public API
- **Revenue / turnover filtering or display** — Financial figures (tržby, zisk, EBITDA) are not exposed by ARES or any other free government API. They exist only in PDF annual reports filed with or.justice.cz. Structured extraction would require OCR or a paid data provider (e.g., Amadeus, Bisnode, Albertina).
- **Real-time employee count** — The `kategorieSubjektu` field in ARES gives a coarse size bucket (micro/small/medium/large) based on self-declaration, not live headcount.
- **Shareholder data for a.s.** — Czech joint-stock company (a.s.) shareholder registers are not public by law when shares are issued as bearer shares.
- **Historical management changes timeline** — VR only returns the current state.

---

## Technical Decisions

### Express as API Proxy
The ARES API and kurzy.cz do not send CORS headers that would allow a browser to call them directly from `localhost` or a different origin. Running an Express server as a proxy layer solves this without any browser extensions or workarounds.

### Cheerio for Scraping
`cheerio` provides a jQuery-like API for parsing HTML in Node.js. It is lightweight, fast, and battle-tested for server-side scraping. The scraper uses multiple fallback selector strategies to maximise the chance of extracting contact data from different page layouts.

### Vite + React + TypeScript
Vite offers near-instant HMR in development and produces optimised bundles. TypeScript ensures the ARES API response shapes are documented and type-safe throughout the codebase.

### Tailwind CSS + Glass Morphism
Tailwind utility classes make it fast to iterate on the dark navy design. The glass-morphism aesthetic (`bg-white/[0.03]`, `backdrop-blur`) works well on dark backgrounds and is GPU-accelerated.

### Dual-mode server (dev / prod)
In development Vite runs on 5173 and proxies `/api` to Express on 3001, enabling HMR. In production a single Express process serves the pre-built `dist/` as static files and handles `/api` routes, making it trivial to deploy as a single container to Cloud Run.

---

## Known Limitations

1. **Scraping fragility**: kurzy.cz contact scraping may yield empty results. It is explicitly labelled "best-effort" in the UI.
2. **ARES rate limits**: Undocumented rate limits may apply during peak hours. The UI shows a user-friendly error rather than crashing.
3. **VR data coverage**: Not all companies are in the Veřejný rejstřík — sole traders (OSVČ) and some older entities may have no management/shareholder data.
4. **Pagination cap**: ARES caps results at 1000 per query (50 pages × 20). Users with very broad searches should add filters.
5. **No revenue data**: As explained above, this is a fundamental API limitation, not a missing feature.
