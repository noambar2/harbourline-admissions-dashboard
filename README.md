# Harbourline University — Admissions Dashboard

A Vue 3 dashboard for the admissions team of **Harbourline University**, a fictional Australian university. It tracks admissions tasks (applications, assessments, offers, acceptances and enrolments) by faculty, against service timeframes. It runs on fake data by default. The backend contract is in **[API_CONTRACT.md](API_CONTRACT.md)**.

> Portfolio piece: the organisation, people and numbers are all invented.

## Run it

```bash
npm install
cp .env.example .env    # mocks are on by default
npm run dev
```

`npm run build` type-checks the project and produces `dist/`.

## Stack

Vue 3 (`<script setup>` + TypeScript), Vite, Pinia (filter state), Vue Router, ECharts via `vue-echarts`. The layout is left-to-right English (en-AU, DD/MM/YYYY dates), using the Noto Sans font.

## Where things are

```
src/
  api/
    types.ts         ← request/response types (the contract)
    dashboard.ts     ← every backend call; switches between mocks and the real API
    http.ts          ← fetch wrapper (base URL, query string, errors, file download)
  mocks/             ← fake data and fake handlers (delete once the backend is live)
  stores/filters.ts  ← all dashboard filters: scope, date, filter menu, donut clicks
  composables/
    useFetch.ts      ← useDashboardData(): reloads a card when filters or refresh change
  components/
    layout/          ← navbar + applicant search
    filters/         ← filter menu, scope toggle, date picker, active chips
    kpi/             ← Score card + reusable donut card
    charts/          ← Faculties (drill-down bars) and Trend over time (lines)
    table/           ← Tasks tree table + KPI tooltip
  constants/colors.ts ← palette colours and the ⓘ texts on card titles
  styles/base.css    ← design tokens from the Figma palette
```

## How data flows

1. Every filter control writes to the Pinia store (`stores/filters.ts`).
2. Each card calls `useDashboardData(loader)`. Whenever the filters change, or the user presses refresh (🔄), the card calls its function in `api/dashboard.ts` with the full filter object.
3. `api/dashboard.ts` returns mock data while `VITE_USE_MOCKS=true`, and calls the real endpoint otherwise.

## Features

- **Navbar:** tabs, applicant search that suggests results as you type, and (fake-data mode only) an Admin / Regular user test toggle
- **Filter bar:**
  - an icon filter menu: collapsible radio groups with search and a visible scrollbar
  - the All admissions / Faculties / Central office toggle
  - a date picker for a day, a whole month or a whole year
  - labelled active-filter chips
  - refresh, with a "Data as at …" timestamp
- **Admin announcements:** banners on the home page. Admins create, edit and delete them with an expiry date; regular users can hide one until the next page load.
- **KPI cards:** clicking a donut slice or legend row filters the whole dashboard. Large totals are shortened (373K), with the exact number on hover.
- **Faculties:** stacked bars or score bars, drill-down with breadcrumbs, scrolls sideways when crowded
- **Trend over time:** Score, Parent score and a dashed Average line (in Tasks mode, Tasks and Parent tasks)
- **Tasks table:**
  - a tree of any depth
  - a generic per-column filter
  - show/hide columns
  - clickable counts and an eye icon that open the in-app report view
  - Excel export: an applicant list, or a summary report (summary sheet plus one sheet per lowest-level row)
- **Report view:**
  - task-type chips with counts
  - search
  - per-column filters
  - sorting and paging
  - Excel export of exactly what's shown
  - a shareable link (`?report=…&type=…`)
- **Full screen** for the table and both charts
- **Layouts:** wide (1280px and up) and narrow, plus loading and error (retry) states on every card

## Backend

`backend/` holds a working **FastAPI example server** that implements the whole contract, with an example database. See [backend/README.md](backend/README.md).

What the dashboard sends and receives:
- [API_CONTRACT.md](API_CONTRACT.md): the rules
- [API_EXAMPLES.md](API_EXAMPLES.md): real request/response examples for every endpoint

## Not designed yet

- The Applicant details and Users pages are placeholders
- The ⓘ texts on card titles are placeholder copy in `src/constants/colors.ts`

## Deploy (GitHub Pages)

Once published, it runs at `https://<user>.github.io/harbourline-admissions-dashboard/` on the mock data (the Vite `base` and the deploy workflow are set to `/harbourline-admissions-dashboard/`).

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the app and deploys it to GitHub Pages.
