import { readFileSync } from 'node:fs';
import { distribution, manifest } from '../lib/core/election';
import { party } from '../lib/core/parties';
import { mapStats } from '../lib/systems/single-member/mapStats';
import type { MapData } from '../lib/features/map/filters';

export const prerender = true;

// Build the statewide comparison once; the browser still loads replay details on demand.
export function load() {
  const read = (name: string) =>
    JSON.parse(readFileSync(`static/data/vic-2026/${name}.json`, 'utf8'));
  const election = manifest.parse(read('index'));
  const mapData: MapData = { stats: {}, parties: {} };
  for (const seat of election.seats) {
    if (!seat.available) continue;
    const count = distribution.parse(read(`seats/${seat.id}`));
    mapData.stats[seat.id] = mapStats(count);
    for (const candidate of count.candidates) {
      const { code, name } = party(candidate.party);
      mapData.parties[code] = name;
    }
  }
  return { election, mapData };
}
