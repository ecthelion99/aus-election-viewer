<script lang="ts">
  import { Search, X } from '@lucide/svelte';
  import type { Summary } from '../../core/election';
  import { party } from '../../core/parties';
  let { seats, pick }: { seats: Summary[]; pick: (id: string) => void } = $props();
  let query = $state('');
  let open = $state(false);
  let field: HTMLInputElement;
  const matches = $derived(
    seats.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()))
  );
  function choose(id: string) {
    query = '';
    open = false;
    field.blur();
    pick(id);
  }
</script>

<div
  class="search float"
  onfocusout={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) open = false;
  }}
>
  <label>
    <Search size={19} /><input
      placeholder="Search 88 districts"
      aria-label="Search districts"
      bind:this={field}
      bind:value={query}
      onfocus={() => (open = true)}
      oninput={() => (open = true)}
      onkeydown={(e) => {
        if (e.key === 'Enter' && matches.length) choose(matches[0].id);
        if (e.key === 'Escape') field.blur();
      }}
    />
    {#if query}<button
        aria-label="Clear search"
        onclick={() => {
          query = '';
          field.focus();
        }}
      >
        <X size={17} />
      </button>{/if}
  </label>
  {#if open}
    <div class="results">
      {#each matches as seat}
        <button onclick={() => choose(seat.id)}>
          <i style:background={party(seat.leaderName ? seat.leader : 'pending').colour}
          ></i>{seat.name}
        </button>
      {:else}<p>No matching districts</p>{/each}
    </div>
  {/if}
</div>

<style>
  .search {
    position: absolute;
    top: var(--pad);
    left: var(--pad);
    width: min(276px, 50%);
    z-index: 4;
    overflow: hidden;
  }
  label,
  .results button {
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 0 15px;
    color: var(--muted);
    height: 46px;
  }
  input {
    width: 100%;
    min-width: 0;
    font: inherit;
    outline: none;
    border: 0;
    color: var(--ink);
    background: none;
  }
  input::placeholder {
    color: #677186;
  }
  .results {
    border-top: 1px solid var(--line);
    max-height: min(320px, 34dvh);
    overflow-y: auto;
    padding: 4px;
  }
  .results button {
    width: 100%;
    color: var(--ink);
    height: 38px;
    border-radius: 6px;
  }
  .results button:hover,
  .results button:focus {
    background: #f0effe;
  }
  p {
    padding: 0 12px;
  }
  @media (max-width: 700px) {
    .search {
      width: 57%;
    }
    label {
      height: 40px;
      padding: 0 10px;
      gap: 6px;
    }
  }
</style>
