import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { distribution, manifest } from '../../core/election';
import { traceOrigin } from './flows';
import { replay, sum } from './replay';
import { sankey } from '../../features/replay/sankey';

const read = (id: string) => JSON.parse(readFileSync(`static/data/vic-2026/${id}.json`, 'utf8'));
const { seats } = manifest.parse(read('index'));
const seat = (id: string) => distribution.parse(read(`seats/${id}`));

describe('published release', () => {
  it('matches 88 unique geometries', () => {
    const ids = read('geometry').features.map(
      (f: { properties: { id: string } }) => f.properties.id
    );
    expect(new Set(ids).size).toBe(88);
    expect(ids.sort()).toEqual(seats.map((s) => s.id).sort());
  });
  it.each(seats.filter((s) => s.available))(
    '$id conserves every origin and recipient',
    (summary) => {
      const count = seat(summary.id);
      expect(count).toMatchObject(summary);
      expect(count.rounds.length).toBe(count.candidates.length - 2);
      expect(sankey(count, 0)).toBeNull();
      for (const [i, round] of count.rounds.entries()) {
        const diagram = sankey(count, i + 1)!;
        expect(diagram.from).toBe(round.from);
        const pile = i
          ? count.rounds[i - 1].totals[round.from]
          : count.candidates[round.from].votes;
        expect(diagram.total).toBe(pile);
        expect(diagram.links.map(({ id, votes }) => [id, votes])).toEqual(
          [...round.transfers.entries()]
            .filter(([, votes]) => votes > 0)
            .sort((a, b) => b[1] - a[1])
        );
        for (const link of diagram.links) {
          expect(link.size / diagram.sourceHeight).toBeCloseTo(link.votes / pile);
        }
      }
      for (let step = 0; step <= count.rounds.length; step++) {
        const origins = count.candidates.map((c, i) => {
          const held = traceOrigin(count, i, step);
          expect(sum(held)).toBeCloseTo(c.votes, 7);
          return held;
        });
        const rows = replay(count, step);
        expect(rows.map((r) => r.total)).toEqual(rows.map((r) => r.total).sort((a, b) => b - a));
        expect(sum(rows.map((r) => r.total))).toBe(count.formal);
        for (const row of rows)
          expect(sum(origins.map((o) => o[row.id]))).toBeCloseTo(row.total, 7);
      }
    }
  );
  it('distinguishes first transfer from estimated final destination', () => {
    const count = seat('melbourne');
    if (count.formal !== 47176) return; // figures for 13 Dec snapshot only
    expect(traceOrigin(count, 2, 1)[1]).toBe(54);
    expect(traceOrigin(count, 2, 7)[1]).toBeCloseTo(177.37, 2);
  });
});
