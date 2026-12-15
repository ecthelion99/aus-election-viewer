import { z } from 'zod';

const votes = z.int().nonnegative();
const summary = z.object({
  id: z.string(),
  name: z.string(),
  available: z.boolean(),
  declared: z.boolean(),
  leader: z.string(),
  leaderName: z.string()
});
export const manifest = z.object({
  retrieved: z.string(),
  source: z.url(),
  updated: z.string(),
  seats: summary.array()
});
export const distribution = summary.extend({
  source: z.url(),
  updated: z.string(),
  formal: votes.positive(),
  informal: votes,
  enrolled: votes.positive(),
  majority: votes,
  candidates: z.array(z.object({ name: z.string(), party: z.string(), votes })),
  rounds: z.array(
    z.object({ from: z.int().nonnegative(), transfers: votes.array(), totals: votes.array() })
  )
});
export type Summary = z.infer<typeof summary>;
export type Election = z.infer<typeof manifest>;
export type Count = z.infer<typeof distribution>;
export const number = (value: number) =>
  value.toLocaleString('en-AU', { maximumFractionDigits: 0 });
export const percent = (value: number, total: number) =>
  total ? `${((100 * value) / total).toFixed(1)}%` : '–';
