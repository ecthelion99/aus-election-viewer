import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { distribution } from '../../core/election';
import { mapStats } from '../../systems/single-member/mapStats';
import { defaults, mapResult, readFilters, flowColour, unavailable } from './filters';

const seat = distribution.parse(
  JSON.parse(readFileSync('static/data/vic-2026/seats/melbourne.json', 'utf8'))
);
const stats = mapStats(seat);

describe('district filters', () => {
  it('uses first preferences and reverse exclusion order for the two ranks', () => {
    const changed = {
      ...seat,
      candidates: seat.candidates.map((c, i) => ({ ...c, votes: i === 3 ? 20000 : c.votes }))
    };
    const ranks = mapStats(changed);
    expect(ranks.ALP.first).toBe(1);
    expect(ranks.ALP.final).toBe(3);
    const filter = { ...defaults, rank: 'ALP' };
    expect(mapResult(seat, ranks, filter).status).toBe('match');
    expect(mapResult(seat, ranks, { ...filter, stage: 'final' }).status).toBe('filtered');
    expect(mapResult(seat, ranks, { ...filter, stage: 'final', top: 3 }).status).toBe('match');
  });
  it('distinguishes direct transfers from proportional final flows', () => {
    const origin = seat.candidates.findIndex((c) => c.party === 'One Nation Victoria');
    const to = seat.candidates.findIndex((c) => c.party === 'The Greens');
    const { transfers } = seat.rounds.find((r) => r.from === origin)!;
    expect(stats.ON.transfer.GRN).toBeCloseTo(transfers[to] / transfers.reduce((a, b) => a + b));
    expect(stats.ON.estimate.GRN).toBeGreaterThan(stats.ON.transfer.GRN);
    expect(stats.ON.estimate.GRN + stats.ON.estimate.LIB).toBeCloseTo(1);
    expect(stats.ON.estimate.ALP).toBeUndefined();
    expect(stats.ALP.transfer.ON).toBeUndefined();
    expect(stats.GRN.transfer.LIB).toBeUndefined();
  });
  it('keeps zero transfers distinct from unavailable pairs and missing seats', () => {
    const f = { ...defaults, layer: 'transfer' as const };
    const zero = { ...stats, ALP: { ...stats.ALP, transfer: { GRN: 0 } } };
    expect(mapResult(seat, zero, f).fill).toBe(flowColour(0));
    expect(mapResult(seat, undefined, f).fill).toBe(unavailable);
    expect(mapResult(seat, stats, { ...f, to: 'ON' }).fill).toBe(unavailable);
    expect(flowColour(0)).not.toBe(unavailable);
    expect(flowColour(1)).not.toBe(flowColour(0));
  });
  it('validates links and prevents self transfers', () => {
    const f = readFilters(new URLSearchParams('from=GRN&to=GRN&rank=unknown&top=9'), {
      ALP: 'Labor',
      GRN: 'Greens'
    });
    expect(f).toMatchObject({ from: 'GRN', to: 'ALP', rank: '', top: 2 });
  });
});
