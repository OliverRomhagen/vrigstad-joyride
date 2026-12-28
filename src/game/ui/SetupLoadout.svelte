<script lang="ts">
// A setup's loadout (sim/mode-setup.ts SlotsField): slots, each one of its options or empty. One that shows its items is
// a stage, a small workbench: the item turning in 3D, the slots over its top as a row of buttons choosing which slot you
// fill, a carousel to flip through that slot's choices (flipping picks, so Start takes what is shown), and a plate of
// what the shown item is and does, its rows set against what the slot held as the screen opened, as the garage's are.
// One that doesn't show items is a row of options per slot. What is in your hands (the first filled slot) is said under it.
import ChevronLeft from '@lucide/svelte/icons/chevron-left';
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import { untrack } from 'svelte';
import { type ModeSetupScreen, SETUP_NO_START_ATTR } from '#game/mode-setup-screen.svelte';
import {
  compareStats,
  NONE_PICKED,
  type SetupOption,
  type SetupSlot,
  type SetupValue,
  type SlotsField,
} from '#game/sim/mode-setup';

const { screen, field }: { screen: ModeSetupScreen; field: SlotsField } = $props();

function slotValues(v: SetupValue | undefined): Readonly<Record<string, string>> {
  return typeof v === 'object' && !Array.isArray(v) ? (v as Readonly<Record<string, string>>) : {};
}

// what each slot holds now, by slot id
const bySlot = $derived(slotValues(screen.values[field.id]));
// what each slot held as the screen opened, which the plate's rows are set against: this view is made afresh each time
// the screen opens, so read once here
const openingBySlot = untrack(() => slotValues(screen.values[field.id]));

function held(slot: SetupSlot): SetupOption | undefined {
  return slot.options.find(o => o.id === bySlot[slot.id]);
}

function fill(slot: SetupSlot, optionId: string) {
  screen.set(field.id, { ...bySlot, [slot.id]: optionId });
}

// a slot's stops in the carousel: what it is empty, first, then its options
function stopsOf(slot: SetupSlot): SetupOption[] {
  return [{ id: NONE_PICKED, label: slot.empty, stats: slot.emptyStats, traits: slot.emptyTraits }, ...slot.options];
}

// the slot being filled: the first until another is chosen, so it starts on the first again each time
let activeId = $state<string | null>(null);
const active = $derived(field.slots.find(s => s.id === activeId) ?? field.slots[0]);
const stops = $derived(active ? stopsOf(active) : []);
// the stop shown: what the active slot holds, else its empty one, the first
const shownAt = $derived(
  Math.max(
    0,
    stops.findIndex(o => o.id === (active && held(active)?.id)),
  ),
);
const shown = $derived(stops[shownAt]);
const prev = $derived(stops[(shownAt - 1 + stops.length) % stops.length]);
const next = $derived(stops[(shownAt + 1) % stops.length]);
// the item the box shows; null for none
const boxItem = $derived(shown && shown.id !== NONE_PICKED ? shown.id : null);
const rows = $derived.by(() => {
  if (!active || !shown?.stats) return [];
  const opening = stopsOf(active).find(o => o.id === (openingBySlot[active.id] ?? NONE_PICKED));
  return compareStats(opening?.stats ?? null, shown.stats);
});
let hasModel = $state(true);
// whether the page gave a 3D box: without one the stage is the slots, the name with its arrows and the plate
let hasBox = $state(true);

// what Previous and Next last flipped to, said aloud: the buttons' own names already say the next one along, and the
// hidden radios announce themselves, so only a flip fills it
let flipped = $state<{ text: string; lang?: string } | null>(null);

function flip(by: 1 | -1) {
  if (!active || !stops.length) return;
  const at = (shownAt + by + stops.length) % stops.length;
  const to = stops[at];
  if (!to) return;
  fill(active, to.id);
  flipped = { text: `${to.label}, ${at + 1} of ${stops.length}`, lang: to.lang };
}

// the 3D box: started as the stage is drawn, shown the item as it changes, stopped as it goes
function itemBox(host: HTMLElement) {
  const box = screen.startItemPreview(host);
  if (!box) {
    hasBox = false;
    return;
  }
  // an effect, not a derived: it drives the box, outside Svelte, and keeps what the box answers (whether it had a model)
  $effect(() => {
    hasModel = box.show(boxItem);
  });
  return () => box.stop();
}

// what you start with in your hands: the first filled slot's option
const inHands = $derived(field.slots.map(held).find(o => o !== undefined));
// what an empty slot's stage says: what you would hold instead, or that your hands are bare
const emptyLine = $derived(
  inHands ? `Empty: ${inHands.label}${field.firstHint ? ` ${field.firstHint}` : ''}` : (field.emptyHint ?? 'Empty'),
);

const hintId = (slot: SetupSlot, o: SetupOption) => `setup-${field.id}-${slot.id}-${o.id}-hint`;
</script>

{#snippet slotOptions(slot: SetupSlot)}
  {@const now = held(slot)}
  {#each stopsOf(slot) as o (o.id)}
    <label class="option">
      <input
        type="radio"
        name="setup-{field.id}-{slot.id}"
        checked={o.id === NONE_PICKED ? !now : o.id === now?.id}
        aria-describedby={o.hint ? hintId(slot, o) : undefined}
        onchange={() => fill(slot, o.id)}
      >
      <span lang={o.lang}>{o.label}</span>
      {#if o.hint}
        <span class="visually-hidden" id={hintId(slot, o)}>{o.hint}</span>
      {/if}
    </label>
  {/each}
{/snippet}

{#if field.showsItems && active && shown && prev && next}
  <div class="bench">
    <div class={['stage', { 'no-box': !hasBox }]}>
      <div class="item-3d" aria-hidden="true" {@attach itemBox}></div>
      <!-- the hint under the loadout says the same in words: these are for the eye -->
      {#if boxItem === null}
        <span class="empty" aria-hidden="true" lang={inHands?.lang}>{emptyLine}</span>
      {:else if !hasModel}
        <span class="caption" aria-hidden="true" lang={shown.lang}>{shown.label}: no look yet</span>
      {/if}
      <fieldset class="slots">
        <legend class="visually-hidden">Slot to fill</legend>
        {#each field.slots as s (s.id)}
          {@const now = held(s)}
          <label class="option slot">
            <input
              type="radio"
              name="setup-{field.id}--slots"
              {...{ [SETUP_NO_START_ATTR]: '' }}
              checked={s.id === active.id}
              onchange={() => (activeId = s.id)}
            >
            <span class="slot-name">{s.label}</span>
            <span class="slot-held" lang={now?.lang}>{now?.label ?? s.empty}</span>
          </label>
        {/each}
      </fieldset>
      <!-- the slot's choices as radios, out of sight, after the slots as the name is: arrow keys flip as the buttons
           do, and a screen reader hears them -->
      <fieldset class="choices">
        <legend class="visually-hidden">{active.label}</legend>
        {@render slotOptions(active)}
      </fieldset>
      {#if stops.length > 1}
        <button type="button" class="flip prev" aria-label="Previous: {prev.label}" onclick={() => flip(-1)}>
          <ChevronLeft size="1em" />
        </button>
        <button type="button" class="flip next" aria-label="Next: {next.label}" onclick={() => flip(1)}>
          <ChevronRight size="1em" />
        </button>
      {/if}
      <span class="visually-hidden" aria-live="polite" lang={flipped?.lang}>{flipped?.text ?? ''}</span>
      <!-- the header: what is shown, its place in the carousel and what it is -->
      <div class="shown">
        {#key shown.id}
          <span class="name" lang={shown.lang}>{shown.label}</span>
        {/key}
        <span class="place">{shownAt + 1} of {stops.length}</span>
        {#if shown.traits?.length}
          <ul class="traits" aria-label="What it is">
            {#each shown.traits as t (t)}
              <li>{t}</li>
            {/each}
          </ul>
        {/if}
      </div>
      <!-- the footer: what it does, in the garage's rows side by side -->
      {#if rows.length}
        <div class="plate">
          <div class="stats">
            {#each rows as r (r.label)}
              {@const changed = r.from !== r.to}
              <div class="g-stat">
                <span>{r.label}</span>
                <div class="g-bar">
                  <i class={r.better ? 'up' : 'down'} style:width="{Math.max(r.fromShare, r.toShare) * 100}%"></i>
                  <i style:width="{Math.min(r.fromShare, r.toShare) * 100}%"></i>
                </div>
                <span class="g-val">
                  {r.from}
                  {#if changed}
                    <em class={r.better ? 'up' : 'down'}>
                      <span aria-hidden="true">→</span> {r.to}<span class="visually-hidden">
                        ({r.better ? 'better' : 'worse'})</span
                      >
                    </em>
                  {/if}
                </span>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </div>
{:else}
  {#each field.slots as s (s.id)}
    <fieldset class="row">
      <legend>{s.label}</legend>
      <div class="options">{@render slotOptions(s)}</div>
    </fieldset>
  {/each}
{/if}
<p class="hint">
  {#if inHands}
    <span lang={inHands.lang}>{inHands.label}</span>{field.firstHint ? ` ${field.firstHint}` : ''}.
  {:else}
    {field.emptyHint ?? ''}
  {/if}
</p>

<style>
fieldset {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
/* the radios out of sight: their labels are the buttons, and they keep the keyboard and the screen reader's grouping */
.option input {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  opacity: 0;
  pointer-events: none;
}
.option {
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  box-sizing: border-box;
  min-height: 36px;
  padding: 6px 12px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.28);
  box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.35);
  color: var(--ink);
  font: 600 15px var(--body);
  white-space: nowrap;
  cursor: pointer;
}
.option:has(input:checked) {
  color: var(--gold);
  box-shadow:
    inset 0 0 0 2px var(--gold),
    inset 0 2px 3px rgba(0, 0, 0, 0.35);
}
.option:has(input:focus-visible) {
  outline: 3px solid #fff;
  outline-offset: 1px;
}

/* the bench: a container, so the stage lays itself out by its own width, not the window's */
.bench {
  container: bench / inline-size;
}
/* the stage: the slots over the top, a header naming what is shown, the item filling all the rest with the carousel's
   buttons at its sides, and its numbers as a footer; the item is drawn behind the header too, and its middle is left to
   drag it round */
.stage {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto auto minmax(170px, 1fr) auto;
  grid-template-areas: "slots" "shown" "gun" "plate";
  gap: 4px;
  min-height: 400px;
  padding: 6px;
  box-sizing: border-box;
  border-radius: 3px;
  background: radial-gradient(ellipse at 50% 40%, rgba(244, 241, 230, 0.1), rgba(0, 0, 0, 0.3));
  box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.35);
}
.item-3d {
  position: relative; /* under what lies over it, which comes after it and is positioned too */
  grid-row: 2 / 4;
  grid-column: 1;
  margin: 0 -6px;
  min-height: 0;
  cursor: grab;
}
.item-3d :global(canvas) {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: pan-y; /* a sideways drag turns the gun, an upright one scrolls the card */
}
/* an empty slot: a faint outline where the item would turn */
.empty {
  grid-area: gun;
  position: relative;
  align-self: center;
  justify-self: center;
  box-sizing: border-box;
  max-width: calc(100% - 96px); /* clear of the carousel's buttons */
  padding: 16px 18px;
  border: 2px dashed rgba(244, 241, 230, 0.22);
  border-radius: 6px;
  font: 600 13px var(--body);
  color: var(--dim);
  text-align: center;
  pointer-events: none;
}
.caption {
  grid-area: gun;
  display: grid;
  place-items: center;
  font: 700 13px var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dim);
  pointer-events: none;
}
.slots {
  grid-area: slots;
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
}
.slot {
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  min-width: 0;
  padding: 4px 8px;
  background: rgba(16, 22, 20, 0.72);
}
.slot-name {
  font: 700 11px / 1.1 var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dim);
}
.slot-held {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  font: 600 14px / 1.2 var(--body);
}

/* the carousel's buttons, at the item's sides */
.flip {
  grid-area: gun;
  align-self: center;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgba(16, 22, 20, 0.55);
  color: var(--ink);
  font-size: 22px;
  cursor: pointer;
}
.prev {
  justify-self: start;
}
.next {
  justify-self: end;
}
.flip:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 1px;
}
/* the choices' radios: kept for the keyboard and the screen reader, out of sight, and the name shows where focus is */
.choices {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.shown {
  grid-area: shown;
  position: relative;
  justify-self: center;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 4px 8px;
  margin: 0;
  padding: 2px 10px;
  border-radius: 3px;
  pointer-events: none;
}
.stage:has(.choices input:focus-visible) .shown {
  outline: 3px solid #fff;
}
.name {
  font: 700 20px var(--display);
  color: var(--gold);
}
.place {
  font: 500 12px var(--body);
  font-variant-numeric: tabular-nums;
  color: var(--dim);
}
/* what the shown item is and does, on a plate it shows through */
.plate {
  grid-area: plate;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 3px;
  background: rgba(16, 22, 20, 0.6);
  pointer-events: none;
}
.traits {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.traits li {
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(244, 241, 230, 0.1);
  font: 700 11px / 1.4 var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dim);
}
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 8px 16px;
}
/* the garage's rows, side by side: the label and value on a line, the bar under them */
.stats :global(.g-stat) {
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 3px 8px;
}
.stats :global(.g-bar) {
  grid-column: 1 / -1;
  grid-row: 2;
  height: 6px;
}
.stats :global(.g-stat > span:first-child) {
  font-size: 13px;
}
.stats :global(.g-val) {
  font-size: 12px;
  white-space: nowrap;
}

/* no 3D box: the stage closes up round the name, the arrows at its sides */
.stage.no-box {
  grid-template-rows: auto auto auto;
  grid-template-areas: "slots" "shown" "plate";
  height: auto;
  min-height: 0;
}
.no-box .item-3d {
  display: none;
}
.no-box .flip {
  grid-area: shown;
}

/* a wider stage: the same, taller, as tall as the fight column beside it, so the item fills its side */
@container bench (min-width: 420px) {
  .stage:not(.no-box) {
    height: clamp(360px, calc(100vh - 300px), 560px);
    /* biome-ignore lint/suspicious/noDuplicateProperties: the line above is the fallback for a browser without dvh */
    height: clamp(360px, calc(100dvh - 300px), 560px); /* the phone's toolbars left out where it knows them */
    min-height: 0;
  }
}

/* a loadout with no items to show: a row of options per slot */
.row {
  margin-top: 6px;
}
.row legend {
  margin: 0 0 4px;
  padding: 0;
  font: 700 12px / 1 var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dim);
}
.options {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.hint {
  min-height: 1.3em;
  margin: 6px 0 0;
  font: 500 14px var(--body);
  color: var(--dim);
}
@media (max-width: 560px) {
  .slot {
    padding: 4px 6px;
  }
  .slot-held {
    font-size: 13px;
  }
}
@media (hover: hover) {
  .option:hover {
    background: rgba(244, 241, 230, 0.1);
  }
  .slot:hover,
  .flip:hover {
    background: rgba(40, 48, 44, 0.85);
  }
}
@media (pointer: coarse) {
  .option {
    min-height: 44px;
  }
  .flip {
    width: 44px;
    height: 44px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .option:active,
  .flip:active {
    transform: scale(0.97);
    transition: transform 80ms ease-out;
  }
  .name {
    animation: shown-in 160ms ease-out;
  }
  @keyframes shown-in {
    from {
      opacity: 0.4;
    }
  }
}
</style>
