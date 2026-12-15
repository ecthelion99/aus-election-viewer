# Australian election explorer — build plan

**First release:** Victoria, 2026 state election, Legislative Assembly. Select any of 88 districts, replay the published distribution of preferences, then follow an original group of voters through the count. Other elections should be additions to the catalogue, not forks of the app.

**Recommendation:** SvelteKit + TypeScript, prerendered as a static site. Use D3 Geo for an SVG map, native HTML for accessible results tables, and a separate Node/TypeScript importer that publishes validated JSON. Start with one repository and one package. No database, live VEC requests from browsers, or server runtime required.

## 1. What the user sees

```text
Victoria  /  2026  /  Legislative Assembly        [Find a district…]
┌──────────────────────────────┬──────────────────────────────────────┐
│ [Victoria] [Melbourne metro] │ Melbourne                 Provisional│
│                              │ [Count replay] [Preference flows]    │
│  Zoomable district map       │                                      │
│  Selected seat outlined      │ Step 5 of 7 · One Nation excluded    │
│                              │ 3,399 votes transferred              │
│                              │ Liberal              +2,569 → 13,345 │
│                              │ Greens                 +339 → 19,234 │
│                              │ Victorian Socialists   +309 →  6,250 │
│                              │ Labor                  +182 →  8,347 │
│ Legend + status key          │ [First] [Previous] ━━━●━━ [Next] [End]│
└──────────────────────────────┴──────────────────────────────────────┘
Source: VEC · Source updated … · Retrieved … · View original distribution
```

- **Find a seat.** Default to Victoria; provide a metro shortcut, zoom controls, reset, and searchable district list. Hover/focus previews the seat; click, tap or Enter opens it. On small screens show a full-width detail view with a return-to-map action that preserves zoom.
- **Make the map unambiguous.** Default to declared winners, with provisional and unavailable seats distinct. Offer a separate latest-leader mode for counts in progress, labelled as such. Never infer a declaration from vote totals. The statewide map doesn't rewind when one seat's timeline changes.
- **Replay.** Start at step 0 (first preferences). One step = one published transfer and its resulting totals. Show excluded candidate, pile size, gains, share of that transfer, running votes and share of formal votes. Keep candidate rows stable; show excluded candidates distinctly. Include a majority marker, keyboard controls, a table equivalent to all charts, and reduced motion. “End” means last available row, not necessarily a final result.
- **Explore flows.** Two different questions: “Where did this candidate's pile go at exclusion?” and “Where did this candidate's original voters end up?” Use labelled bars and counts, with a source selector for the latter. Highlight the selected origin at each replay step. Show a final pair only if the distribution reaches one. Never assume Labor vs Coalition.
- **Share a view.** Example: `/vic/2026/assembly/melbourne?step=5&view=count`. Put election, chamber and contest in the route, step/view/origin in query parameters. Restore on reload and browser navigation; handle missing or revised steps explicitly. Link to the source and identify the data snapshot.

## 2. Framework choices

| Option | Strength for this app | Trade-off |
|---|---|---|
| **SvelteKit + TypeScript** | File-based routes, static generation, and compact reactive SVG components suit a map and timeline driven by the same selected step. | Smaller integration ecosystem than React. Use D3 as functions, not DOM plugins. |
| **React + Vite + React Router** | Excellent choice for a React team; broad mapping, charting and testing ecosystem. | More decisions around routing, prerendering and state conventions. Keep the same data modules if switching. |
| **Vue + Nuxt** | Static generation, built-in routing and single-file components make a comparable alternative. | More framework conventions to learn if unfamiliar with Vue; no clear data-pipeline advantage. |
| **Next.js + React** | Worth considering for an existing Next.js project or future authenticated, server-driven features. | A static export is possible, but the server/client split buys little for this read-only release. |

**Map choice:** Start with `d3-geo` for projection and paths, `d3-zoom` for pan/zoom, and Svelte for rendering. At 88 districts, simplify the geometry before introducing tiles. Use a shared-boundary simplification tool such as Mapshaper and export GeoJSON. No third-party basemap or API key needed. Prefer Leaflet if street context becomes central, or MapLibre GL JS for large point layers/vector tiles. Isolate the renderer behind `features/map` so this choice doesn't affect results or routing.

**Other tools:** Cheerio for HTML parsing, Zod for runtime data validation and inferred types, Vitest for parsers and maths, Playwright for the map-to-replay journey. Use component-scoped CSS and common colour tokens. No global state library initially.

## 3. Evidence and source strategy

Source inspection on 14 December 2026, not a complete 88-seat import:

- The [VEC district index](https://www.vec.vic.gov.au/results/2026-results/district-election-page/results-by-district) contained 88 distinct district result links. Its 13 December snapshot reported 8/88 declared or final. Read status on each refresh; don't hard-code that snapshot.
- Follow the district link, then its distribution link. Confirmed multi-word example: [Albert Park](https://www.vec.vic.gov.au/results/2026-results/district-election-page/results-by-district/Albert-Park-District-results/Albert-Park-results-distribution). Use the supplied `<slug>-District-results/<slug>-results-distribution` convention as a check, not as the district identifier.
- [Melbourne](https://www.vec.vic.gov.au/results/2026-results/district-election-page/results-by-district/Melbourne-District-results/Melbourne-results-distribution) showed a provisional result, nine candidates and seven transfers. [Brighton](https://www.vec.vic.gov.au/results/2026-results/district-election-page/results-by-district/Brighton-District-results/Brighton-results-distribution) named an elected member and showed six transfers despite a first-preference majority. Replay the source rather than simulating exclusion order or stopping at a majority.
- The [VEC downloads page](https://www.vec.vic.gov.au/results/2026-results/election-downloads-page) listed district primary results by voting centre. These are not ballot paths. Recheck for machine-readable distributions or actual origin-to-destination counts before implementing estimates; prefer official breakdowns where available.
- The [VEC boundary page](https://www.vec.vic.gov.au/electoral-boundaries/download-boundary-maps) directs GIS users to [Vicmap Admin](https://discover.data.vic.gov.au/dataset/vicmap-admin). Its lower-house layer is `STATE_ASSEMBLY_2022`; the [VEC review history](https://www.vec.vic.gov.au/electoral-boundaries/state-boundary-reviews) dates the latest redivision's commencement to November 2022. Pin that edition, verify its geometry and IDs against the 2026 seats, and record attribution, licence and simplification changes. The catalogue lists CC BY 4.0. Check VEC reuse and automated-access terms separately before publishing.

### Import and publication

1. **Discover and cache.** Use a manual refresh command initially. Fetch politely with limited concurrency, retries/backoff and cache validators where supported. Archive the raw inputs privately by checksum with source URL, retrieval time and source update time if available. Rebuild from snapshots without network access.
2. **Parse in one adapter.** Read candidate columns in ballot order, retaining original party labels and missing affiliations. Identify the excluded column using the `Excluded` cell, not punctuation in names. Match each transfer to its progressive or final total. Distinguish blanks, numeric zeroes and missing data. Store declared member independently of count completeness.
3. **Prepare geography separately.** Reproject to WGS84, preserve islands and shared borders, dissolve by district ID if necessary, then simplify and check at metro zoom. Join through a reviewed ID crosswalk. Require 88 distinct contests and one matching geometry per contest; fail on duplicates or unmatched names. Never silently fuzzy-match.
4. **Validate and publish.** Check schemas and arithmetic before publishing a versioned manifest, summary, geometry and one detail file per district. A missing distribution gets an explicit availability state. Quarantine corrupt inputs; keep the last validated release with its real timestamp if a refresh fails. Publish files before switching the manifest so a client cannot mix releases.
5. **Serve statically.** Prerender known routes with SvelteKit's static adapter. Load only summary and geometry for the map, then the selected contest on demand. Schedule the same import/check/build workflow while counting is active if needed; retain final snapshots. Do not replace a count mid-replay.

## 4. Code organisation

Proposed structure, not a requirement to create empty folders up front:

```text
src/routes/[jurisdiction]/[election]/[chamber]/
  +layout.svelte                  shared map and seat navigation
  +page.svelte                    election overview
  [contest]/+page.svelte          compose detail features and URL state
src/lib/
  core/                           IDs, schemas, source metadata, outcomes
  systems/single-member/          replay.ts, validate.ts, flows.ts
  catalog/                        election definitions, parties, boundary references
  data/                           load and validate a published release
  features/map/                   DistrictMap, MapLegend, DistrictSearch
  features/replay/                StepControls, CandidateTable, VoteBars
  features/flows/                 OriginPicker, TransferBreakdown, EstimateNote
  ui/                             shared accessible controls, formatting, status badges
tools/
  sources/vec/                    discover.ts, district.ts, distribution.ts
  boundaries/                     convert, simplify, join and verify
  publish/                        snapshot, validate and emit releases
tests/fixtures/vec/               pinned source examples and expected normalised output
tests/e2e/                        navigation, mobile, accessibility and deep links
```

**Dependency rule:** importers and UI both depend on the pure TypeScript domain modules, never on each other. Only the VEC adapter knows HTML. Only the counting-system modules know count arithmetic. Routes coordinate data and selection; components receive typed inputs and emit actions. Keep unit tests next to their modules. Add a short README with the entry points and refresh procedure.

### Data contract

| Record | Essential fields / responsibility |
|---|---|
| Election/chamber | Stable election ID (not just year), jurisdiction, date, chamber, counting-system key, boundary edition, expected contest count. |
| Contest summary | Contest and geometry IDs, display name, vacancies, official status, distribution availability, declared candidate IDs, latest leaders if known, detail URL. |
| Candidate | Contest-scoped ID, ballot position, name, nullable party ID, source label. Use a party registry for display names and colours; keep unaffiliated candidates distinct. |
| Single-member count | Formal and informal totals, published majority, first votes by candidate, ordered exclusions. Each exclusion stores source candidate, transferred total, destination amounts, any explicit exhaustion and published totals after the step. |
| Provenance | Source links, update and retrieval timestamps, content hash, release ID, schema version. Derived estimates carry a separate method/version label. |

Use a discriminated union for count details, initially just `single-member`. Keep official totals immutable. Derive the displayed step from the selected index rather than mutating state on Next/Previous. The same input must produce the same screen when stepping backwards or opening a link.

## 5. Preference flows: measured versus estimated

**Published transfer** uses the excluded candidate's entire pile as its denominator. It includes ballots received in earlier rounds. If only cumulative totals are available, take the difference between consecutive totals for each continuing candidate for a verified single exclusion. Reconcile with the outgoing pile. Do not infer individual transfers across missing or combined rounds.

**Estimated destination of first preferences** uses the original candidate's first votes as its denominator. For each candidate holding votes, track a vector of amounts by first-preference origin. Start with all first votes on the diagonal. At each exclusion of `x`, for every destination `d`:

```text
share[d] = publishedTransfer[x → d] / pileBefore[x]
for each original candidate o:
    heldAfter[d, o] = heldBefore[d, o] + heldBefore[x, o] × share[d]
```

Then clear `x`'s pile. Use the same pre-step values for all destinations. Include exhaustion as a separate destination only where supported. Guard against zero denominators. Keep full precision until display. Group by original party **after** tracking candidates, using vote-weighted sums, not averages of percentages.

**Assumption:** all origins mixed in a pile split in the same proportions as the pile overall. This is a transparent baseline, not evidence that those voters really behaved identically. The first exclusion's direct split is observed; later movements of those original votes can be uncertain. Never call modelled flows second preferences, how-to-vote compliance, or official VEC counts. Don't show an end estimate for an incomplete distribution.

### Worked test case: Melbourne, provisional snapshot

- The Libertarian candidate's 364 votes went directly to eight candidates, including **54 Greens** and **112 Liberal**. These are published transfers. The other 198 ballots went to candidates excluded later.
- Applying the model through all seven exclusions gives **about 177 Greens (48.7%) and 187 Liberal (51.3%)** from those original 364 votes. The published table cannot identify the actual split. In this example, at least 54 and at most 252 could have reached the Greens based on the first transfer alone. These are logical limits, not a confidence interval.
- At the last exclusion Labor held 8,826 votes, of which 7,733 were Labor first preferences. The VEC reports 7,254 moving to the Greens (82.2% of the pile). The model assigns about 6,356 of the original Labor votes to the Greens. Even without modelling, between `7,254 − 1,093 = 6,161` and `min(7,733, 7,254) = 7,254` could be Labor originals. Show these simple bounds where applicable, not as a general multi-round formula.
- Summing all origins must recover the published final pair: **31,907 Greens + 15,269 Liberal = 47,176 formal votes**. This checks bookkeeping, not the accuracy of individual origin estimates.

For a future statewide comparison, group by final candidate-party matchup and report included seats, original votes and provisional coverage. Do not blend unlike final pairs or call every pair two-party-preferred.

## 6. Extension points

- **Another year or redistribution:** add a catalogue entry, pin the relevant geography and provide an explicit crosswalk. Never treat a name as proof of unchanged boundaries.
- **Another state:** implement its commission adapter and party aliases. Reuse the single-member module only where its rules fit; add separate handling for optional preferences and exhaustion. No jurisdiction checks in chart components.
- **Upper house:** reuse the map, contest selection, status, provenance, and step controls. Add a multi-member STV count type and dedicated renderer/validator for quotas, multiple elected candidates, surplus distributions, exclusions, transfer values, exhausted votes and rounding. Keep ballot papers distinct from vote value. Disable the single-member flow estimator unless a suitable separate method is validated. Show seat composition rather than colouring a region for a single winner.

## 7. Delivery sequence and acceptance tests

| Milestone | Ready when… |
|---|---|
| 1. Two-seat replay | Pinned Melbourne and Brighton inputs parse offline. First, Previous, Next and End reproduce every published row. Brighton continues past the majority. Provisional, declared, missing-party and unavailable states are covered. |
| 2. Statewide map | Every one of 88 seats is selectable by map and search, including small metro districts. A coverage report lists missing distributions, invalid rows and geography mismatches separately. All available valid counts can be replayed. |
| 3. Preference explorer | Direct transfers and modelled origins are separately labelled. Tests verify each origin's conservation, each pile's published total and the worked Melbourne example. Include a synthetic mixed pile with different possible underlying voter paths but identical published totals. |
| 4. Publish | Deep links survive reload; phone and keyboard journeys work; colour isn't the only status cue. Test a failed refresh, a changed exclusion order, and an incomplete count. Display sources, attribution, freshness and the estimation method. |

For each complete Victorian Assembly step, assert outgoing pile = sum of incoming transfers, recipient deltas = transfer row, continuing totals = formal votes, and previously excluded candidates never receive more votes. Test malformed rows and zeroes explicitly. Tie expected figures to snapshot IDs, not live page values.

**First implementation task:** build the two-seat importer and replay with a plain table before polishing the map. That proves the source contract and lets every later visualisation use the same tested data.
