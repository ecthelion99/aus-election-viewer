<script lang="ts">
  import { ChevronDown } from '@lucide/svelte';
  import { number, percent, type Count } from '../../core/election';
  import { party } from '../../core/parties';
  import { replay, sum } from '../../systems/single-member/replay';
  let { count, step }: { count: Count; step: number } = $props();
  let rows = $derived(replay(count, step));
  let showEliminated = $state(true);
  const eliminated = $derived(rows.filter((row) => row.excluded));
  let transfer = $derived(step ? sum(count.rounds[step - 1].transfers) : 0);
  let max = $derived(Math.max(...rows.map((r) => r.total), count.majority));
</script>

<table>
  <thead>
    <tr>
      <th>Candidate</th>{#if step}<th>Transfer</th>{/if}<th>Votes</th><th>Share</th>
    </tr>
  </thead>
  <tbody>
    {#each rows.filter((row) => !row.excluded) as row (row.id)}
      {@const p = party(row.party)}
      <tr style:--colour={p.colour}>
        <td>
          <div class="identity">
            <span class="code" title={row.party || 'Independent'}>{p.code}</span><span>
              {row.name}
            </span>
          </div>
          <div class="track">
            <div style:width={`${(100 * row.total) / max}%`}></div>
          </div>
        </td>
        {#if step}<td class="gain">
            {#if row.gain}+{number(row.gain)}<small>{percent(row.gain, transfer)}</small>{/if}
          </td>{/if}
        <td>{number(row.total)}</td>
        <td>{percent(row.total, count.formal)}</td>
      </tr>
    {/each}
    {#if eliminated.length}
      <tr>
        <td colspan="4" class="toggle">
          <button aria-expanded={showEliminated} onclick={() => (showEliminated = !showEliminated)}>
            Eliminated candidates ({eliminated.length})
            <ChevronDown size={15} />
          </button>
        </td>
      </tr>
      {#if showEliminated}
        {#each eliminated as row (row.id)}
          {@const p = party(row.party)}
          <tr class="out" style:--colour={p.colour}>
            <td colspan="4">
              <div class="identity">
                <span class="code" title={row.party || 'Independent'}>{p.code}</span>
                {row.name}
              </div>
            </td>
          </tr>
        {/each}
      {/if}
    {/if}
  </tbody>
</table>
<p>Majority needed <b>{number(count.majority)} votes</b></p>

<style>
  table {
    font-variant-numeric: tabular-nums;
    border-collapse: collapse;
    width: 100%;
    text-align: right;
    margin-top: 21px;
  }
  th {
    text-transform: uppercase;
    letter-spacing: 1px;
    font-size: 10.5px;
    color: var(--muted);
    font-weight: 650;
    padding: 0 0 9px;
  }
  th:first-child,
  td:first-child {
    text-align: left;
    width: 100%;
  }
  td {
    padding: 11px 0 10px;
    border-top: 1px solid var(--line);
    font-size: 14px;
    font-weight: 590;
  }
  td:not(:first-child),
  th:not(:first-child) {
    min-width: 73px;
  }
  td:last-child {
    color: var(--muted);
    font-weight: 480;
  }
  .identity {
    display: flex;
    align-items: center;
    gap: 9px;
    letter-spacing: -0.23px;
  }
  .code {
    font-size: 10px;
    font-weight: 760;
    letter-spacing: 0.2px;
    border-radius: 4px;
    background: color-mix(in srgb, var(--colour) 12%, white);
    color: color-mix(in srgb, var(--colour) 78%, black);
    padding: 3px 0;
    min-width: 37px;
    text-align: center;
  }
  .track {
    margin-top: 7px;
    height: 6px;
    border-radius: 6px;
    background: #eff1f6;
  }
  .track div {
    height: 100%;
    border-radius: 6px;
    background: var(--colour);
    transition: width 0.38s;
  }
  td.toggle {
    padding: 0;
  }
  .toggle button {
    width: 100%;
    justify-content: space-between;
    padding: 11px 0;
    font-size: 12px;
    font-weight: 600;
  }
  .toggle button:hover {
    color: var(--accent);
  }
  .toggle button[aria-expanded='true'] :global(svg) {
    transform: rotate(180deg);
  }
  .out td {
    font-size: 12px;
    background: none;
    color: #778093;
    font-weight: 450;
  }
  .out .code {
    filter: grayscale(1);
  }
  .gain {
    color: #128553;
    font-size: 12px;
  }
  small {
    display: block;
    font-size: 10px;
  }
  p {
    font-size: 12px;
    color: var(--muted);
    display: flex;
    justify-content: space-between;
    border-top: 1px solid var(--line);
    margin: 0;
    padding: 13px 0;
  }
  b {
    font-weight: 600;
  }
  @media (max-width: 1050px), (max-height: 830px) {
    td {
      padding: 9px 0;
      font-size: 13px;
    }
    td:not(:first-child),
    th:not(:first-child) {
      min-width: 61px;
    }
  }
  @media (max-width: 490px) {
    td:not(:first-child),
    th:not(:first-child) {
      min-width: 52px;
    }
    td {
      font-size: 12px;
    }
    .identity {
      gap: 6px;
    }
    th {
      font-size: 9px;
      letter-spacing: 0.6px;
    }
    .code {
      min-width: 31px;
      font-size: 9px;
    }
  }
</style>
