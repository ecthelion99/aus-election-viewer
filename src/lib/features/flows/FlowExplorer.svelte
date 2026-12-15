<script lang="ts">
  import { Info } from '@lucide/svelte';
  import { type Count, number, percent } from '../../core/election';
  import { party } from '../../core/parties';
  import { traceOrigin } from '../../systems/single-member/flows';
  import { sum } from '../../systems/single-member/replay';
  let { count, origin, change }: { count: Count; origin: number; change: (n: number) => void } =
    $props();
  const selected = $derived(count.rounds[origin]);
  const first = $derived(count.candidates[selected.from].votes);
  const total = $derived(sum(selected.transfers));
  const held = $derived(traceOrigin(count, selected.from, count.rounds.length));
  const destinations = $derived(
    count.candidates.map((c, i) => ({ ...c, id: i, style: party(c.party) }))
  );
  const pair = $derived(destinations.filter((c) => !count.rounds.some((r) => r.from === c.id)));
</script>

<label>
  Original candidate
  <select value={origin} onchange={(e) => change(Number(e.currentTarget.value))}>
    {#each count.rounds as r, i}
      {@const c = destinations[r.from]}
      <option value={i}>{c.name} · {c.style.name}</option>
    {/each}
  </select>
</label>
<h3>Final destinations <span>Estimated</span></h3>
<p>Of {number(first)} first preferences for {destinations[selected.from].name}</p>
<div class="split">
  {#each pair as c}<div
      style:background={c.style.colour}
      style:width={percent(held[c.id], first)}
    ></div>{/each}
</div>
{#each pair as c}
  <div class="entry">
    <i style:background={c.style.colour}></i>{c.style.name}
    <small>≈ {number(held[c.id])} votes</small><b>{percent(held[c.id], first)}</b>
  </div>
{/each}
<aside>
  <Info size={17} />
  <div>
    At each exclusion, we assume all groups in the pile split in the same proportions. These
    estimates are not individual ballot records.
  </div>
</aside>
<h3>At exclusion <span class="observed">Published</span></h3>
<p>
  Step {origin + 1} · {number(total)} votes transferred, including {number(total - first)} received in
  earlier steps.
</p>
{#each destinations
  .filter((c) => selected.transfers[c.id] > 0)
  .sort((a, b) => selected.transfers[b.id] - selected.transfers[a.id]) as c}
  <div class="entry">
    <i style:background={c.style.colour}></i>{c.party ? c.style.name : c.name}<small>
      {number(selected.transfers[c.id])}
    </small><b>{percent(selected.transfers[c.id], total)}</b>
  </div>
{/each}

<style>
  label,
  h3 {
    font-size: 14px;
    font-weight: 630;
  }
  select {
    display: block;
    color: inherit;
    background: white;
    border: 1px solid #d8dbea;
    border-radius: 8px;
    padding: 11px;
    margin-top: 9px;
    font: inherit;
    font-weight: 500;
    width: 100%;
    cursor: pointer;
  }
  h3 {
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 16px;
    margin: 25px 0 6px;
    letter-spacing: -0.3px;
  }
  h3 span {
    font-size: 11px;
    background: #eeebff;
    color: var(--accent);
    padding: 4px 7px;
    border-radius: 6px;
    letter-spacing: 0;
  }
  h3 .observed {
    background: #e3f6ee;
    color: #147953;
  }
  p,
  aside {
    font-size: 13px;
    color: var(--muted);
    line-height: 1.55;
    margin: 0 0 10px;
  }
  .split {
    display: flex;
    height: 13px;
    gap: 2px;
    border-radius: 5px;
    overflow: hidden;
    margin: 14px 0 7px;
  }
  .entry {
    display: flex;
    gap: 10px;
    align-items: center;
    font-weight: 550;
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
    font-variant-numeric: tabular-nums;
  }
  small {
    margin-left: auto;
    color: var(--muted);
    font-size: 13px;
    font-weight: 450;
    white-space: nowrap;
  }
  b {
    font-weight: 640;
    min-width: 53px;
    text-align: right;
  }
  aside {
    display: flex;
    gap: 10px;
    padding: 13px;
    background: #f5f6fb;
    border-radius: 9px;
    margin-top: 15px;
    font-size: 12px;
  }
</style>
