import type { Count } from '../../core/election';

export function replay(count: Count, step: number) {
  const current = count.rounds[step - 1];
  const eliminated = new Map(count.rounds.slice(0, step).map((r, i) => [r.from, i]));
  return count.candidates
    .map((candidate, id) => ({
      ...candidate,
      id,
      total: current ? current.totals[id] : candidate.votes,
      gain: current?.transfers[id] ?? 0,
      excluded: eliminated.has(id)
    }))
    .sort((a, b) => {
      if (a.excluded && b.excluded) return eliminated.get(b.id)! - eliminated.get(a.id)!;
      return Number(a.excluded) - Number(b.excluded) || b.total - a.total || a.id - b.id;
    });
}

export const sum = (parts: number[]) => parts.reduce((a, b) => a + b, 0);
