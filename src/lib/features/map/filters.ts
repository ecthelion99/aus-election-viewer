import { percent, type Summary } from '../../core/election';
import { party } from '../../core/parties';
import type { DistrictStats } from '../../systems/single-member/mapStats';

export const layers = {
  leader: 'Leading party',
  declared: 'Declared seats',
  transfer: 'Published transfer',
  estimate: 'Estimated final flow'
};
export type Filters = {
  layer: keyof typeof layers;
  rank: string;
  top: number;
  stage: 'first' | 'final';
  from: string;
  to: string;
};
export const defaults: Filters = {
  layer: 'leader',
  rank: '',
  top: 2,
  stage: 'first',
  from: 'ALP',
  to: 'GRN'
};
export type MapData = { stats: Record<string, DistrictStats>; parties: Record<string, string> };

export function readFilters(query: URLSearchParams, parties: MapData['parties']): Filters {
  const layer = query.get('layer') as Filters['layer'];
  const rank = query.get('rank') ?? '';
  const top = Number(query.get('top'));
  const named = Object.keys(parties).filter((code) => code !== 'IND');
  const from = named.find((c) => c === query.get('from')) ?? defaults.from;
  const to =
    named.find((c) => c !== from && c === query.get('to')) ??
    (from === defaults.to ? defaults.from : defaults.to);
  return {
    layer: Object.hasOwn(layers, layer) ? layer : defaults.layer,
    rank: Object.hasOwn(parties, rank) ? rank : '',
    top: [2, 3, 4].includes(top) ? top : 2,
    stage: query.get('stage') === 'final' ? 'final' : 'first',
    from,
    to
  };
}

export const muted = '#e6e8ee';
export const unavailable = '#aeb6c6';
export const palette = [
  '#fff0b3',
  '#f8ce85',
  '#f9a277',
  '#e97c82',
  '#c16099',
  '#9653b3',
  '#6842ad'
];
export function flowColour(share: number) {
  return palette[Math.min(palette.length - 1, Math.floor(share * palette.length))];
}
type MapResult = {
  fill: string;
  text: string;
  status: 'match' | 'missing' | 'filtered';
  key?: string;
};
export function mapResult(seat: Summary, stats: DistrictStats | undefined, f: Filters): MapResult {
  const place = stats?.[f.rank]?.[f.stage];
  const rank = place ? `${f.rank} #${place}` : '';
  const missing = (text: string) => ({ fill: unavailable, text, status: 'missing' as const });
  if (f.rank && !stats) return missing('Distribution unavailable');
  if (f.rank && (!place || place > f.top)) {
    return { fill: muted, text: rank || `${f.rank} did not stand`, status: 'filtered' as const };
  }
  if (f.layer === 'transfer' || f.layer === 'estimate') {
    const source = stats?.[f.from];
    const target = stats?.[f.to];
    const value = source?.[f.layer][f.to];
    if (!stats) return missing('Distribution unavailable');
    if (!source || !target) return missing(`${!source ? f.from : f.to} did not stand`);
    if (source.final <= 2) return missing(`${f.from} was not excluded`);
    if (value === undefined)
      return missing(
        f.layer === 'estimate' ? `${f.to} not in final pair` : `${f.to} already excluded`
      );
    const text = `${f.from} → ${f.to} · ${f.layer === 'estimate' ? '≈ ' : ''}${percent(value, 1)}`;
    return {
      fill: flowColour(value),
      text: rank ? `${rank} · ${text}` : text,
      status: 'match' as const
    };
  }
  const key = seat.leaderName && (f.layer === 'leader' || seat.declared) ? seat.leader : 'pending';
  const p = party(key);
  const name = key === 'pending' && f.layer === 'declared' ? 'Undeclared' : p.name;
  return { fill: p.fill, text: rank ? `${rank} · ${name}` : name, status: 'match' as const, key };
}
export type Results = Record<string, MapResult>;
