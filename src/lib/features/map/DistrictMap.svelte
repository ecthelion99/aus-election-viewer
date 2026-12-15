<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { select } from 'd3-selection';
  import { zoom, zoomIdentity } from 'd3-zoom';
  import { Plus, Minus, Maximize, LocateFixed, ChevronDown, Layers, Map } from '@lucide/svelte';
  import { party } from '../../core/parties';
  import type { Summary } from '../../core/election';
  import Search from './Search.svelte';
  import { fit, labels, project, type Atlas } from './geometry';
  import { layers, muted, unavailable, palette, type Filters, type Results } from './filters';
  let {
    seats,
    active,
    pick,
    filters,
    results,
    update
  }: {
    seats: Summary[];
    active: string;
    pick: (id: string) => void;
    filters: Filters;
    results: Results;
    update: (changes: Partial<Filters>) => void;
  } = $props();
  let svg: SVGSVGElement;
  let width = $state(0),
    height = $state(0);
  let atlas = $state.raw<Atlas>();
  let transform = $state.raw(zoomIdentity);
  const flow = $derived(filters.layer === 'transfer' || filters.layer === 'estimate');
  let error = $state(false);
  let hovering = $state('');
  let byId = $derived(new globalThis.Map(seats.map((s) => [s.id, s])));
  const values = $derived(Object.values(results));
  const keys = $derived([...new Set(values.flatMap((r) => (r.key !== undefined ? [r.key] : [])))]);
  let visible = $derived(atlas ? labels(atlas, transform, width, height, active) : []);
  let selected = $derived(atlas?.shapes.find((d) => d.id === active));
  let statewide = $derived(
    atlas ? fit(atlas.bounds, width, height, Math.min(width * 0.05, 36)) : zoomIdentity
  );
  let wide = $derived(transform.k <= statewide.k * 1.3);
  const zoomer = zoom<SVGSVGElement, unknown>()
    .clickDistance(4)
    .on('zoom', (e) => {
      transform = e.transform;
      hovering = '';
    });
  onMount(() => {
    const canvas = select(svg);
    canvas.call(zoomer);
    fetch('/data/vic-2026/geometry.json')
      .then((r) => r.json())
      .then((g) => (atlas = project(g)))
      .catch(() => (error = true));
    return () => {
      canvas.on('.zoom', null);
    };
  });
  export function show(target: string) {
    if (!atlas || !width || !height) return;
    const shape = atlas.shapes.find((d) => d.id === target);
    const k = Math.min(24, Math.max(10, width / 50));
    const t =
      target === 'state'
        ? statewide
        : shape
          ? fit(shape.bounds, width, height, Math.min(width, height) * 0.29)
          : zoomIdentity
              .translate(width / 2, height / 2)
              .scale(k)
              .translate(-atlas.metro[0], -atlas.metro[1]);
    zoomer.transform(select(svg), t);
  }
  $effect(() => {
    if (atlas && width && height) {
      zoomer.scaleExtent([statewide.k, 100]).translateExtent([
        [-300, 0],
        [1300, 1000]
      ]);
      untrack(() => show(!active ? 'state' : active === 'melbourne' ? 'metro' : active));
    }
  });
  function choose(id: string, focus = false) {
    if (focus || wide) show(id);
    pick(id);
  }
</script>

<section aria-label="District map" bind:clientWidth={width} bind:clientHeight={height}>
  <svg class="map" bind:this={svg} role="group" aria-label="Victoria's 88 districts">
    <rect
      width="100%"
      height="100%"
      fill="transparent"
      role="button"
      tabindex="-1"
      aria-label="Clear district on map"
      onclick={() => pick('')}
      onkeydown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') pick('');
      }}
    />
    {#if atlas}
      <g transform={transform.toString()}>
        {#each atlas.shapes as d (d.id)}
          {@const result = results[d.id]}
          <desc id={`result-${d.id}`}>{result.text}</desc>
          <path
            d={d.d}
            fill={active === d.id && result.key !== undefined
              ? party(result.key).colour
              : result.fill}
            aria-describedby={`result-${d.id}`}
            role="button"
            tabindex="0"
            aria-label={d.name}
            aria-pressed={active === d.id}
            onclick={() => choose(d.id)}
            onkeydown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                choose(d.id, true);
              }
            }}
            onpointerenter={(e) => {
              if (e.pointerType === 'mouse') hovering = d.id;
            }}
            onpointerleave={() => (hovering = '')}
          />
        {/each}
        {#if selected}<path class="outline halo" d={selected.d} /><path
            class="outline"
            d={selected.d}
          />{/if}
      </g>
      {#each visible as label (label.id)}
        {#if !label.selected}<text x={label.x} y={label.y}>{label.name}</text>{/if}
      {/each}
      {#if transform.k > 9 && width > 560 && transform.applyX(atlas.bay[0]) > 310}<text
          class="bay"
          x={transform.applyX(atlas.bay[0])}
          y={transform.applyY(atlas.bay[1])}
        >
          Port Phillip Bay
        </text>{/if}
    {/if}
  </svg>
  {#if selected}<div
      class="pin"
      style:left={`${transform.applyX(selected.x)}px`}
      style:top={`${transform.applyY(selected.y)}px`}
    >
      {selected.name}
    </div>{/if}
  <Search {seats} pick={(id) => choose(id, true)} />
  <button class="float overview" onclick={() => show(wide ? 'metro' : 'state')}>
    {#if wide}<Map size={16} />Melbourne{:else}<Maximize size={16} />Statewide{/if}
  </button>
  {#if error}<p>Map unavailable. Search for a district instead.</p>{/if}
  {#if hovering && hovering !== active}
    {@const s = byId.get(hovering)!}
    <div class="hint float">
      <b>{s.name}</b>{flow || filters.rank || filters.layer === 'declared'
        ? results[s.id].text
        : s.leaderName
          ? `${s.declared ? 'Elected' : 'Leading'}: ${s.leaderName} · ${party(s.leader).name}`
          : 'No leader published'}
    </div>
  {/if}
  <div class="legend float">
    <label>
      <Layers size={16} />{layers[filters.layer]}<ChevronDown size={15} />
      <select
        aria-label="Map layer"
        value={filters.layer}
        onchange={(e) => update({ layer: e.currentTarget.value as Filters['layer'] })}
      >
        {#each Object.entries(layers) as [id, name]}<option value={id}>{name}</option>{/each}
      </select>
    </label>
    {#if filters.rank}<div class="caption">
        {filters.rank} · Top {filters.top} · {filters.stage === 'first'
          ? 'First prefs'
          : 'After distribution'}
      </div>{/if}
    {#if flow}
      <div class="scale"><span>0%</span><b>{filters.from} → {filters.to}</b><span>100%</span></div>
      <div class="ramp">
        {#each palette as colour}<div style:background={colour}></div>{/each}
      </div>
    {/if}
    <div class="keys">
      {#each keys as k}<span>
          <i style:background={party(k).fill}></i>{k === 'pending' && filters.layer === 'declared'
            ? 'Undeclared'
            : party(k).name}
        </span>{/each}
      {#if values.some((r) => r.status === 'filtered')}<span>
          <i style:background={muted}></i>Filtered out
        </span>{/if}
      {#if values.some((r) => r.status === 'missing')}<span>
          <i style:background={unavailable}></i>No data
        </span>{/if}
    </div>
  </div>
  <div class="zoom">
    {#if active}<button
        class="float"
        title="Centre selected district"
        aria-label="Centre selected district"
        onclick={() => show(active)}
      >
        <LocateFixed size={18} />
      </button>{/if}
    <div class="float">
      <button aria-label="Zoom in" onclick={() => zoomer.scaleBy(select(svg), 1.5)}>
        <Plus size={19} />
      </button><button aria-label="Zoom out" onclick={() => zoomer.scaleBy(select(svg), 1 / 1.5)}>
        <Minus size={19} />
      </button>
    </div>
  </div>
</section>

<style>
  section {
    position: relative;
    background: #e6f0f7;
    overflow: hidden;
    height: 100%;
    --pad: clamp(16px, 2vw, 30px);
  }
  .map {
    width: 100%;
    height: 100%;
    cursor: grab;
    touch-action: none;
  }
  .map:active {
    cursor: grabbing;
  }
  path {
    vector-effect: non-scaling-stroke;
    stroke: #fff;
    stroke-width: 1.9;
    stroke-linejoin: round;
    cursor: pointer;
  }
  /* A native SVG focus ring scales with the zoomed bounding box. */
  path[role='button']:focus {
    outline: none;
  }
  path:hover {
    filter: brightness(0.94);
  }
  path[role='button']:focus-visible {
    stroke: var(--accent);
    stroke-width: 5;
    filter: brightness(0.8);
  }
  .outline {
    fill: none;
    stroke: #192b43;
    stroke-width: 2.6;
    pointer-events: none;
  }
  .halo {
    stroke: #fff;
    stroke-width: 6;
  }
  text {
    pointer-events: none;
    fill: #1e3651;
    font:
      560 12px 'Inter Variable',
      sans-serif;
    text-anchor: middle;
    dominant-baseline: middle;
    paint-order: stroke;
    stroke: #ffffff75;
    stroke-width: 2.4;
    stroke-linejoin: round;
  }
  text.bay {
    fill: #7c9bb4;
    font-size: 12px;
    font-style: italic;
    letter-spacing: 1.2px;
    stroke: none;
  }
  .pin {
    position: absolute;
    background: #19283e;
    color: white;
    font-size: 13px;
    font-weight: 650;
    letter-spacing: -0.2px;
    padding: 7px 12px;
    border-radius: 7px;
    transform: translate(-50%, -110%);
    pointer-events: none;
    box-shadow: 0 2px 5px #19283e26;
  }
  .pin:after {
    content: '';
    position: absolute;
    width: 9px;
    height: 9px;
    background: inherit;
    left: calc(50% - 5px);
    bottom: -4px;
    transform: rotate(45deg);
  }
  .overview,
  .legend,
  .zoom,
  .hint,
  p {
    position: absolute;
  }
  .overview {
    right: var(--pad);
    top: var(--pad);
    font-size: 13px;
    font-weight: 570;
    gap: 9px;
    padding: 0 15px;
    height: 46px;
  }
  .legend {
    bottom: var(--pad);
    left: var(--pad);
    padding: 15px 18px 17px;
  }
  .caption,
  .scale {
    font-size: 11px;
    margin: 8px 0;
  }
  .scale,
  .ramp {
    display: flex;
    justify-content: space-between;
    gap: 1px;
  }
  .ramp {
    margin-bottom: 8px;
    border-radius: 3px;
    overflow: hidden;
  }
  .ramp div {
    height: 8px;
    flex: 1;
  }
  .keys {
    display: grid;
    grid-template-columns: auto auto;
    gap: 10px 21px;
    font-weight: 500;
    font-size: 12px;
  }
  .keys span,
  label {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  label {
    position: relative;
    cursor: pointer;
    font-weight: 650;
    font-size: 13px;
    margin-bottom: 14px;
  }
  label :global(svg:last-of-type) {
    margin-left: auto;
  }
  select {
    position: absolute;
    inset: 0;
    width: 100%;
    opacity: 0;
    cursor: pointer;
  }
  label:focus-within {
    outline: 2px solid var(--accent);
  }
  .zoom div {
    display: grid;
  }
  .zoom {
    display: grid;
    gap: 10px;
    right: var(--pad);
    bottom: var(--pad);
  }
  .zoom button {
    width: 42px;
    height: 42px;
    justify-content: center;
  }
  .zoom button + button {
    border-top: 1px solid var(--line);
  }
  .zoom button:hover,
  .overview:hover {
    color: var(--accent);
  }
  .hint,
  p {
    top: calc(var(--pad) + 58px);
    left: var(--pad);
    padding: 11px 15px;
    font-size: 12px;
    pointer-events: none;
    max-width: 80%;
  }
  .hint b {
    display: block;
    margin-bottom: 4px;
    font-size: 14px;
  }
  @media (max-width: 760px) {
    section {
      --pad: 12px;
    }
    .overview {
      padding: 0 10px;
      height: 40px;
      gap: 6px;
      font-size: 12px;
    }
    .zoom button {
      height: 34px;
      width: 34px;
    }
    .legend {
      padding: 9px 11px;
    }
    label {
      margin: 0;
      font-size: 12px;
    }
    .keys {
      display: none;
    }
    .legend:focus-within .keys {
      display: grid;
      margin-top: 10px;
    }
    text {
      font-size: 11px;
    }
  }
</style>
