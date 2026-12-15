import type { Count } from '../../core/election';
import { party } from '../../core/parties';
import { replay, sum } from './replay';
import { traceOrigin } from './flows';

export type PartyStats = {
  first: number;
  final: number;
  transfer: Record<string, number>;
  estimate: Record<string, number>;
};
export type DistrictStats = Record<string, PartyStats>;

// Store only comparable pairs. A missing destination is different from a 0% transfer.
export function mapStats(count: Count): DistrictStats {
  const finish = replay(count, count.rounds.length);
  const stats: DistrictStats = {};
  const codes = count.candidates.map((c) => party(c.party).code);
  const exclusion = count.candidates.map((_, id) => count.rounds.findIndex((r) => r.from === id));
  count.candidates.forEach((candidate, id) => {
    const code = codes[id];
    const first = 1 + count.candidates.filter((c) => c.votes > candidate.votes).length;
    const final = 1 + finish.findIndex((r) => r.id === id);
    // Unaffiliated candidates can be ranked individually, but are not one transfer party.
    if (!candidate.party && stats[code]) {
      stats[code].first = Math.min(first, stats[code].first);
      stats[code].final = Math.min(final, stats[code].final);
      return;
    }
    const transfer: Record<string, number> = {};
    const estimate: Record<string, number> = {};
    stats[code] = { first, final, transfer, estimate };
    const step = exclusion[id];
    if (!candidate.party || step < 0) return;
    const amounts = count.rounds[step].transfers;
    const pile = sum(amounts);
    const held = traceOrigin(count, id, count.rounds.length);
    count.candidates.forEach((target, j) => {
      if (!target.party || (exclusion[j] >= 0 && exclusion[j] <= step)) return;
      if (pile) transfer[codes[j]] = amounts[j] / pile;
      if (candidate.votes && exclusion[j] < 0) estimate[codes[j]] = held[j] / candidate.votes;
    });
  });
  return stats;
}
