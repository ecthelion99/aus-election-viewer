<script lang="ts">
  import '@fontsource-variable/inter';
  import './app.css';
  import { page } from '$app/state';
  import { pushState, replaceState } from '$app/navigation';
  import { Landmark, Info, Share2, Check, X, ChevronRight, Copy } from '@lucide/svelte';
  import DistrictMap from '../lib/features/map/DistrictMap.svelte';
  import Detail from '../lib/features/Detail.svelte';
  import type { Election } from '../lib/core/election';
  import MapFilters from '../lib/features/map/MapFilters.svelte';
  import {
    defaults,
    mapResult,
    readFilters,
    type Filters,
    type MapData,
    type Results
  } from '../lib/features/map/filters';
  let { data }: { data: { election: Election; mapData: MapData } } = $props();
  let election = $derived(data.election);
  let current = $derived(page.shallow?.url ?? page.url);
  let query = $derived(
    typeof window === 'undefined' ? new URLSearchParams() : new URL(current.href).searchParams
  );
  let district = $derived(query.get('district') ?? 'melbourne');
  let seat = $derived(election.seats.find((s) => s.id === district));
  let map: DistrictMap;
  const filters = $derived(readFilters(query, data.mapData.parties));
  const results: Results = $derived(
    Object.fromEntries(
      election.seats.map((s) => [s.id, mapResult(s, data.mapData.stats[s.id], filters)])
    )
  );
  function update(changes: Partial<Filters>) {
    const url = new URL(current.href);
    for (const [key, value] of Object.entries(changes)) {
      if (value === defaults[key as keyof Filters]) url.searchParams.delete(key);
      else url.searchParams.set(key, String(value));
    }
    replaceState(url, {});
  }

  let dialog: HTMLDialogElement;
  let sharing = $state(false),
    copied = $state(false);
  function show(share: boolean) {
    sharing = share;
    copied = false;
    dialog.showModal();
  }
  function pick(id: string) {
    const url = new URL(current.href);
    if (!id && !seat) return;
    for (const key of ['step', 'view', 'origin']) url.searchParams.delete(key);
    url.searchParams.set('district', id || 'none');
    pushState(url, {});
    document.querySelector('.panel')?.scrollTo(0, 0);
  }
  function change(key: string, value: string) {
    const url = new URL(current.href);
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    replaceState(url, {});
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href);
      copied = true;
    } catch {
      dialog.querySelector('input')?.select();
    }
  }
</script>

<svelte:head>
  <title>{seat?.name ?? 'Victoria'} · Ballot Atlas</title><meta
    name="description"
    content="Explore Victoria's 2026 lower house election, district by district and transfer by transfer."
  />
</svelte:head>
<header>
  <a class="brand" href="/"><img src="/mark.svg" alt="" width="34" height="34" />Ballot Atlas</a>
  <div class="context">
    <Landmark size={17} />Victoria 2026 <span><ChevronRight size={14} />Lower house</span>
  </div>
  <nav>
    <button aria-label="About the data" onclick={() => show(false)}>
      <Info size={17} /><span>About the data</span>
    </button><button class="share" aria-label="Share" onclick={() => show(true)}>
      <Share2 size={16} /><span>Share</span>
    </button>
  </nav>
</header>
<main>
  <DistrictMap
    bind:this={map}
    seats={election.seats}
    active={seat?.id ?? ''}
    {pick}
    {filters}
    {results}
    {update}
  />
  <div class="panel">
    {#if seat || district === 'none'}
      {#key district}<MapFilters
          {seat}
          seats={election.seats}
          {filters}
          parties={data.mapData.parties}
          {results}
          {update}
          pick={(id) => {
            if (id) map.show(id);
            pick(id);
          }}
        />{/key}
    {/if}
    {#if seat}
      {#key seat.id}<Detail
          {seat}
          {query}
          {change}
          index={election.source}
          retrieved={election.retrieved}
        />{/key}
    {:else if district !== 'none'}<h1>District not found</h1>
      <a href="/">Return to Melbourne</a>{/if}
  </div>
</main>
<dialog bind:this={dialog} aria-label={sharing ? 'Share this view' : 'About the data'}>
  <button class="close" aria-label="Close" onclick={() => dialog.close()}><X size={20} /></button>
  {#if sharing}
    <h2>Share this view</h2>
    <p>The link includes your map filters, district selection and count view.</p>
    <input
      aria-label="Share URL"
      value={current.href}
      readonly
      onclick={(e) => e.currentTarget.select()}
    />
    <button class="copy" onclick={copy}>
      {#if copied}<Check size={16} />Copied{:else}<Copy size={16} />Copy link{/if}
    </button>
  {:else}
    <h2>About the data</h2>
    <p>
      Ballot Atlas is an independent explorer of the 2026 Victorian Legislative Assembly election.
      Results are a snapshot, not a live count.
    </p>
    <h3>Results</h3>
    <p>
      <a href={election.source} target="_blank" rel="noreferrer">Victorian Electoral Commission</a>
      · {election.updated}. Retrieved {new Date(election.retrieved).toLocaleDateString('en-AU', {
        dateStyle: 'long',
        timeZone: 'Australia/Melbourne'
      })}.
    </p>
    <p>
      {election.seats.filter((s) => s.available).length} of 88 distributions available. {election.seats.filter(
        (s) => s.declared
      ).length} seats declared. Leading party uses the latest available final pair or indicative two-candidate
      count, independent of the replay step.
    </p>
    <h3>Preference flows</h3>
    <p>
      Transfers are published counts. The estimated final split assumes that first preferences and
      votes received in earlier rounds move in the same proportions at each exclusion. It cannot
      recover individual ballots.
    </p>
    <h3>Map</h3>
    <p>
      Adapted from <a
        href="https://discover.data.vic.gov.au/dataset/vicmap-admin-state-assembly-polygon-2022"
      >
        Vicmap Admin – State Assembly Polygon 2022
      </a>, © State of Victoria (Victorian Electoral Commission),
      <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Reprojected, simplified
      and rounded for display.
    </p>
  {/if}
</dialog>
