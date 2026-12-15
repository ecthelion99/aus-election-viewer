"""Independent coverage check after prepare.cjs. Requires Shapely >= 2.1, GEOS >= 3.12."""
import json
from pathlib import Path

import shapely as geo


def coverage(path):
    features = json.loads(Path(path).read_text())['features']
    districts = {}
    for feature in features:
        props = feature['properties']
        name = props.get('name') or props['district_label'].removesuffix(' District')
        polygon = geo.from_geojson(json.dumps(feature['geometry']))
        assert not polygon.is_empty and polygon.is_valid, (name, geo.is_valid_reason(polygon))
        districts[name] = polygon
    assert len(features) == len(districts) == 88
    shapes = list(districts.values())
    assert geo.coverage_is_valid(shapes), f'Overlaps or mismatched edges: {path}'
    union = geo.coverage_union_all(shapes)
    assert not geo.get_num_interior_rings(geo.get_parts(union)).any(), f'Internal gaps: {path}'
    return districts


def neighbours(districts):
    names = list(districts)
    shapes = list(districts.values())
    pairs = geo.STRtree(shapes).query(shapes).T
    # A one-dimensional boundary intersection excludes point-only contacts.
    return {tuple(sorted((names[i], names[j]))) for i, j in pairs
            if i < j and geo.relate_pattern(shapes[i], shapes[j], 'F***1****')}


source = coverage('.cache/geo/assembly.json')
web = coverage('static/data/vic-2026/geometry.json')
assert source.keys() == web.keys()
pairs = neighbours(web)
assert pairs == neighbours(source), 'District adjacency changed'
parts = geo.get_parts(list(web.values()))
assert len(parts) == 92 and not geo.is_ccw(geo.get_exterior_ring(parts)).any()
for name, polygon in web.items():
    # Relative area in the same lon/lat plane, not an absolute area in km².
    assert abs(polygon.area / source[name].area - 1) < 0.002, name
print(f'Valid coverage: {len(web)} districts, {len(parts)} parts, {len(pairs)} shared-border pairs')
