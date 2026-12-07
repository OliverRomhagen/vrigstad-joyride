<!--
  Mutate as one control: the left half mutates (M), the right half shows how far and opens the amount, as named steps
  from a nudge to anything, and a fine control (a knob or a fader, as the viewer prefers).
-->
<script>
import ChevronDown from '@lucide/svelte/icons/chevron-down';
import WandSparkles from '@lucide/svelte/icons/wand-sparkles';
import { GUIDE_PART } from '../guide.js';
import { fmt, TAPER } from '../logic.js';
import { KEYS } from '../studio.svelte.js';
import Control from './Control.svelte';

let { studio } = $props();
const uid = $props.id();

/** named amounts, each how far (in % of its slider) Mutate may move a knob */
const STEPS = [
  { label: 'Nudge', percent: 3 },
  { label: 'Tweak', percent: 10 },
  { label: 'Vary', percent: 25 },
  { label: 'Shake', percent: 50 },
  { label: 'Anything', percent: 100 },
];
const AMOUNT = { min: 0.01, max: 1, taper: TAPER.LINEAR, unit: '%' };
</script>

<div class="mutate" data-guide={GUIDE_PART.MUTATE}>
  <button
    class="btn mutate-go"
    type="button"
    aria-label="Mutate"
    aria-keyshortcuts="M"
    title="Mutate: move every unlocked knob a random distance, up to {studio.amount} % ({KEYS.MUTATE.label})"
    onclick={() => studio.mutate()}
  >
    <!-- the wand alone, so it and its amount read as one control -->
    <WandSparkles />
  </button>
  <button
    class="btn mutate-amount"
    type="button"
    popovertarget="{uid}-pop"
    aria-label="Mutate amount: {studio.amount} %"
    style="anchor-name: --{uid}-pop"
  >
    {studio.amount} %<ChevronDown />
  </button>
  <div id="{uid}-pop" popover="auto" class="help-pop mutate-pop" style="position-anchor: --{uid}-pop">
    <p class="mutate-head">How far Mutate may move each unlocked knob</p>
    <div class="mutate-steps">
      {#each STEPS as step (step.label)}
        <button
          type="button"
          aria-pressed={studio.amount === step.percent}
          onclick={() => studio.setAmount(step.percent)}
        >
          {step.label}<span>{step.percent} %</span>
        </button>
      {/each}
    </div>
    <div class="knob mutate-fine">
      <label for="{uid}-fine">exactly</label>
      <Control
        {studio}
        id="{uid}-fine"
        label="Mutate amount"
        value={studio.amount / 100}
        scale={AMOUNT}
        text={fmt(studio.amount / 100, '%')}
        oninput={v => studio.setAmount(v * 100)}
      />
      <output for="{uid}-fine">{studio.amount} %</output>
    </div>
  </div>
</div>
