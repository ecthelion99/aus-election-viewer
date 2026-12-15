<script lang="ts">
  import { SlidersHorizontal, X, ChevronDown, ArrowRight } from '@lucide/svelte';
  import type { Summary } from '../../core/election';
  import { defaults, layers, type Filters, type Results } from './filters';
  let {
    seats,
    seat,
    filters,
    parties,
    results,
    update,
    pick
  }: {
    seats: Summary[];
    seat: Summary | undefined;
    filters: Filters;
    parties: Record<string, string>;
    results: Results;
    update: (changes: Partial<Filters>) => void;
    pick: (id: string) => void;
  } = $props();
  let expanded = $state(false);
  const options = $derived(Object.entries(parties).sort((a, b) => a[1].localeCompare(b[1])));
  const matches = $derived(seats.filter((s) => results[s.id].status === 'match'));
  const flow = $derived(filters.layer === 'estimate' || filters.layer === 'transfer');
  const active = $derived(Boolean(filters.rank) || filters.layer !== 'leader');
</script>

{#if seat}
  <div class="toolbar">
    <button
      class:active={active || expanded}
      aria-expanded={expanded}
      onclick={() => (expanded = !expanded)}
    >
      <SlidersHorizontal size={15} /> Map filters {#if active}· {matches.length}/{seats.length}{/if}<ChevronDown
        size={14}
      />
    </button>
    <button onclick={() => pick('')}><X size={15} />Clear selection</button>
  </div>
{:else}
  <h1>Explore districts</h1>
  <p>Choose a district on the map or below to see its count.</p>
{/if}
{#if !seat || expanded}
  <section aria-label="Map filters">
    <div class="toolbar">
      <strong>Map filters</strong><button onclick={() => update(defaults)}>Reset filters</button>
    </div>
    <label>
      Party to rank
      <select value={filters.rank} onchange={(e) => update({ rank: e.currentTarget.value })}>
        <option value="">All parties</option>
        {#each options as [code, name]}<option value={code}>
            {name}{code === 'IND' ? ' (best placed)' : ''}
          </option>{/each}
      </select>
    </label>
    {#if filters.rank}
      <div class="row">
        <label>
          Rank by
          <select
            value={filters.stage}
            onchange={(e) => update({ stage: e.currentTarget.value as Filters['stage'] })}
          >
            <option value="first">First preferences</option><option value="final">
              After distribution
            </option>
          </select>
        </label>
        <label>
          Finish
          <select
            value={filters.top}
            onchange={(e) => update({ top: Number(e.currentTarget.value) })}
          >
            {#each [2, 3, 4] as n}<option value={n}>Top {n}</option>{/each}
          </select>
        </label>
      </div>
    {/if}
    <label>
      Colour by
      <select
        value={filters.layer}
        onchange={(e) => update({ layer: e.currentTarget.value as Filters['layer'] })}
      >
        {#each Object.entries(layers) as [id, name]}<option value={id}>{name}</option>{/each}
      </select>
    </label>
    {#if flow}
      <div class="pair">
        <label>
          From party
          <select
            value={filters.from}
            onchange={(e) => {
              const from = e.currentTarget.value;
              update({ from, to: from === filters.to ? filters.from : filters.to });
            }}
          >
            {#each options as [code, name]}{#if code !== 'IND'}<option value={code}>
                  {name}
                </option>{/if}{/each}
          </select>
        </label>
        <ArrowRight size={15} />
        <label>
          To party
          <select value={filters.to} onchange={(e) => update({ to: e.currentTarget.value })}>
            {#each options as [code, name]}{#if code !== 'IND' && code !== filters.from}<option
                  value={code}
                >
                  {name}
                </option>{/if}{/each}
          </select>
        </label>
      </div>
      <p>
        {filters.layer === 'transfer'
          ? 'Share of the whole pile sent directly to the receiving party at exclusion. Both candidates must still be in the count at that step.'
          : 'Estimated share of original first preferences reaching a finalist. Each mixed pile is assumed to split proportionally.'}
      </p>
    {/if}
    <div class="count" aria-live="polite">{matches.length} of {seats.length} districts shown</div>
  </section>
{/if}
{#if seat}
  {#if active}<div class="metric">
      <i style:background={results[seat.id].fill}></i>{results[seat.id].text}
    </div>{/if}
{:else}
  <div class="list">
    {#each matches as district}
      {@const result = results[district.id]}
      <button onclick={() => pick(district.id)}>
        <i style:background={result.fill}></i>{district.name}<span>{result.text}</span>
      </button>
    {:else}<p>No districts match. Try changing the party or map layer.</p>{/each}
  </div>
{/if}

<style>
  .toolbar,
  .pair,
  .row,
  .list button,
  .metric {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .toolbar {
    justify-content: space-between;
    margin-bottom: 15px;
  }
  button {
    gap: 6px;
    font: inherit;
    color: var(--muted);
    font-size: 12px;
    font-weight: 560;
    min-height: 28px;
  }
  button:hover,
  button.active,
  section button {
    color: var(--accent);
  }
  .toolbar button[aria-expanded='true'] :global(svg:last-child) {
    transform: rotate(180deg);
  }
  section {
    margin: 10px 0 20px;
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 14px 16px;
    background: #f8f9fd;
  }
  section .toolbar {
    margin: 0;
  }
  label {
    display: block;
    font-weight: 560;
    font-size: 12px;
    min-width: 0;
    margin-top: 12px;
  }
  select {
    display: block;
    width: 100%;
    margin-top: 6px;
    padding: 9px 6px;
    border: 1px solid #d7dbea;
    background: white;
    color: var(--ink);
    font: inherit;
    font-size: 13px;
    font-weight: 450;
    border-radius: 7px;
    cursor: pointer;
  }
  .row label:first-child {
    flex: 2;
  }
  .row label:last-child,
  .pair label {
    flex: 1;
  }
  .pair :global(svg) {
    margin-top: 32px;
  }
  p,
  .count,
  .metric {
    font-size: 12px;
    color: var(--muted);
    line-height: 1.5;
    margin: 10px 0;
  }
  .count {
    color: var(--accent);
    font-weight: 600;
    margin-bottom: 0;
  }
  .list button {
    width: 100%;
    padding: 12px 0;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    color: var(--ink);
    text-align: left;
  }
  .list button:hover {
    color: var(--accent);
  }
  span {
    margin-left: auto;
    text-align: right;
    font-size: 12px;
    color: var(--muted);
    font-weight: 450;
  }
</style>
