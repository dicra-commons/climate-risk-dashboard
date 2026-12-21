# DiCRA Climate Risk Dashboard

District map of climate hazards in India: drought, floods, cyclones, heat, landslides, forest fire, earthquakes and more, with a combined risk score.
Live at [dicra.nabard.org/climate](https://dicra.nabard.org/climate/).

## Features

- One map per hazard and one for the overall risk
- Risk profile for each district, with a PDF export
- Analytics page to compare districts
- Methodology page that explains the scores

## Architecture

```mermaid
flowchart LR
    user[Browser] --> app[React app]
    app -->|district scores and shapes, PMTiles| data[Object storage behind a CDN]
    app -->|district list, climate trend| api[DiCRA API]
```

The app is a static single page application. The hazard scores are stored inside PMTiles archives together with the district shapes, so the map and the profile page read them without a database. The district list and the climate trend chart come from the API.

| Folder | What it holds |
|---|---|
| `src/pages` | home page with the map |
| `src/components/Map` | hazard map and basemaps |
| `src/components/DistrictProfile` | district risk profile and PDF export |
| `src/components/Analytics` | district comparison |
| `src/components/Methodology` | how the scores are made |
| `src/utils/pmtilesHelper.ts` | reads district values from the PMTiles archive |

## Technology stack

| Area | Used |
|---|---|
| Language | TypeScript 5.9 |
| Framework | React 19, React Router 7 |
| Build | Vite 7 |
| Styling | Tailwind CSS 4, Lucide icons |
| Maps | MapLibre GL JS 6, PMTiles, Turf.js |
| Charts | Recharts |
| Export | jsPDF, html2canvas |

## Run it locally

You need Node.js 22 or 20.19 and later.

```bash
npm install
npm run dev
```

This app needs no keys.

## Build

There are two build targets, each with its own committed settings file that holds public addresses only.

```bash
npm run build:prod       # reads .env.production, writes dist/
npm run build:preprod    # reads .env.preprod, writes dist-preprod/
```

Each build ends with `scripts/check-build.mjs`, which stops when a required setting is missing or when the output belongs to the other target.
To host your own copy, change the addresses in the settings files and the base path in `package.json`, and replace the analytics IDs in `index.html` with your own.

## Licence

The code is under the [MIT licence](LICENSE). Names, logos, fonts and third party data keep their own terms.
