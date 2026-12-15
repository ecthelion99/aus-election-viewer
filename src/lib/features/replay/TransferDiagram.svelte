<script lang="ts">
  import { ChevronDown, Waypoints } from '@lucide/svelte';
  import { type Count, number, percent } from '../../core/election';
  import { party } from '../../core/parties';
  import { sankey } from './sankey';

  let { count, step }: { count: Count; step: number } = $props();
  let open = $state(false);
  const chart = $derived(sankey(count, step));
  let panel: HTMLDetailsElement;

  $effect(() => {
    if (!open) return;
    // Reveal the expanded chart, including when the first transfer replaces the prompt.
    const height = chart?.height ?? 0;
    const { top } = panel.getBoundingClientRect();
    if (top >= 0 && top < window.innerHeight && height) {
      panel.scrollIntoView({ block: 'nearest' });
    }
  });
</script>

<details bind:open bind:this={panel}>
  <summary><Waypoints size={16} />Transfer diagram<ChevronDown size={16} /></summary>
  {#if open}
    {#if chart && chart.total > 0}
      {@const source = count.candidates[chart.from]}
      {@const origin = party(source.party)}
      <div class="diagram" style:height={`${chart.height}px`}>
        <div class="source">
          <small>Excluded · {origin.code}</small>
          <strong>{source.name}</strong>
          {number(chart.total)} votes
        </div>
        <svg aria-hidden="true" viewBox={`0 0 100 ${chart.height}`} preserveAspectRatio="none">
          <rect x="0" y={chart.top} width="5" height={chart.sourceHeight} fill={origin.colour} />
          {#each chart.links as { id, start, end, size }}
            <g fill={party(count.candidates[id].party).colour}>
              <path
                d={`M5,${start} C50,${start} 50,${end} 95,${end} v${size}
                    C50,${end + size} 50,${start + size} 5,${start + size} Z`}
                fill-opacity="0.55"
              />
              <rect x="95" y={end} width="5" height={size} />
            </g>
          {/each}
        </svg>
        <ul aria-label={`Transfers from ${source.name}`}>
          {#each chart.links as { id, votes, center }}
            {@const candidate = count.candidates[id]}
            {@const destination = party(candidate.party)}
            <li style:top={`${center}px`}>
              <strong>{candidate.name}</strong>
              <span>
                <small>{destination.code}</small>
                {number(votes)} · {percent(votes, chart.total)}
              </span>
            </li>
          {/each}
        </ul>
      </div>
    {:else}
      <p>
        {step
          ? 'No votes transferred at this step.'
          : 'Advance to the first exclusion to see where the votes went.'}
      </p>
    {/if}
  {/if}
</details>

<style>
  details {
    margin-top: 12px;
    scroll-margin-top: 150px;
    border: 1px solid var(--line);
    border-radius: 10px;
  }
  summary {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    padding: 11px 14px;
    font-size: 13px;
    font-weight: 600;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary :global(svg:last-child) {
    margin-left: auto;
  }
  details[open] summary :global(svg:last-child) {
    transform: rotate(180deg);
  }
  p,
  .diagram {
    color: var(--muted);
    font-size: 12px;
    line-height: 1.4;
    margin: 0 14px 12px;
  }
  .diagram {
    display: grid;
    grid-template-columns: 27% 1fr 42%;
    gap: 9px;
    font-variant-numeric: tabular-nums;
  }
  .source {
    align-self: center;
    text-align: right;
  }
  svg {
    width: 100%;
    height: 100%;
    min-width: 0;
  }
  ul {
    position: relative;
    list-style: none;
    padding: 0;
    margin: 0;
  }
  li {
    position: absolute;
    transform: translateY(-50%);
    width: 100%;
  }
  strong {
    display: block;
    color: var(--ink);
    font-weight: 620;
    overflow-wrap: anywhere;
  }
  small {
    font-weight: 600;
    font-size: 10px;
  }
  span {
    white-space: nowrap;
  }
  @media (max-width: 430px) {
    .diagram {
      font-size: 11px;
      margin-inline: 9px;
      gap: 6px;
    }
  }
</style>
