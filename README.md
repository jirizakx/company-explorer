# Czech Company Explorer

A visually rich web application for searching and exploring Czech companies using public data from the ARES government registry (v3 API) and supplementary scraping from kurzy.cz.

# Video Showcase:
https://www.loom.com/share/1dee14190278458bb2846a21efdea53a

# Deployed app link:
https://company-explorer-67094994007.europe-west1.run.app

---

## Project Overview

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Tailwind CSS (Vite) |
| Backend / proxy | Node.js + Express (ESM) |
| Data — search & detail | ARES API v3 (ares.gov.cz) |
| Data — contacts | kurzy.cz HTML scraping (best-effort) |
| Data — financials | or.justice.cz (deep link only) |
| Deployment | Docker multi-stage → Google Cloud Run (port 8080) |

**Features:**
- Full-text company search (name, city, legal form filter)
- Company detail panel: address, legal form, IDs, industry (CZ-NACE), registration dates
- Management / board members tab (from Veřejný rejstřík)
- Shareholders / owners tab
- Contacts tab (scraped from kurzy.cz — best-effort)
- Finance tab with links to annual reports (or.justice.cz)
- Keyboard navigation (Escape closes detail panel)
- Paginated search results (20 per page)

---

## Setup & Run

### Prerequisites
- Node.js 20+

### Install dependencies

```bash
npm install
```

### Development (Vite + Express concurrently)

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API server: http://localhost:3001
- Vite proxies `/api` requests to the Express server automatically.

### Production build

```bash
npm run build   # builds React app into dist/
npm start       # Express serves dist/ + handles /api on port 8080
```

### Docker (Cloud Run)

```bash
docker build -t company-explorer .
docker run -p 8080:8080 company-explorer
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` (dev) / `8080` (prod) | Port Express listens on |
| `NODE_ENV` | `development` | Set to `production` to enable static file serving |

---

## Known Issues

### Revenue / financial data not available
The ARES v3 API does not expose structured financial data (revenue, profit, EBITDA). These figures exist only in PDF annual reports filed with the Commercial Register (or.justice.cz). The Finance tab links directly to those documents. Structured financial data would require a paid provider (Amadeus, Bisnode, Albertina).

### Contact scraping fragility
kurzy.cz does not offer a public API. The contact data is scraped from HTML, which means:
- The selectors may break if kurzy.cz updates their layout.
- Some companies will return zero contacts.
- This is explicitly flagged as "best-effort" in the UI.

### Shareholders not available for a.s.
Czech law does not require public disclosure of shareholders in joint-stock companies (a.s.) with bearer shares. The Vlastníci tab will be empty for most a.s. entities.

### ARES pagination cap
ARES limits pagination to approximately 1,000 results per query. For broad searches, apply additional filters (city, legal form) to narrow results.

---

## What Could Be Done Differently

1. **Structured financial data** — integrate a paid provider (e.g., Creditcheck.cz, Bisnode) to display actual revenue figures and enable financial filtering.
2. **Better contact data** — hard to find, but legal ways could include commercial contact enrichment provider. Illegal or unethical ways might be cheaper.
3. **Caching layer** — add Redis or in-memory LRU cache on the Express side to reduce ARES API calls for repeated lookups.
4. **Search debounce tuning** — expose debounce delay as a config constant; 500ms is a good balance but some users may prefer faster or slower.
5. **Progressive loading** — load management and shareholders in parallel with the main detail, rather than waiting for both before rendering.
6. **Error boundary** — wrap the app in a React error boundary so a component crash doesn't take down the whole page.
7. **E2E tests** — add Playwright tests against the Express server with mocked ARES responses.
8. **Accessibility** — add proper `aria-label` attributes, focus management when panel opens/closes, and keyboard navigation for the company grid.

---

## Time Spent Estimate

| Task | Estimate |
|---|---|
| Architecture, thinking & data source research | ~1.5h |
| Vibe coding (in a backseat of a car) | ~0.5h |
| Vibe coding/Agentic engineering (with 27" monitor) | ~1h |
| Documentation | ~1h |
| Deployment | ~30min |
| **Total** | **~4.5h** |
