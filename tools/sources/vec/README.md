# VEC 2026 district importer

Run from the project root with Node, `tsx` and `cheerio` installed:

```sh
node --use-env-proxy --import tsx tools/sources/vec/import.ts --refresh
node --import tsx tools/sources/vec/import.ts --offline
node --import tsx tools/sources/vec/check-fixtures.ts
```

Omit `--use-env-proxy` if no proxy is needed. With neither mode flag, the importer fetches only cache misses. Use `--refresh` for a fresh count. It spaces requests by at least 350 ms, uses three workers, retries transient errors, and sends conditional requests when validators are available. Keep `.cache/vec/` private: it holds HTML keyed by SHA-256 and the latest metadata per URL. Offline rebuilds preserve the index retrieval timestamp.

The importer follows the VEC district index and each district’s full distribution link. It checks all 88 district IDs, declarations, vote arithmetic and complete transfer sequences before writing details and then `static/data/vic-2026/index.json`. Network and validation errors stop publication. Check `available` before loading a seat. A missing distribution link is reported as unavailable, not simulated. If no member is elected and no distribution is published, the summary uses the published 2CP leader when present, otherwise both leader fields are empty. Declaration never follows from the vote lead alone. `updated` is the displayed VEC date, or `''` where omitted.

The fixture tests use trimmed HTML from the December 2026 VEC distribution pages. Original cached SHA-256 hashes:

- Melbourne: `8da36954e9b29be2f91e81d6b064f323d77018d5085d97e741ad16ce2f0440c5`
- Brighton: `15172a600204f795b7e5149055d013aedd49f21cdae9a699665c611fb77c892e`
