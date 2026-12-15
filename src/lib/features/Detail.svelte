<script lang="ts">
  import { onMount } from 'svelte';
  import { ChartNoAxesColumn, GitFork, ExternalLink, Clock3 } from '@lucide/svelte';
  import { number, percent, distribution, type Count, type Summary } from '../core/election';
  import { party } from '../core/parties';
  import CandidateTable from './replay/CandidateTable.svelte';
  import StepControls from './replay/StepControls.svelte';
  import TransferDiagram from './replay/TransferDiagram.svelte';
  import FlowExplorer from './flows/FlowExplorer.svelte';
  let {
    seat,
    query,
    change,
    index,
    retrieved
  }: {
    seat: Summary;
    query: URLSearchParams;
    change: (key: string, value: string) => void;
    index: string;
    retrieved: string;
  } = $props();
  let count = $state.raw<Count>();
  let failed = $state(false);
  let flows = $derived(query.get('view') === 'flows');
  let step = $derived(Number(query.get('step')));
  let origin = $derived(Number(query.get('origin')));
  async function load() {
    failed = false;
    try {
      const r = await fetch(`/data/vic-2026/seats/${seat.id}.json`);
      if (!r.ok) throw new Error('Missing distribution');
      const data = distribution.parse(await r.json());
      if (data.id !== seat.id) throw new Error('Wrong district');
      count = data;
    } catch {
      failed = true;
    }
  }
  onMount(() => {
    if (seat.available) void load();
  });
</script>

<div class="heading">
  <h1>{seat.name}</h1>
  <span class:declared={seat.declared}><i></i>{seat.declared ? 'Declared' : 'Provisional'}</span>
</div>
{#if count}
  <div class="stats">
    {number(count.formal)} formal votes <em></em>
    {percent(count.formal + count.informal, count.enrolled)} turnout
  </div>
  {#if seat.declared}<p>Elected: {seat.leaderName} · {party(seat.leader).name}</p>{/if}
  <div class="tabs">
    <button class:active={!flows} aria-pressed={!flows} onclick={() => change('view', '')}>
      <ChartNoAxesColumn size={17} />Count replay
    </button>
    <button class:active={flows} aria-pressed={flows} onclick={() => change('view', 'flows')}>
      <GitFork size={17} />Preference flows
    </button>
  </div>
  {#if flows}
    <FlowExplorer
      {count}
      origin={Number.isInteger(origin) && count.rounds[origin] ? origin : 0}
      change={(n) => change('origin', String(n))}
    />
  {:else if !Number.isInteger(step) || step < 0 || step > count.rounds.length}
    <p>
      Step unavailable. <button onclick={() => change('step', '')}>
        Return to first preferences
      </button>
    </p>
  {:else}
    <StepControls {count} {step} change={(n) => change('step', String(n))} />
    <CandidateTable {count} {step} />
    <TransferDiagram {count} {step} />
  {/if}
{:else if !seat.available}
  <div class="notice">
    <Clock3 size={22} />
    <h2>Distribution not yet available</h2>
    <p>
      The VEC had not published a preference distribution for this district at the time of this
      snapshot.
    </p>
    {#if seat.leaderName}<p>
        {seat.declared ? 'Elected' : 'Provisional leader'}: <b>{seat.leaderName}</b> · {party(
          seat.leader
        ).name}
      </p>{/if}
  </div>
{:else if failed}<p>Couldn't load the distribution. <button onclick={load}>Try again</button></p>
{:else}<p>Loading distribution…</p>{/if}
<footer>
  <a
    href={count?.source ?? `${index}/${seat.name.replaceAll(' ', '-')}-District-results`}
    target="_blank"
    rel="noreferrer"
  >
    VEC results <ExternalLink size={13} />
  </a>{count?.updated
    ? `Updated ${count.updated.split(', ')[1].split(' ').slice(0, 3).join(' ')}`
    : `Retrieved ${retrieved.slice(0, 10)}`}
</footer>

<style>
  .heading,
  .heading span,
  .stats,
  .tabs,
  footer,
  footer a {
    display: flex;
    align-items: center;
  }
  .heading,
  footer {
    justify-content: space-between;
    gap: 6px;
  }
  .heading span {
    gap: 6px;
    font-size: 12px;
    background: #fff5db;
    color: #8a540b;
    padding: 6px 10px;
    border-radius: 20px;
    font-weight: 550;
  }
  .heading i {
    width: 7px;
    height: 7px;
    background: #e7a31a;
  }
  .heading .declared {
    background: #ebfaf0;
    color: #176d45;
  }
  .declared i {
    background: #16825b;
  }
  .stats {
    color: var(--muted);
    gap: 10px;
    margin-top: 8px;
    font-size: 13px;
  }
  em {
    width: 3px;
    height: 3px;
    border-radius: 50%;
    background: currentColor;
  }
  .tabs {
    margin: 22px 0;
    border-bottom: 1px solid var(--line);
    gap: 23px;
  }
  .tabs button {
    color: var(--muted);
    gap: 8px;
    padding: 11px 3px 14px;
    border-bottom: 2px solid transparent;
    font-weight: 580;
    margin-bottom: -1px;
    letter-spacing: -0.18px;
  }
  .tabs button.active {
    border-color: var(--accent);
    color: var(--accent);
  }
  footer {
    margin-top: 15px;
    font-size: 11.5px;
    color: var(--muted);
  }
  footer a {
    gap: 5px;
    text-decoration: none;
    color: inherit;
    font-weight: 550;
  }
  footer a:hover {
    color: var(--accent);
  }
  p {
    margin-top: 14px;
    font-size: 13px;
    color: var(--muted);
    line-height: 1.6;
  }
  p button {
    color: var(--accent);
  }
  .notice {
    background: #f6f7fb;
    border-radius: 12px;
    margin: 24px 0;
    padding: 22px;
  }
  .notice h2 {
    font-size: 17px;
    margin-top: 12px;
  }
  @media (max-width: 500px) {
    .tabs {
      gap: 15px;
      margin: 15px 0;
    }
    .tabs button {
      font-size: 13px;
      gap: 5px;
    }
  }
</style>
