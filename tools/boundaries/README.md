# Victorian Legislative Assembly boundaries (2022 / 2026)

**Suggested map credit:** Adapted from [Vicmap Admin – State Assembly Polygon 2022](https://discover.data.vic.gov.au/dataset/vicmap-admin-state-assembly-polygon-2022), © State of Victoria (Victorian Electoral Commission), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Reprojected, simplified and rounded for display; names and IDs normalised.

The Victorian Electoral Commission (VEC) compiled these boundaries for the Electoral Boundaries Commission. The State supplies them via Vicmap Admin (Department of Transport and Planning). The [VEC redivision history](https://www.vec.vic.gov.au/electoral-boundaries/state-boundary-reviews) identifies the 2020–21 redivision, effective 1 November 2022, as the latest. This is the same edition for 2026, not a new redistribution or an ABS statistical approximation. All 88 `(id, name)` pairs were checked against the [VEC district index](https://www.vec.vic.gov.au/electoral-boundaries/state-districts) on 14 December 2026, removing `-district` from the links and ` District` from the labels. No VEC web scraping is needed to build the map. The licence above covers the spatial dataset, not unrelated VEC website content.

## Rebuild from the project root

```sh
node tools/boundaries/prepare.cjs
# Optional independent topology check (Python with Shapely >=2.1 and GEOS >=3.12):
python3 tools/boundaries/verify.py
```

Use Node with built-in `fetch` and the project's `mapshaper` devDependency (tested with Node 26.13.0 and Mapshaper 0.8.23). On a proxy-only network, use `node --use-env-proxy` on supported versions. No API key required.

The script downloads the [WFS GetFeature response](https://opendata.maps.vic.gov.au/geoserver/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=open-data-platform:state_assembly_2022&outputFormat=application/json&srsName=EPSG:4326) (~26.6 MB uncompressed, retrieved 2026-12-14 UTC) to `.cache/geo/assembly.json`. Remove that file to fetch again. A SHA-256 pin covers sorted district labels, geometry types and coordinates, excluding changing service timestamps. Review upstream changes before updating the pin. Publish only `static/data/vic-2026/geometry.json`, not the cache.

## Transformation and checks

- Request WGS84 longitude/latitude (EPSG:4326) from the service. Sort by `district_label`, strip the suffix and slugify. Keep only `id` and `name`.
- Simplify all districts together with spherical Douglas–Peucker and intersection repair. Use 8 m for districts under 300 km² and 60 m otherwise, with the finer setting on shared arcs. Round to five decimal places. This is a display map, not an address lookup or legal boundary survey.
- Reverse Mapshaper’s default GeoJSON winding for D3: clockwise exteriors, counterclockwise holes. Do not reorient to RFC 7946 when loading. Preparation checks IDs, part/ring counts, closure, bounds, winding and the 1,000,000-byte budget.
- `verify.py` checks validity, edge-matched coverage, absence of internal gaps and overlaps, unchanged neighbours and <0.2% relative planar area change per district. Verified 86 Polygons and two MultiPolygons (Bass and Hastings), 92 parts in total and 231 district pairs sharing a line.

Reference output: 968,285 bytes, SHA-256 `ac92d22e292b4218a425a4e12b92b4792857eb17444f03f6ee369abf8f5072dd`.
