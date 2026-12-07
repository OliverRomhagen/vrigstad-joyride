<!--
  The Sequence tab: sounds together, in time. Each lane is a sound and the steps it plays on; the deck plays the
  pattern again and again until Stop. A lane set to This sound plays the sound being edited, as it is at each step, so
  a change in Simple or on the board is heard on the next pass.
-->
<script>
import Plus from '@lucide/svelte/icons/plus';
import Trash2 from '@lucide/svelte/icons/trash-2';
import Volume2 from '@lucide/svelte/icons/volume-2';
import VolumeX from '@lucide/svelte/icons/volume-x';
import { BOARDS } from '../boards.js';
import { fmt, TAPER } from '../logic.js';
import { SIMPLE_BOARDS } from '../simple.js';
import { SAVED, SEQ_STEP_COUNTS, SEQ_STEP_MS, THIS_SOUND } from '../studio.svelte.js';
import Control from './Control.svelte';
import Help from './Help.svelte';
import SavePopover from './SavePopover.svelte';

let { studio } = $props();
const uid = $props.id();

/** the step length's control: ms on a cube taper, so the short steps of a shot and its hit get room */
const STEP_SCALE = { min: SEQ_STEP_MS.MIN, max: SEQ_STEP_MS.MAX, taper: TAPER.CUBE, unit: 'ms' };
/** four steps to a beat, as on a drum machine */
const STEPS_PER_BEAT = 4;
let seq = $derived(studio.sequence);
let bpm = $derived(Math.round(60000 / (seq.stepMs * STEPS_PER_BEAT)));
</script>

<div class="seq">
  <div class="seq-bar">
    <div class="knob seq-tempo">
      <label for="{uid}-step">step</label>
      <Control
        {studio}
        id="{uid}-step"
        label="Step length"
        value={seq.stepMs / 1000}
        scale={{ ...STEP_SCALE, min: STEP_SCALE.min / 1000, max: STEP_SCALE.max / 1000, unit: 's' }}
        text="{seq.stepMs} ms"
        oninput={v => studio.setStepMs(v * 1000)}
      />
      <output for="{uid}-step">{seq.stepMs} ms · {bpm} bpm</output>
    </div>
    <label class="seq-count">
      steps
      <select value={seq.count} onchange={e => studio.setStepCount(Number(e.currentTarget.value))}>
        {#each SEQ_STEP_COUNTS as count (count)}
          <option value={count}>{count}</option>
        {/each}
      </select>
    </label>
    <SavePopover
      what="sequence"
      class="btn"
      items={studio.savedSequences}
      currentName={studio.sequenceName}
      empty="No sequence saved yet. Save one to come back to a shot and its hit."
      onsave={name => studio.saveSequence(name)}
      onload={name => studio.loadSequence(name)}
      ondelete={name => studio.deleteSequence(name)}
    />
    <Help key="sequence" />
  </div>

  <div class="seq-lanes" style="--steps: {seq.count}">
    {#each seq.lanes as lane, i (lane.id)}
      <div class={['seq-lane', { muted: lane.muted }]}>
        <div class="seq-head">
          <select
            aria-label="Lane {i + 1}’s sound"
            value={lane.source}
            onchange={e => studio.setLaneSound(lane.id, e.currentTarget.value)}
          >
            <option value={THIS_SOUND}>This sound ({studio.board?.name ?? 'edited'})</option>
            <optgroup label="Synth">
              {#each SIMPLE_BOARDS as board (board.id)}
                <option value={board.id}>{board.name}</option>
              {/each}
            </optgroup>
            <optgroup label="Rack">
              {#each BOARDS.filter(b => Object.keys(b.patch.modules).length) as board (board.id)}
                <option value={board.id}>{board.name}</option>
              {/each}
            </optgroup>
            {#if studio.saved.length}
              <optgroup label="My sounds">
                {#each studio.saved as sound (sound.name)}
                  <option value="{SAVED}{sound.name}">{sound.name}</option>
                {/each}
              </optgroup>
            {/if}
          </select>
          <button
            class="icon"
            type="button"
            aria-pressed={lane.muted}
            aria-label="{lane.muted ? 'Unmute' : 'Mute'} lane {i + 1}"
            title={lane.muted ? 'Unmute' : 'Mute'}
            onclick={() => studio.toggleMute(lane.id)}
          >
            {#if lane.muted}
              <VolumeX />
            {:else}
              <Volume2 />
            {/if}
          </button>
          <button
            class="icon"
            type="button"
            aria-label="Remove lane {i + 1}"
            title="Remove the lane"
            onclick={() => studio.removeLane(lane.id)}
          >
            <Trash2 />
          </button>
        </div>
        <fieldset class="seq-steps" aria-label="Lane {i + 1}’s steps">
          {#each lane.steps as on, step (step)}
            <button
              type="button"
              class={['seq-step', { on, now: studio.seqStep === step, beat: step % STEPS_PER_BEAT === 0 }]}
              aria-pressed={on}
              aria-label="Step {step + 1}, {fmt((step * seq.stepMs) / 1000, 's')}"
              onclick={() => studio.toggleStep(lane.id, step)}
            ></button>
          {/each}
        </fieldset>
      </div>
    {/each}
  </div>
  <button class="btn seq-add" type="button" onclick={() => studio.addLane()}><Plus />Add a lane</button>
</div>
