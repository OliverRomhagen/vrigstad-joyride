<script lang="ts">
// A setup's loadout (sim/mode-setup.ts SlotsField): slots, each one of its options or empty. One that shows its items is
// a stage: the item turning in 3D, the slots over its top as a row of buttons choosing which slot you fill, and that
// slot's options over its bottom, on a strip the item shows through. One that doesn't is a row of options per slot.
// What is in your hands (the first filled slot) is said under it.
import type { ModeSetupScreen } from '#game/mode-setup-screen.svelte';
import { NONE_PICKED, type SetupOption, type SetupSlot, type SlotsField } from '#game/sim/mode-setup';

const { screen, field }: { screen: ModeSetupScreen; field: SlotsField } = $props();

// what each slot holds now, by slot id
const bySlot = $derived.by(() => {
  const v = screen.values[field.id];
  return typeof v === 'object' && !Array.isArray(v) ? (v as Readonly<Record<string, string>>) : {};
});

function held(slot: SetupSlot): SetupOption | undefined {
  return slot.options.find(o => o.id === bySlot[slot.id]);
}

function fill(slot: SetupSlot, optionId: string) {
  screen.set(field.id, { ...bySlot, [slot.id]: optionId });
}

// the slot being filled: the first until another is chosen; this view is made afresh each time the screen opens, so
// it starts on the first again
let activeId = $state<string | null>(null);
const active = $derived(field.slots.find(s => s.id === activeId) ?? field.slots[0]);

// the option the pointer or the keyboard is on in the active slot's strip (NONE_PICKED for its empty choice), shown in
// the box before it is chosen; null when on none
let lookId = $state<string | null>(null);
// the item the box shows: the one looked at, else what the active slot holds; null for none
const boxItem = $derived.by(() => {
  if (!active) return null;
  if (lookId !== null) return lookId === NONE_PICKED ? null : lookId;
  return held(active)?.id ?? null;
});
const boxOption = $derived(active?.options.find(o => o.id === boxItem));
let hasModel = $state(true);

// the 3D box: started as the stage is drawn, shown the item as it changes, stopped as it goes
function itemBox(host: HTMLElement) {
  const box = screen.startItemPreview(host);
  if (!box) {
    hasModel = false;
    return;
  }
  // an effect, not a derived: it drives the box, outside Svelte, and keeps what the box answers (whether it had a model)
  $effect(() => {
    hasModel = box.show(boxItem);
  });
  return () => box.stop();
}

function chooseSlot(slot: SetupSlot) {
  activeId = slot.id;
  lookId = null;
}

// what you start with in your hands: the first filled slot's option
const inHands = $derived(field.slots.map(held).find(o => o !== undefined));

const hintId = (slot: SetupSlot, o: SetupOption) => `setup-${field.id}-${slot.id}-${o.id}-hint`;
</script>

{#snippet slotOptions(slot: SetupSlot, onStage: boolean)}
  {@const now = held(slot)}
  {#each slot.options as o (o.id)}
    <label
      class="option"
      lang={o.lang}
      onpointerenter={onStage ? () => (lookId = o.id) : undefined}
      onpointerleave={onStage ? () => (lookId = null) : undefined}
    >
      <input
        type="radio"
        name="setup-{field.id}-{slot.id}"
        checked={o.id === now?.id}
        aria-describedby={o.hint ? hintId(slot, o) : undefined}
        onchange={() => fill(slot, o.id)}
        onfocus={onStage ? () => (lookId = o.id) : undefined}
        onblur={onStage ? () => (lookId = null) : undefined}
      >
      {o.label}
      {#if o.hint}
        <span class="visually-hidden" id={hintId(slot, o)}>{o.hint}</span>
      {/if}
    </label>
  {/each}
  <label
    class="option"
    onpointerenter={onStage ? () => (lookId = NONE_PICKED) : undefined}
    onpointerleave={onStage ? () => (lookId = null) : undefined}
  >
    <input
      type="radio"
      name="setup-{field.id}-{slot.id}"
      checked={!now}
      onchange={() => fill(slot, NONE_PICKED)}
      onfocus={onStage ? () => (lookId = NONE_PICKED) : undefined}
      onblur={onStage ? () => (lookId = null) : undefined}
    >
    {slot.empty}
  </label>
{/snippet}

{#if field.showsItems && active}
  <div class="stage">
    <div class="item-3d" aria-hidden="true" {@attach itemBox}></div>
    <span class="caption" aria-hidden="true" lang={boxOption?.lang}>
      {#if boxItem === null}
        {active.empty}
      {:else if !hasModel}
        {boxOption?.label ?? boxItem}: no look yet
      {/if}
    </span>
    <fieldset class="slots">
      <legend class="visually-hidden">Slot to fill</legend>
      {#each field.slots as s (s.id)}
        {@const now = held(s)}
        <label class="option slot">
          <input type="radio" name="setup-{field.id}-slot" checked={s.id === active.id} onchange={() => chooseSlot(s)}>
          <span class="slot-name">{s.label}</span>
          <span class="slot-held" lang={now?.lang}>{now?.label ?? s.empty}</span>
        </label>
      {/each}
    </fieldset>
    <fieldset class="strip">
      <legend class="visually-hidden">{active.label}</legend>
      {@render slotOptions(active, true)}
    </fieldset>
  </div>
{:else}
  {#each field.slots as s (s.id)}
    <fieldset class="row">
      <legend>{s.label}</legend>
      <div class="options">{@render slotOptions(s, false)}</div>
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

/* the stage: the item fills it, the slots lie over its top and the strip over its bottom, and the middle is left to
   drag the item round */
.stage {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  height: 230px;
  padding: 6px;
  box-sizing: border-box;
  border-radius: 3px;
  background: radial-gradient(ellipse at 50% 55%, rgba(244, 241, 230, 0.1), rgba(0, 0, 0, 0.3));
  box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.35);
  cursor: grab;
}
@media (min-width: 561px) {
  .stage {
    height: 250px;
  }
}
@media (min-width: 760px) {
  .stage {
    height: 270px;
  }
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
.caption {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font: 700 13px var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dim);
  pointer-events: none;
}
/* the slots let a drag through between their buttons; the strip is solid enough to take its own */
.slots,
.strip {
  position: relative;
}
.slots {
  pointer-events: none;
}
.slots .option {
  pointer-events: auto;
}
.slots {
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
/* the active slot's options, on a strip the item shows through */
.strip {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border-radius: 3px;
  background: rgba(16, 22, 20, 0.45);
}
.strip .option {
  background: rgba(16, 22, 20, 0.6);
}
/* a phone held upright: the strip stays one row and scrolls sideways, so the item keeps the middle */
@media (max-width: 560px) {
  .strip {
    flex-wrap: nowrap;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }
  .slot {
    padding: 4px 6px;
  }
  .slot-held {
    font-size: 13px;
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
@media (hover: hover) {
  .option:hover {
    background: rgba(244, 241, 230, 0.1);
  }
  .slot:hover,
  .strip .option:hover {
    background: rgba(40, 48, 44, 0.85);
  }
}
@media (pointer: coarse) {
  .option {
    min-height: 44px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .option:active {
    transform: scale(0.97);
    transition: transform 80ms ease-out;
  }
}
</style>
