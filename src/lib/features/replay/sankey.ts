import type { Count } from '../../core/election';
import { sum } from '../../systems/single-member/replay';

export function sankey(count: Count, step: number) {
  const round = count.rounds[step - 1];
  if (!round) return null;

  const total = sum(round.transfers);
  const recipients = round.transfers
    .map((votes, id) => ({ id, votes }))
    .filter(({ votes }) => votes > 0)
    .sort((a, b) => b.votes - a.votes);

  // Leave room for labels even when a recipient gets only a few votes.
  const sourceHeight = 110;
  const heights = recipients.map(({ votes }) => (votes / total) * sourceHeight);
  const rows = heights.map((size) => Math.max(54, size + 10));
  const height = sum(rows);
  const top = (height - sourceHeight) / 2;
  let start = top;
  let y = 0;
  const links = recipients.map(({ id, votes }, i) => {
    const size = heights[i];
    const center = y + rows[i] / 2;
    const link = { id, votes, size, start, center, end: center - size / 2 };
    start += size;
    y += rows[i];
    return link;
  });
  return { from: round.from, total, height, top, sourceHeight, links };
}
