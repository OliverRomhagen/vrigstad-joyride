<script lang="ts">
// A mode's setup screen: its fields as sim/mode-setup.ts describes them, drawn for any mode. A choice is a row of
// buttons, one pressed; a pick a grid of buttons, any pressed; a level a row of its levels, with its sliders folded away
// under Advanced (moving one leaves the levels for Custom). Draws what ../mode-setup-screen.svelte.ts says and sends it
// what was pressed; the look follows the bag's. A setup with a preview gets its map and roster beside the fields on a
// wide screen, and among them on a narrow one, after the fields it names (mapAfter, rosterAfter).
import Check from '@lucide/svelte/icons/check';
import ChevronRight from '@lucide/svelte/icons/chevron-right';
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
import ScreenCard from './ScreenCard.svelte';
import SetupMap from './SetupMap.svelte';
import SetupRoster from './SetupRoster.svelte';

const { screen }: { screen: ModeSetupScreen } = $props();

// the map and roster for the picks now; a setup without them is its fields alone
const preview = $derived(screen.setup?.preview?.(screen.values));
const map = $derived(preview?.map);
const roster = $derived(preview?.roster?.length ? preview.roster : undefined);
const hasPreview = $derived(Boolean(map || roster));

// the foe the pointer is on, in the map or the roster, lit in both
let hotFoe = $state<number | null>(null);
const highlight = (n: number | null) => {
  hotFoe = n;
};

// on a narrow screen each field is at an even place (2i) and the map and roster at the odd place after the field they
// follow (2i + 1), or before every field (-1) when they name none
function orderAfter(fieldId: string | undefined): number {
  const i = screen.setup?.fields.findIndex(f => f.id === fieldId) ?? -1;
  return i < 0 ? -1 : 2 * i + 1;
}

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

// the item the 3D box shows: the one last pressed or focused in a pick of items, the first picked before either
let shownItem = $state<string | null>(null);
let shownHasModel = $state(true);
// what the box shows: the one last pressed or focused, else the first picked of the pick that shows its items
const boxItem = $derived.by(() => {
  if (shownItem !== null) return shownItem;
  const f = screen.setup?.fields.find(x => x.kind === SetupFieldKind.PICK && x.showsItems);
  return f ? (picked(f as PickField)[0] ?? null) : null;
});

// the 3D box: started as it is drawn, shown the item as it changes, stopped as it goes
function itemBox(host: HTMLElement) {
  const box = screen.startItemPreview(host);
  if (!box) return;
  // an effect, not a derived: it drives the box, outside Svelte, and keeps what the box answers (whether it had a model)
  $effect(() => {
    shownHasModel = box.show(boxItem);
  });
  return () => box.stop();
}

function togglePick(f: PickField, id: string) {
  const now = picked(f);
  shownItem = id;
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
  // this component lives as long as the page, the card only while open: what the last open left starts afresh
  shownItem = null;
  hotFoe = null;
  (el.querySelector<HTMLElement>('input:checked') ?? el.querySelector<HTMLElement>('input'))?.focus({
    preventScroll: true,
  });
}
</script>

{#if screen.setup}
  {@const setup = screen.setup}
  <ScreenCard
    title={setup.title}
    titleId="mode-setup-t"
    closeLabel="Cancel"
    closeTitle="Cancel ({SETUP_CLOSE_KEY.LABEL})"
    onclose={() => screen.close()}
    width={480}
    wideWidth={hasPreview ? 940 : 480}
    {focusFirst}
  >
    <div class={['body', { split: hasPreview }]}>
      {#if hasPreview}
        <div class="side">
          {#if map}
            <div class="map-slot" style:order={orderAfter(setup.mapAfter)}>
              <SetupMap {map} {hotFoe} {highlight} />
            </div>
          {/if}
          {#if roster}
            <div class="roster-slot" style:order={orderAfter(setup.rosterAfter)}>
              <SetupRoster {roster} {hotFoe} {highlight} />
            </div>
          {/if}
        </div>
      {/if}
      <div class="fields">
        {#each setup.fields as f, i (f.id)}
          <fieldset class="field" style:order={hasPreview ? 2 * i : undefined}>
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
                      <span class="visually-hidden" id={hintId(f.id, o.id)}>{o.hint}</span>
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
                    <input
                      type="checkbox"
                      checked={isPicked}
                      onchange={() => togglePick(f, o.id)}
                      onfocus={() => (shownItem = o.id)}
                    >
                    <span class="tick" aria-hidden="true">
                      {#if isPicked}
                        <Check size="1em" />
                      {/if}
                    </span>
                    {o.label}
                  </label>
                {/each}
              </div>
              {#if f.showsItems}
                {@const label = f.options.find(o => o.id === boxItem)}
                <div class="item-box" aria-hidden="true">
                  <div class="item-3d" {@attach itemBox}></div>
                  <span class="item-name" lang={label?.lang}>
                    {label ? (shownHasModel ? label.label : `${label.label}: no look yet`) : ''}
                  </span>
                </div>
              {/if}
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
                      <span class="visually-hidden" id={hintId(f.id, l.id)}>{l.hint}</span>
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
      </div>
    </div>
    {#snippet foot()}
      <p class="note" aria-live="polite">{screen.note}</p>
      <button type="button" class="cancel" onclick={() => screen.close()}>Cancel</button>
      <button type="button" class="start" onclick={() => screen.start()}>{setup.start}</button>
    {/snippet}
  </ScreenCard>
{/if}

<style>
/* one column on a narrow screen: the two columns' boxes give way, so the map and roster take their places among the
   fields by order */
.body.split {
  display: flex;
  flex-direction: column;
}
.split .side,
.split .fields {
  display: contents;
}
.map-slot,
.roster-slot {
  margin-top: 12px;
}
/* wide enough for two columns: the map and roster on the left, the fields on the right */
@media (min-width: 760px) {
  .body.split {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 0 24px;
    align-items: start;
  }
  .split .side,
  .split .fields {
    display: block;
    min-width: 0;
  }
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
.options {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.picks {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
  gap: 4px;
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
.item-box {
  position: relative;
  height: 128px;
  margin-top: 6px;
  border-radius: 3px;
  background: radial-gradient(ellipse at 50% 60%, rgba(244, 241, 230, 0.1), rgba(0, 0, 0, 0.3));
  box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.35);
  cursor: grab;
}
.item-3d {
  position: absolute;
  inset: 0;
}
.item-3d :global(canvas) {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: pan-y; /* a sideways drag turns the gun, an upright one scrolls the card */
}
.item-name {
  position: absolute;
  left: 8px;
  bottom: 6px;
  font: 700 13px var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dim);
  pointer-events: none;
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
  flex: 1;
  align-self: center;
  margin: 0;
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
  touch-action: pan-y; /* a sideways drag moves it, as the settings' sliders do, and doesn't scroll the card */
  accent-color: var(--gold);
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
  .cancel:hover {
    color: var(--ink);
  }
  .start:hover {
    filter: brightness(1.08);
  }
}
@media (pointer: coarse) {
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
  .advanced :global(.chev) {
    transition: transform 120ms ease-out;
  }
  .option:active,
  .start:active {
    transform: scale(0.97);
    transition: transform 80ms ease-out;
  }
}
</style>
