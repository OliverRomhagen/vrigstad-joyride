<script lang="ts">
// A mode's setup screen: its fields as sim/mode-setup.ts describes them, drawn for any mode. A choice is a row of
// buttons, one pressed; a pick a grid of buttons, any pressed; a level a row of its levels, with its sliders folded away
// under Advanced (moving one leaves the levels for Custom). Draws what ../mode-setup-screen.svelte.ts says and sends it
// what was pressed; the look follows the bag's.
import Check from '@lucide/svelte/icons/check';
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import X from '@lucide/svelte/icons/x';
import { type ModeSetupScreen, SETUP_CLOSE_KEY } from '#game/mode-setup-screen.svelte';
import {
  type ChoiceField,
  type LevelField,
  levelOf,
  type PickField,
  SetupFieldKind,
  type SetupLevel,
  type SetupSlider,
  sliderValue,
} from '#game/sim/mode-setup';

const { screen }: { screen: ModeSetupScreen } = $props();

function chosen(f: ChoiceField): string | undefined {
  const v = screen.values[f.id];
  return typeof v === 'string' ? v : undefined;
}

function picked(f: PickField): readonly string[] {
  const v = screen.values[f.id];
  return Array.isArray(v) ? v : [];
}

function sliders(f: LevelField): Readonly<Record<string, number>> {
  const v = screen.values[f.id];
  return typeof v === 'object' && !Array.isArray(v) ? (v as Readonly<Record<string, number>>) : {};
}

function togglePick(f: PickField, id: string) {
  const now = picked(f);
  // kept in the field's own order, so the first picked is the one in your hands
  const next = now.includes(id)
    ? now.filter(p => p !== id)
    : f.options.map(o => o.id).filter(o => o === id || now.includes(o));
  screen.set(f.id, next);
}

// what a pick says under it: the first picked option, which is the one in your hands, and how many more
function pickHint(f: PickField, now: readonly string[]): string {
  const first = f.options.find(o => o.id === now[0]);
  if (!first) return f.emptyHint ?? '';
  const more = now.length > 1 ? `, and ${now.length - 1} more` : '';
  return `${first.label}${f.firstHint ? ` ${f.firstHint}` : ''}${more}.`;
}

// a slider's value as it shows: its prefix, and as many decimals as its step has
function shown(s: SetupSlider, v: number): string {
  const decimals = String(s.step).split('.')[1]?.length ?? 0;
  return `${s.prefix ?? ''}${v.toFixed(decimals)}`;
}

// an option's hint's id, which its input points at, so arrowing onto it reads it
const hintId = (fieldId: string, optionId: string) => `setup-${fieldId}-${optionId}-hint`;

function slide(f: LevelField, id: string, value: number) {
  screen.set(f.id, { ...sliders(f), [id]: value });
}

function pickLevel(f: LevelField, l: SetupLevel) {
  screen.set(f.id, { ...l.values });
}

// the first field's chosen option takes focus as the screen opens, so the keyboard starts inside it (a selector list
// would give the first input in the page's order, checked or not)
function focusFirst(el: HTMLElement) {
  if (!screen.isOpen) return;
  (el.querySelector<HTMLElement>('input:checked') ?? el.querySelector<HTMLElement>('input'))?.focus({
    preventScroll: true,
  });
}
</script>

<div class="backdrop" role="dialog" aria-modal="true" aria-labelledby="mode-setup-t">
  {#if screen.setup}
    {@const setup = screen.setup}
    <div class="plate card" {@attach focusFirst}>
      <div class="head">
        <h2 id="mode-setup-t">{setup.title}</h2>
        <button
          type="button"
          class="close"
          aria-label="Cancel"
          title="Cancel ({SETUP_CLOSE_KEY.LABEL})"
          onclick={() => screen.close()}
        >
          <X size="22" aria-hidden="true" />
        </button>
      </div>
      {#each setup.fields as f (f.id)}
        <fieldset class="field">
          <legend>{f.label}</legend>
          {#if f.kind === SetupFieldKind.CHOICE}
            {@const now = chosen(f)}
            <div class="options">
              {#each f.options as o (o.id)}
                <label class="option" lang={o.lang}>
                  <input
                    type="radio"
                    name="setup-{f.id}"
                    checked={o.id === now}
                    aria-describedby={o.hint ? hintId(f.id, o.id) : undefined}
                    onchange={() => screen.set(f.id, o.id)}
                  >
                  {o.label}
                  {#if o.hint}
                    <span class="sr-only" id={hintId(f.id, o.id)}>{o.hint}</span>
                  {/if}
                </label>
              {/each}
            </div>
            <p class="hint" aria-hidden="true">{f.options.find(o => o.id === now)?.hint ?? ''}</p>
          {:else if f.kind === SetupFieldKind.PICK}
            {@const now = picked(f)}
            <div class="picks">
              {#each f.options as o (o.id)}
                {@const isPicked = now.includes(o.id)}
                <label class="option pick" lang={o.lang}>
                  <input type="checkbox" checked={isPicked} onchange={() => togglePick(f, o.id)}>
                  <span class="tick" aria-hidden="true">
                    {#if isPicked}
                      <Check size="1em" />
                    {/if}
                  </span>
                  {o.label}
                </label>
              {/each}
            </div>
            <p class="hint">{pickHint(f, now)}</p>
          {:else}
            {@const values = sliders(f)}
            {@const level = levelOf(f, values)}
            <div class="options">
              {#each f.levels as l (l.id)}
                <label class="option" lang={l.lang}>
                  <input
                    type="radio"
                    name="setup-{f.id}"
                    checked={l.id === level?.id}
                    aria-describedby={l.hint ? hintId(f.id, l.id) : undefined}
                    onchange={() => pickLevel(f, l)}
                  >
                  {l.label}
                  {#if l.hint}
                    <span class="sr-only" id={hintId(f.id, l.id)}>{l.hint}</span>
                  {/if}
                </label>
              {/each}
            </div>
            <p class="hint" aria-hidden={level ? 'true' : undefined}>
              {level ? (level.hint ?? '') : 'Custom: set under Advanced.'}
            </p>
            <details class="advanced">
              <summary><ChevronRight size="1em" aria-hidden="true" class="chev" />Advanced</summary>
              {#each f.sliders as s (s.id)}
                {@const v = sliderValue(s, values)}
                <label class="slider">
                  <span>{s.label}</span>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={v}
                    aria-valuetext={shown(s, v)}
                    oninput={e => slide(f, s.id, Number(e.currentTarget.value))}
                  >
                  <output aria-hidden="true">{shown(s, v)}</output>
                </label>
              {/each}
            </details>
          {/if}
        </fieldset>
      {/each}
      <p class="note" aria-live="polite">{screen.note}</p>
      <div class="foot">
        <button type="button" class="cancel" onclick={() => screen.close()}>Cancel</button>
        <button type="button" class="start" onclick={() => screen.start()}>{setup.start}</button>
      </div>
    </div>
  {/if}
</div>

<style>
.backdrop {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(12, 18, 16, 0.55);
  --setup-plate: rgba(16, 22, 20, 0.94);
}
.card {
  box-sizing: border-box;
  width: min(100%, 480px);
  max-height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 12px 16px 14px 20px;
  border-top: 6px solid var(--gold);
  background: var(
    --setup-plate
  ); /* as solid as the workshops' plates: a toast or the HUD under it would read through the HUD's own */
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
h2 {
  margin: 0;
  font: 700 34px / 1 var(--display);
  text-transform: uppercase;
  letter-spacing: -0.02em;
}
legend {
  margin: 0 0 6px;
  padding: 0;
  font: 700 15px / 1 var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dim);
}
.field {
  min-width: 0;
  margin: 12px 0 0;
  padding: 0;
  border: 0;
}
/* the radios and checkboxes out of sight: their labels are the buttons, and they keep the keyboard and the screen reader's grouping */
.option input {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  opacity: 0;
  pointer-events: none;
}
.close {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: none;
  color: var(--dim);
  cursor: pointer;
}
.options {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.picks {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.option {
  position: relative;
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  min-height: 36px;
  padding: 6px 12px;
  border: 0;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.28);
  box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.35);
  color: var(--ink);
  font: 600 15px var(--body);
  cursor: pointer;
}
.option:has(input:checked) {
  color: var(--gold);
  box-shadow:
    inset 0 0 0 2px var(--gold),
    inset 0 2px 3px rgba(0, 0, 0, 0.35);
}
.pick {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  text-align: left;
}
.tick {
  display: inline-flex;
  width: 1em;
}
.hint,
.note {
  min-height: 1.3em;
  margin: 6px 0 0;
  font: 500 14px var(--body);
  color: var(--dim);
}
.note {
  color: var(--ink);
}
.advanced {
  margin-top: 6px;
  font: 500 14px var(--body);
  color: var(--dim);
}
.advanced summary {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 32px;
  list-style: none;
  cursor: pointer;
}
.advanced summary::-webkit-details-marker {
  display: none;
}
.advanced[open] :global(.chev) {
  transform: rotate(90deg);
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.slider {
  display: grid;
  grid-template-columns: 9.5em 1fr 3.5em;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
  color: var(--ink);
}
.slider output {
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.slider input {
  width: 100%;
  accent-color: var(--gold);
}
/* held at the card's foot while the fields scroll under it, so Start is in reach on a short screen */
.foot {
  position: sticky;
  bottom: -14px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin: 10px -16px -14px -20px;
  padding: 8px 16px 14px 20px;
  background: rgb(16, 22, 20); /* opaque: the fields scroll under it */
  box-shadow: 0 -8px 12px -8px rgba(0, 0, 0, 0.4);
}
.cancel,
.start {
  min-height: 40px;
  padding: 8px 18px;
  border: 0;
  border-radius: 4px;
  font: 700 16px var(--display);
  text-transform: uppercase;
  cursor: pointer;
}
.cancel {
  background: none;
  color: var(--dim);
}
.start {
  background: var(--gold);
  color: #1a1a14;
}
.option:has(input:focus-visible),
.close:focus-visible,
.cancel:focus-visible,
.start:focus-visible,
.advanced summary:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 1px;
}
@media (hover: hover) {
  .option:hover {
    background: rgba(244, 241, 230, 0.1);
  }
  .close:hover,
  .cancel:hover {
    color: var(--ink);
  }
  .start:hover {
    filter: brightness(1.08);
  }
}
@media (pointer: coarse) {
  .close {
    width: 44px;
    height: 44px;
  }
  .option,
  .cancel,
  .start,
  .advanced summary {
    min-height: 44px;
  }
  .slider input {
    height: 44px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .card {
    animation: rise 160ms ease-out;
  }
  .advanced :global(.chev) {
    transition: transform 120ms ease-out;
  }
  .option:active,
  .start:active {
    transform: scale(0.97);
    transition: transform 80ms ease-out;
  }
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}
</style>
