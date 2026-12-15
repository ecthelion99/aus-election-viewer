# Ballot Atlas

An independent static explorer of Victoria’s 2026 Legislative Assembly count. Results are a snapshot, not a live feed. See [PLAN.md](PLAN.md) for design notes.

## Local setup

Use Node 22.21+ (tested on Node 26.13) and npm from the repository root. No global npm packages, activation, Python environment, database or external API keys are required.

```sh
npm ci       # first setup or clean restore from package-lock.json
npm run dev  # open the local address printed by Vite
```

Like a project virtual environment, dependencies and executables live in `node_modules/`. `npm run` automatically uses `node_modules/.bin`. Node and npm themselves come from your existing runtime. `.npmrc` keeps the npm download cache under `.cache/npm/`. Use `npm root` and `npm config get cache` here to inspect the paths. Never use `sudo` or `npm install -g` for this project.

## Verification and release

```sh
npm run check
npm test
npm run build
npm run preview
```

`npm run build` creates `build/` for static hosting at the site root. No running backend is needed. `npm run test:e2e` automatically starts and stops a production preview for the tests; run it after building and with port 4173 free. On Linux it uses existing `/usr/bin/chromium` if present. Otherwise, keep Playwright's browser local too:

```sh
PLAYWRIGHT_BROWSERS_PATH=0 ./node_modules/.bin/playwright install chromium
PLAYWRIGHT_BROWSERS_PATH=0 npm run test:e2e
```

## Data and source code

- [VEC importer](tools/sources/vec/README.md): `npm run import:vec -- --refresh` requests the 88 district pages and their distribution links, caches raw inputs privately in `.cache/vec`, and validates published transfers before writing the public JSON. `npm run import:vec -- --offline` rebuilds from that cache. No scraping is needed to run the app.
- [Vicmap boundaries and attribution](tools/boundaries/README.md): `npm run import:boundaries` prepares the official 2022 boundary edition. Do not publish the raw cache. The optional independent Python check is not part of installation or the app.
- `static/data/vic-2026/`: summary, geometry and per-district files. Test and build after a refresh. Deploy the entire build together. If distributing publicly, review source reuse conditions. The default dataset is provisional and fixed-value test examples reflect its date.
- `src/lib/core/`: shared schema, number formatting and party styles. `src/lib/systems/single-member/`: pure replay and origin tracking. `src/lib/features/`: map, district details, replay controls and flow views. `src/routes/`: page, URL state and app-wide styles.
- Link example: `/?district=melbourne&step=5`. A district's `view=flows&origin=0` selects the first exclusion, indexed from zero. The map is independent of the selected replay step. Click the bay or use Clear selection for the district list. Map filters persist in links, e.g. `/?district=none&rank=ALP&top=3&stage=final&layer=transfer&from=ON&to=LIB`.
- First-preference rank counts candidates with strictly more primary votes (ties share a rank). After distribution, rank uses the final pair by vote total followed by reverse exclusion order. Independent means the best placed unaffiliated candidate. Filtering uses complete distributions only.
- Published transfer colours show the share of the excluded party’s entire pile going directly to a continuing candidate. Estimated final flows use original votes and only compare an excluded party to a finalist. The two layers exclude unaffiliated candidates as party options. Grey means the comparison is unavailable, not zero. The build computes these summaries from local files; rebuild after refreshing results.

**Interpretation:** at an exclusion the published pile can include previously transferred ballots. The flow model applies that pile’s transfer ratios to each original group without intermediate rounding. It conserves published totals but does not identify individual ballot paths. Unavailable distributions are never simulated.
