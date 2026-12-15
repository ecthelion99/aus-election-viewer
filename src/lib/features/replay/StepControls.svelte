<script lang="ts">
  import { ChevronLeft, ChevronRight, Play, Pause, SkipBack, SkipForward } from '@lucide/svelte';
  import type { Count } from '../../core/election';
  import { number } from '../../core/election';
  import { sum } from '../../systems/single-member/replay';
  let { count, step, change }: { count: Count; step: number; change: (step: number) => void } =
    $props();
  let playing = $state(false);
  let last = $derived(count.rounds.length);
  let event = $derived(count.rounds[step - 1]);
  function jump(n: number) {
    playing = false;
    change(n);
  }
  $effect(() => {
    if (!playing) return;
    if (step === last) {
      playing = false;
      return;
    }
    const next = step + 1;
    const timer = setTimeout(() => change(next), 2200);
    return () => clearTimeout(timer);
  });
</script>

<div class="sticky-controls">
  <div class="player">
    <div class="title" aria-live="polite">
      <strong>
        {event ? `${count.candidates[event.from].name} excluded` : 'First preferences'}
      </strong>
      <span>Step {step} of {last}</span>
    </div>
    {#if event}<div class="detail">
        {number(sum(event.transfers))} votes transferred{step === last ? ' · Final pair' : ''}
      </div>{/if}
    <div class="controls">
      <button aria-label="First preferences" disabled={!step} onclick={() => jump(0)}>
        <SkipBack size={16} />
      </button>
      <button aria-label="Previous step" disabled={!step} onclick={() => jump(step - 1)}>
        <ChevronLeft size={20} />
      </button>
      <button
        class="play"
        aria-label={playing ? 'Pause replay' : 'Play replay'}
        onclick={() => {
          if (step === last) change(0);
          playing = !playing;
        }}
      >
        {#if playing}<Pause fill="currentColor" size={15} />{:else}<Play
            fill="currentColor"
            size={15}
          />{/if}
      </button>
      <div class="timeline" style:--progress={`${(step / last) * 100}%`}>
        {#each Array(last + 1) as _, i}
          <div class:done={i <= step} class:current={i === step}></div>
        {/each}
        <input
          type="range"
          aria-label="Count step"
          min="0"
          max={last}
          value={step}
          oninput={(e) => jump(e.currentTarget.valueAsNumber)}
        />
      </div>
      <button aria-label="Next step" disabled={step === last} onclick={() => jump(step + 1)}>
        <ChevronRight size={20} />
      </button>
      <button aria-label="Last step" disabled={step === last} onclick={() => jump(last)}>
        <SkipForward size={16} />
      </button>
    </div>
  </div>
</div>

<style>
  .sticky-controls {
    position: sticky;
    top: 0;
    z-index: 1;
    background: white;
    padding-block: 8px;
    margin-block: -8px;
  }
  .player {
    border: 1px solid #dfdff3;
    background: #f7f7fe;
    border-radius: 12px;
    padding: 16px 18px;
  }
  .title,
  .controls,
  .timeline {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  strong {
    font-size: 15px;
    font-weight: 650;
    letter-spacing: -0.3px;
  }
  .title span {
    font-size: 12px;
    font-weight: 550;
    color: var(--accent);
    white-space: nowrap;
  }
  .detail {
    font-size: 12px;
    color: var(--muted);
    margin-top: 5px;
  }
  .controls {
    margin: 13px -5px -2px;
    gap: 1px;
  }
  button {
    width: 30px;
    height: 34px;
    justify-content: center;
    border-radius: 7px;
    flex-shrink: 0;
  }
  button:hover:not(:disabled) {
    background: #e6e5fa;
  }
  button:disabled {
    opacity: 0.32;
    cursor: auto;
  }
  .play,
  .play:hover:not(:disabled) {
    width: 34px;
    border-radius: 50%;
    color: white;
    background: var(--accent);
    margin-left: 5px;
  }
  .play:hover {
    filter: brightness(0.88);
  }
  .timeline {
    flex: 1;
    position: relative;
    height: 3px;
    background: linear-gradient(to right, var(--accent) var(--progress), #d8d9ec var(--progress));
    margin: 0 11px 0 17px;
    gap: 0;
  }
  .timeline div {
    border-radius: 50%;
    height: 8px;
    width: 8px;
    background: #c7c9de;
  }
  .timeline .done {
    background: var(--accent);
  }
  .timeline .current {
    box-shadow:
      0 0 0 3px var(--accent),
      0 0 0 5px #e4e2fe;
  }
  input {
    margin: 0;
    position: absolute;
    inset: -15px -4px;
    width: calc(100% + 8px);
    height: 34px;
    opacity: 0;
    cursor: pointer;
  }
  .timeline:focus-within {
    outline: 2px solid var(--accent);
    outline-offset: 8px;
  }
  @media (max-width: 520px) {
    .player {
      padding: 14px;
    }
    button {
      width: 26px;
    }
    .timeline {
      margin: 0 8px 0 13px;
    }
  }
</style>
