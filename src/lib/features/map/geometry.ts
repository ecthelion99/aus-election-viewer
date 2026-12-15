import { geoMercator, geoPath } from 'd3-geo';
import type { FeatureCollection, Polygon, MultiPolygon } from 'geojson';
import { zoomIdentity, type ZoomTransform } from 'd3-zoom';

export type Boundaries = FeatureCollection<Polygon | MultiPolygon, { id: string; name: string }>;
export function project(geo: Boundaries) {
  const projection = geoMercator().fitSize([1000, 1000], geo);
  const path = geoPath(projection);
  const shapes = geo.features.map((f) => {
    const [x, y] = path.centroid(f);
    return { ...f.properties, x, y, d: path(f)!, area: path.area(f), bounds: path.bounds(f) };
  });
  return {
    shapes,
    bounds: path.bounds(geo),
    metro: projection([144.97, -37.82])!,
    bay: projection([144.935, -37.928])!
  };
}
export type Atlas = ReturnType<typeof project>;
export function fit(bounds: number[][], w: number, h: number, padding: number) {
  const [[x1, y1], [x2, y2]] = bounds;
  const k = Math.min((w - 2 * padding) / (x2 - x1), (h - 2 * padding) / (y2 - y1));
  return zoomIdentity
    .translate(w / 2, h / 2)
    .scale(Math.max(0.1, k))
    .translate(-(x1 + x2) / 2, -(y1 + y2) / 2);
}
// Suppress labels which would overlap the selection or one another.
export function labels(
  atlas: Atlas,
  t: ZoomTransform,
  width: number,
  height: number,
  active: string
) {
  const occupied: number[][] = [];
  const out = [];
  const bySize = [...atlas.shapes].sort(
    (a, b) => Number(b.id === active) - Number(a.id === active) || b.area - a.area
  );
  for (const d of bySize) {
    const x = t.applyX(d.x),
      y = t.applyY(d.y),
      selected = d.id === active;
    const half = selected ? 23 + d.name.length * 4 : d.name.length * 3.5 + 4;
    if (
      !selected &&
      (x < half ||
        x > width - half ||
        y < 14 ||
        y > height - 12 ||
        Math.sqrt(d.area) * t.k < half * 1.42)
    )
      continue;
    const compact = height < 450;
    if (
      !selected &&
      ((y < 84 && (x - half < 315 || x + half > width - 165)) ||
        (x - half < 252 && y > height - (compact ? 55 : 175)) ||
        (x + half > width - 80 && y > height - 175))
    )
      continue;
    if (occupied.some(([cx, cy, r]) => Math.abs(cx - x) < r + half + 3 && Math.abs(cy - y) < 28))
      continue;
    occupied.push([x, y, half]);
    out.push({ ...d, x, y, selected });
  }
  return out;
}
