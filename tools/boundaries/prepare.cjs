// Run from the project root: node tools/boundaries/prepare.cjs
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const mapshaper = require('mapshaper');

const url = 'https://opendata.maps.vic.gov.au/geoserver/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=open-data-platform:state_assembly_2022&outputFormat=application/json&srsName=EPSG:4326';
const cache = '.cache/geo/assembly.json';
const output = 'static/data/vic-2026/geometry.json';
// Pin labels and geometry, not volatile WFS timestamps or response order.
const sourceHash = '5d0f6b6090be493f0cee0b033195dd903915fa35951f76c89651f4f3010faeb3';

async function loadSource() {
  const cached = existsSync(cache);
  let text;
  if (cached) {
    text = readFileSync(cache, 'utf8');
  } else {
    const response = await fetch(url, { signal: AbortSignal.timeout(120_000) });
    if (!response.ok) throw new Error(`Vicmap WFS: ${response.status} ${response.statusText}`);
    text = await response.text();
  }
  const source = JSON.parse(text);
  assert.equal(source.crs.properties.name, 'urn:ogc:def:crs:EPSG::4326');
  assert.equal(source.features.length, 88);
  const rows = source.features.map(({ properties, geometry }) =>
    [properties.district_label, geometry.type, geometry.coordinates]
  ).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  const digest = createHash('sha256').update(JSON.stringify(rows)).digest('hex');
  assert.equal(digest, sourceHash, 'Vicmap labels or coordinates changed; review before repinning');
  if (!cached) {
    mkdirSync('.cache/geo', { recursive: true });
    writeFileSync(cache, text);
  }
  return rows.map(([label, type, coordinates]) => {
    const name = label.replace(/ District$/, '');
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return { type: 'Feature', properties: { id, name }, geometry: { type, coordinates } };
  });
}

function polygons({ type, coordinates }) {
  assert.ok(type === 'Polygon' || type === 'MultiPolygon');
  return type === 'Polygon' ? [coordinates] : coordinates;
}

function verify(features, original) {
  assert.equal(features.length, 88);
  assert.equal(new Set(features.map(f => f.properties.id)).size, 88);
  for (const [index, feature] of features.entries()) {
    const { id } = feature.properties;
    assert.deepEqual(feature.properties, original[index].properties);
    const parts = polygons(feature.geometry);
    const before = polygons(original[index].geometry);
    assert.equal(parts.length, before.length, id);
    for (const [part, rings] of parts.entries()) {
      assert.equal(rings.length, before[part].length, id);
      for (const [i, ring] of rings.entries()) {
        assert.ok(ring.length >= 4, id);
        assert.deepEqual(ring[0], ring.at(-1), id);
        let twiceArea = 0;
        for (let j = 1; j < ring.length; j++) {
          const [x, y] = ring[j];
          assert.ok(x > 140 && x < 151 && y > -40 && y < -33, id);
          const [x0, y0] = ring[j - 1];
          twiceArea += x0 * y - x * y0;
        }
        assert.ok(i === 0 ? twiceArea < 0 : twiceArea > 0, `Wrong D3 winding: ${id}`);
      }
    }
  }
}

async function prepare() {
  const original = await loadSource();
  // One topology: a border shared by two districts uses the finer tolerance.
  const files = await mapshaper.applyCommands(
    '-i districts.geojson -simplify dp variable "interval=$.area < 300000000 ? 8 : 60" keep-shapes ' +
    '-o simplified.geojson format=geojson precision=0.00001 reverse-winding',
    { 'districts.geojson': JSON.stringify({ type: 'FeatureCollection', features: original }) }
  );
  const result = JSON.parse(files['simplified.geojson']);
  assert.equal(result.type, 'FeatureCollection');
  verify(result.features, original);
  const data = JSON.stringify(result) + '\n';
  const bytes = Buffer.byteLength(data);
  assert.ok(bytes < 1_000_000, `Geometry exceeds web budget: ${bytes} bytes`);
  mkdirSync('static/data/vic-2026', { recursive: true });
  writeFileSync(output, data);
  console.log(`${output}: ${result.features.length} districts, ${bytes} bytes`);
}

prepare().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
