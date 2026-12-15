import type { Count } from '../../core/election';
import { sum } from './replay';

// Model only one selected origin. At each exclusion assume all origins
// in the pile split in the same proportions as the whole pile.
export function traceOrigin(count: Count, origin: number, step: number) {
  const held = count.candidates.map((c, i) => (i === origin ? c.votes : 0));
  for (const { from, transfers } of count.rounds.slice(0, step)) {
    if (!held[from]) continue;
    const pile = sum(transfers);
    if (pile === 0) throw new Error('Cannot distribute a nonempty origin from an empty pile');
    const share = held[from] / pile;
    held[from] = 0;
    transfers.forEach((amount, i) => {
      held[i] += share * amount;
    });
  }
  return held;
}
