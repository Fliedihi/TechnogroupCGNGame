# One Night in Cologne

A small phone game for a Cologne techno friend group: pick a character, walk the city, take the tram between clubs before the night ends.

Everything in the game is fiction. It is not connected to or endorsed by any club named in it.

## Run it

    npm install
    npm run dev      # open the printed address
    npm test
    npm run build && npm run preview
    node scripts/smoke.cjs   # plays it on an emulated phone (needs Playwright)
    node scripts/smoke-edges.cjs  # two-thumb and last-energy cases (preview running)

Pushing to `main` publishes the game with GitHub Pages (Settings > Pages > Source: GitHub Actions).

## Map data

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). `src/data/cologne.json` is derived from OpenStreetMap and available under the [Open Database Licence](https://opendatacommons.org/licenses/odbl/). Rebuild it with `node scripts/build-map.mjs`.

## Design

See `docs/superpowers/`.
