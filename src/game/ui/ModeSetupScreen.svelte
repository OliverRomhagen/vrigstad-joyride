<script lang="ts">
// A mode's setup screen: its fields as sim/mode-setup.ts describes them, drawn for any mode. A choice is a joined row of
// buttons, one pressed; a pick a grid of buttons, any pressed; a level a row of its levels, with its sliders folded away
// under Advanced (moving one leaves the levels for Custom); a loadout of slots is SetupLoadout's. Draws what
// ../mode-setup-screen.svelte.ts says and sends it what was pressed; the look follows the bag's. A setup with a hero
// field (SetupEmphasis) draws it first and big, under its own label, and the rest small together under the setup's
// compactLabel: side by side on a wide screen, one under the other on a narrow one, where a line of the compact picks
// goes first and takes you to them. The map and roster go among the compact fields, after the fields they name
// (mapAfter, rosterAfter), and a card for the hero's pick under it. What is drawn first comes first in the page too, so
// Tab follows the screen. A setup with a stage (Lillebror's) docks the card to the side and leaves the rest to the
// game's own view of what is picked: its tabs (ChoiceLook.TABS, the toy) and the hero's card go over that view, which a
// drag turns, the hero's options are big cards with their sketches (ChoiceLook.CARDS), a field with an action (the
// builds, with Bygg om) stays open with its button, and the rest fold away under a line of what they hold.
import Check from '@lucide/svelte/icons/check';
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
import RotateCw from '@lucide/svelte/icons/rotate-cw';
import Wrench from '@lucide/svelte/icons/wrench';
import { untrack } from 'svelte';
import { MediaQuery } from 'svelte/reactivity';
import { type ModeSetupScreen, SETUP_CLOSE_KEY } from '#game/mode-setup-screen.svelte';
import {
  type ChoiceField,
  ChoiceLook,
  choiceOf,
  type LevelField,
  levelOf,
  type PickField,
  pickedLabel,
  type SetupField,
  SetupFieldKind,
  type SetupLevel,
  type SetupSlider,
  shownOptions,
  sliderValue,
  splitFields,
} from '#game/sim/mode-setup';
import CourseSketch from './CourseSketch.svelte';
import ScreenCard from './ScreenCard.svelte';
import SetupCard from './SetupCard.svelte';
import SetupLoadout from './SetupLoadout.svelte';
import SetupMap from './SetupMap.svelte';
import SetupRoster from './SetupRoster.svelte';

const { screen }: { screen: ModeSetupScreen } = $props();

const HERO_HEADING_ID = 'mode-setup-hero-h';
const COMPACT_HEADING_ID = 'mode-setup-compact-h';

// the hero field, drawn first, and the rest
const parts = $derived(screen.setup ? splitFields(screen.setup) : { hero: undefined, compact: [] });

// the map and roster for the picks now; a setup without them is its fields alone
const preview = $derived(screen.setup?.preview?.(screen.values));
const map = $derived(preview?.map);
const roster = $derived(preview?.roster?.length ? preview.roster : undefined);
// the card for the hero's pick, drawn under it, or over the stage on a wide screen
const card = $derived(preview?.card);
// the game's view of what is picked, behind a docked card; its tabs go over it, and the other compact fields fold
const staged = $derived(!!screen.setup?.stage);
const isTabs = (f: SetupField) => f.kind === SetupFieldKind.CHOICE && f.look === ChoiceLook.TABS;
const tabFields = $derived(staged ? parts.compact.filter(isTabs) : []);
// a field with an action button (Lillebror's builds) is drawn open, so the button is in sight; the rest fold
const hasAction = (f: SetupField) => f.kind === SetupFieldKind.CHOICE && !!f.action;
const openFields = $derived(staged ? parts.compact.filter(f => !isTabs(f) && hasAction(f)) : []);
const foldFields = $derived(staged ? parts.compact.filter(f => !isTabs(f) && !hasAction(f)) : []);
// what the tabs hold, said with the hero's heading: the cards under it are that toy's, and focus starts on them
const tabPicks = $derived(tabFields.map(f => pickedLabel(f, screen.values[f.id], screen.values)).join(', '));
// px of a drag one press of a turn button stands for: an eighth of a round at the build mode's turn per px
const TURN_STEP_PX = 87;
// where among the compact fields the map and roster go: after the field at this index, or before them all (-1)
const mapAt = $derived(parts.compact.findIndex(f => f.id === screen.setup?.mapAfter));
const rosterAt = $derived(parts.compact.findIndex(f => f.id === screen.setup?.rosterAfter));
// the choice the map follows gives the map's caption its chosen option's line, in place of its own under it
const mapLead = $derived.by(() => {
  const f = parts.compact[mapAt];
  return map && f?.kind === SetupFieldKind.CHOICE ? f.options.find(o => o.id === chosen(f))?.hint : undefined;
});
// the compact picks, which a narrow screen shows in a line over the hero
const summaryPicks = $derived(
  parts.compact.map(f => pickedLabel(f, screen.values[f.id], screen.values)).filter(Boolean),
);

// a narrow screen: one column, the summary first. It must agree with the `@media (min-width: 760px)` below, which
// splits this screen in two, and the one in ScreenCard.svelte, which widens the card
const NARROW_SCREEN = '(max-width: 759.98px)';
// a narrow screen folds the roster away under its count, so the hero comes sooner
const narrow = new MediaQuery(NARROW_SCREEN);

// the foe the pointer is on, in the map or the roster, lit in both
let hotFoe = $state<number | null>(null);
const highlight = (n: number | null) => {
  hotFoe = n;
};

// the summary's Change: to the compact fields' heading, and the keyboard with it
function goToCompact() {
  const compactHeading = document.getElementById(COMPACT_HEADING_ID);
  compactHeading?.scrollIntoView({ block: 'start' });
  compactHeading?.focus({ preventScroll: true });
}

// a choice's value for the picks now: its first option shown when what it held was hidden by another field's change
function chosen(f: ChoiceField): string | undefined {
  return choiceOf(f, screen.values);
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

// the stage's place on the screen, told to the game as it is laid out and on each resize, so the view centres in it
function stageBox(el: HTMLElement) {
  const place = () => {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) screen.placeStage({ x: r.left, y: r.top, w: r.width, h: r.height });
  };
  const watch = new ResizeObserver(place);
  watch.observe(el);
  untrack(place); // what it reads isn't what the attachment follows: it is made once, with the stage
  return () => watch.disconnect();
}

// a drag on the stage itself, not on its tabs or card, turns what it shows
let dragFrom: { x: number; y: number; id: number } | null = null;
function startTurn(e: PointerEvent) {
  if (e.target !== e.currentTarget || (e.pointerType === 'mouse' && e.button !== 0)) return;
  e.preventDefault(); // focus stays where it was, so Enter still starts
  dragFrom = { x: e.clientX, y: e.clientY, id: e.pointerId };
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
}
function turn(e: PointerEvent) {
  if (dragFrom?.id !== e.pointerId) return;
  screen.spinStage(e.clientX - dragFrom.x, e.clientY - dragFrom.y);
  dragFrom = { x: e.clientX, y: e.clientY, id: e.pointerId };
}
function endTurn(e: PointerEvent) {
  if (dragFrom?.id === e.pointerId) dragFrom = null;
}

function slide(f: LevelField, id: string, value: number) {
  screen.set(f.id, { ...sliders(f), [id]: value });
}

function pickLevel(f: LevelField, l: SetupLevel) {
  screen.set(f.id, { ...l.values });
}

// the hero's chosen option takes focus as the screen opens, else the first field's, so the keyboard starts inside it
// (a selector list would give the first input in the page's order, checked or not)
function focusFirst(el: HTMLElement) {
  if (!screen.isOpen) return;
  // this component lives as long as the page, the card only while open: what the last open left starts afresh (the
  // loadout's active slot with it, as SetupLoadout is made with the card)
  hotFoe = null;

  // back from what an action opened (the build mode): on its button again
  (
    (screen.focusOn ? el.querySelector<HTMLElement>(`[data-action-of="${screen.focusOn}"]`) : null) ??
    el.querySelector<HTMLElement>('.hero input:checked') ??
    el.querySelector<HTMLElement>('input:checked') ??
    el.querySelector<HTMLElement>('input') ??
    // a screen with nothing to pick (a round's end): its close, so a stray Space or Enter only closes it
    el.querySelector<HTMLElement>('.close')
  )?.focus({ preventScroll: true });
}
</script>

<!-- a field's choices, without its legend: the hero's heading and a compact field's legend are drawn round it -->
{#snippet fieldBody(f: SetupField, captioned: boolean)}
  {#if f.kind === SetupFieldKind.CHOICE && f.look === ChoiceLook.CARDS}
    {@const now = chosen(f)}
    <div class="cards">
      {#each shownOptions(f, screen.values) as o (o.id)}
        {@const isChosen = o.id === now}
        <label class={['option', 'mode', { unavailable: !!o.unavailable }]}>
          <input
            type="radio"
            name="setup-{f.id}"
            checked={isChosen}
            aria-describedby={hintId(f.id, o.id)}
            onchange={() => screen.set(f.id, o.id)}
          >
          {#if o.sketch}
            <span class="pic"><CourseSketch sketch={o.sketch} chosen={isChosen} /></span>
          {/if}
          <span class="words">
            <span class="name" lang={o.lang}>{o.label}</span>
            {#if o.hint}
              <span class="line-of">{o.hint}</span>
            {/if}
            {#if o.unavailable}
              <span class="why">{o.unavailable}</span>
            {:else if o.detail}
              <span class="detail">{o.detail}</span>
            {/if}
          </span>
          <span class="tick" aria-hidden="true">
            {#if isChosen}
              <Check size="1em" />
            {/if}
          </span>
        </label>
        <!-- outside the label: what the card says is its name already, the sketch's words its description -->
        <span class="visually-hidden" id={hintId(f.id, o.id)}>{o.sketch?.label ?? ''}</span>
      {/each}
    </div>
  {:else if f.kind === SetupFieldKind.CHOICE && f.look === ChoiceLook.TABS}
    {@const now = chosen(f)}
    <div class="tabs">
      {#each shownOptions(f, screen.values) as o (o.id)}
        <label class="option tab">
          <input type="radio" name="setup-{f.id}" checked={o.id === now} onchange={() => screen.set(f.id, o.id)}>
          <span lang={o.lang}>{o.label}</span>
        </label>
      {/each}
    </div>
  {:else if f.kind === SetupFieldKind.CHOICE}
    {@const now = chosen(f)}
    {@const options = shownOptions(f, screen.values)}
    <div class="line">
      <div class="options">
        {#each options as o (o.id)}
          <label class="option">
            <input
              type="radio"
              name="setup-{f.id}"
              checked={o.id === now}
              aria-describedby={o.hint ? hintId(f.id, o.id) : undefined}
              onchange={() => screen.set(f.id, o.id)}
            >
            <span lang={o.lang}>{o.label}</span>
            {#if o.hint}
              <span class="visually-hidden" id={hintId(f.id, o.id)}>{o.hint}</span>
            {/if}
          </label>
        {/each}
      </div>
      <!-- the map's caption says it when the map follows -->
      {#if !captioned}
        <p class="hint" aria-hidden="true">{options.find(o => o.id === now)?.hint ?? ''}</p>
      {/if}
    </div>
  {:else if f.kind === SetupFieldKind.PICK}
    {@const now = picked(f)}
    <div class="picks">
      {#each f.options as o (o.id)}
        {@const isPicked = now.includes(o.id)}
        <label class="option pick">
          <input type="checkbox" checked={isPicked} onchange={() => togglePick(f, o.id)}>
          <span class="tick" aria-hidden="true">
            {#if isPicked}
              <Check size="1em" />
            {/if}
          </span>
          <span lang={o.lang}>{o.label}</span>
        </label>
      {/each}
    </div>
    <p class="hint">{pickHint(f, now)}</p>
  {:else if f.kind === SetupFieldKind.SLOTS}
    <SetupLoadout {screen} field={f} />
  {:else}
    {@const values = sliders(f)}
    {@const level = levelOf(f, values)}
    <div class="line">
      <div class="options">
        {#each f.levels as l (l.id)}
          <label class="option">
            <input
              type="radio"
              name="setup-{f.id}"
              checked={l.id === level?.id}
              aria-describedby={l.hint ? hintId(f.id, l.id) : undefined}
              onchange={() => pickLevel(f, l)}
            >
            <span lang={l.lang}>{l.label}</span>
            {#if l.hint}
              <span class="visually-hidden" id={hintId(f.id, l.id)}>{l.hint}</span>
            {/if}
          </label>
        {/each}
      </div>
      <p class="hint" aria-hidden={level ? 'true' : undefined}>
        {level ? (level.hint ?? '') : 'Custom: set under Advanced.'}
      </p>
    </div>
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
{/snippet}

<!-- the map and the roster, where they go among the compact fields -->
{#snippet previewAt(i: number)}
  {#if map && mapAt === i}
    <div class="map-slot"><SetupMap {map} lead={mapLead} {hotFoe} {highlight} /></div>
  {/if}
  {#if roster && rosterAt === i}
    {#if narrow.current}
      <details class="roster-fold">
        <summary><ChevronRight size="1em" aria-hidden="true" class="chev" />Who you face ({roster.length})</summary>
        <SetupRoster {roster} {hotFoe} {highlight} />
      </details>
    {:else}
      <div class="roster-slot"><SetupRoster {roster} {hotFoe} {highlight} /></div>
    {/if}
  {/if}
{/snippet}

{#snippet compactFields()}
  {@render previewAt(-1)}
  {#each parts.compact as f, i (f.id)}
    <fieldset class="field">
      <legend>{f.label}</legend>
      {@render fieldBody(f, i === mapAt && mapLead !== undefined)}
    </fieldset>
    {@render previewAt(i)}
  {/each}
{/snippet}

<!-- over the game's view of what is picked: its tabs, the hero's card on a wide screen, and a word on turning it -->
{#snippet stage()}
  <!-- the drag is a way more to look at the toy, not to pick anything: the tabs pick it, by the keyboard too -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="stage-area"
    {@attach stageBox}
    onpointerdown={startTurn}
    onpointermove={turn}
    onpointerup={endTurn}
    onpointercancel={endTurn}
  >
    {#each tabFields as f (f.id)}
      <fieldset class="field tabs-field">
        <legend class="visually-hidden">{f.label}</legend>
        {@render fieldBody(f, false)}
      </fieldset>
    {/each}
    {#if card && !narrow.current}
      <div class="stage-card"><SetupCard {card} /></div>
    {/if}
    <div class="turn">
      <button
        type="button"
        class="turn-by"
        aria-label="Turn it left"
        onclick={() => screen.spinStage(-TURN_STEP_PX, 0)}
      >
        <RotateCcw size="1em" aria-hidden="true" />
      </button>
      <p class="turn-hint" aria-hidden="true">Drag to turn it</p>
      <button
        type="button"
        class="turn-by"
        aria-label="Turn it right"
        onclick={() => screen.spinStage(TURN_STEP_PX, 0)}
      >
        <RotateCw size="1em" aria-hidden="true" />
      </button>
    </div>
  </div>
{/snippet}

{#if screen.setup}
  {@const setup = screen.setup}
  {@const hero = parts.hero}
  <ScreenCard
    title={setup.title}
    titleId="mode-setup-t"
    closeLabel="Close"
    closeTitle="Close ({SETUP_CLOSE_KEY.LABEL})"
    onclose={() => screen.close()}
    width={480}
    wideWidth={staged ? 460 : hero ? 1040 : 480}
    {focusFirst}
    stage={staged ? stage : undefined}
  >
    {#if staged}
      <div class="body staged">
        {#if hero}
          <section class="hero">
            <h3 id={HERO_HEADING_ID}>
              {hero.label}
              {#if tabPicks}
                <span class="visually-hidden" lang="sv">: {tabPicks}</span>
              {/if}
            </h3>
            <fieldset class="field" aria-labelledby={HERO_HEADING_ID}>{@render fieldBody(hero, false)}</fieldset>
          </section>
        {/if}
        {#each openFields as f (f.id)}
          <!-- its heading and the button share a row, so the button shows wherever the options do, on a phone too -->
          <fieldset class="field open-field" aria-labelledby="setup-{f.id}-head">
            <div class="open-head">
              <span class="open-label" id="setup-{f.id}-head">{f.label}</span>
              {#if f.kind === SetupFieldKind.CHOICE && f.action}
                {@const action = f.action}
                <button
                  type="button"
                  class="action"
                  data-action-of={f.id}
                  title={action.hint}
                  aria-describedby="setup-{f.id}-act-hint"
                  onclick={() => screen.act(action)}
                >
                  <Wrench size="1em" aria-hidden="true" />
                  <span lang={action.lang}>{action.label}</span>
                </button>
                <span class="visually-hidden" id="setup-{f.id}-act-hint">{action.hint}</span>
              {/if}
            </div>
            {@render fieldBody(f, false)}
          </fieldset>
        {/each}
        {#each foldFields as f (f.id)}
          <details class="fold">
            <summary>
              <ChevronRight size="1em" aria-hidden="true" class="chev" />
              <span class="fold-label">{f.label}</span>
              <span class="fold-now">{pickedLabel(f, screen.values[f.id], screen.values)}</span>
              <span class="change" aria-hidden="true">Change</span>
            </summary>
            <fieldset class="field">
              <legend class="visually-hidden">{f.label}</legend>
              {@render fieldBody(f, false)}
            </fieldset>
          </details>
        {/each}
        <!-- on a phone the card comes after the folds, so the build is in reach without a scroll -->
        {#if card && narrow.current}
          <SetupCard {card} />
        {/if}
      </div>
    {:else if hero}
      <div class="body split">
        {#if summaryPicks.length}
          <button
            type="button"
            class="summary"
            aria-label="Change {setup.compactLabel ?? 'setup'}: {summaryPicks.join(', ')}"
            onclick={goToCompact}
          >
            <span class="summary-text">{summaryPicks.join(' · ')}</span>
            <span class="change">Change</span>
          </button>
        {/if}
        <!-- not a named region: the fieldset is named by the heading, and naming both would say it three times -->
        <section class="hero">
          <h3 id={HERO_HEADING_ID}>{hero.label}</h3>
          <!-- named by the heading, so its choices stay one group for a screen reader without saying it twice -->
          <fieldset class="field" aria-labelledby={HERO_HEADING_ID}>{@render fieldBody(hero, false)}</fieldset>
          {#if card}
            <SetupCard {card} />
          {/if}
        </section>
        <section class="compact" aria-labelledby={COMPACT_HEADING_ID}>
          <h3 id={COMPACT_HEADING_ID} tabindex="-1">{setup.compactLabel ?? 'Setup'}</h3>
          {@render compactFields()}
        </section>
      </div>
    {:else}
      <div class="body">{@render compactFields()}</div>
    {/if}
    {#snippet foot()}
      <p class="note" aria-live="polite">{screen.note}</p>
      <!-- what the mode says leaving does: closing, as Esc and the close button do, and its leaveLine when it has one -->
      <button type="button" class="practice" onclick={() => screen.leave()}>{setup.leave ?? 'Cancel'}</button>
      <button type="button" class="start" onclick={() => screen.start()}>{setup.start}</button>
    {/snippet}
  </ScreenCard>
{/if}

<style>
/* a hero and the compact group: one under the other on a narrow screen, the summary line first */
.split {
  display: flex;
  flex-direction: column;
  gap: 24px;
}
/* wide enough for two columns: the hero on the left, the compact group on the right, and no summary: it's in view
   (NARROW_SCREEN in the script is the other side of this width) */
@media (min-width: 760px) {
  .split {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) minmax(320px, 1fr);
    gap: 0 28px;
    align-items: start;
  }
  .split .summary {
    display: none;
  }
}
.hero,
.compact {
  min-width: 0;
}
h3 {
  margin: 0 0 6px;
  font: 700 20px / 1 var(--display);
  text-transform: uppercase;
  letter-spacing: 0.02em;
  color: var(--ink);
}
h3:focus {
  outline: none;
}
h3:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 2px;
}
.summary {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 44px;
  padding: 6px 10px;
  border: 0;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.28);
  color: var(--ink);
  font: 500 13px var(--body);
  text-align: left;
  cursor: pointer;
}
.summary-text {
  flex: 1;
  min-width: 0;
}
.change {
  flex: none;
  font: 700 13px var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--gold);
}
legend {
  margin: 0 0 4px;
  padding: 0;
  font: 700 13px / 1 var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dim);
}
.field {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
/* 10px between the compact fields; the heading sits close over the first by its own margin */
.compact > :not(h3) + *,
.body:not(.split) > * + * {
  margin-top: 10px;
}
/* the roster sits closer under the squad it lists */
.compact > .roster-slot {
  margin-top: 4px;
}
.roster-fold {
  font: 500 13px var(--body);
  color: var(--dim);
}
.roster-fold summary {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 32px;
  font: 700 13px var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  list-style: none;
  cursor: pointer;
}
.roster-fold summary::-webkit-details-marker {
  display: none;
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
/* a choice's options joined on one dark strip, a segmented control; they wrap when they don't fit */
.options {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  width: fit-content;
  max-width: 100%;
  box-sizing: border-box;
  padding: 2px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.28);
  box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.35);
}
.picks {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
  gap: 2px;
  padding: 2px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.28);
}
.option {
  position: relative;
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  min-height: 32px;
  padding: 4px 10px;
  border: 0;
  border-radius: 3px;
  color: var(--ink);
  font: 600 14px var(--body);
  cursor: pointer;
}
.option:has(input:checked) {
  color: var(--gold);
  background: rgba(240, 200, 60, 0.14);
  box-shadow: inset 0 0 0 2px var(--gold);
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
  margin: 4px 0 0;
  font: 500 13px var(--body);
  color: var(--dim);
}
.note {
  flex: 1;
  align-self: center;
  margin: 0;
  color: var(--ink);
}
/* a choice's options and the chosen one's line beside them, or under them when there's no room */
.line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
}
.line .hint {
  flex: 1 1 14em;
  margin: 0;
}
.advanced {
  margin-top: 2px;
  font: 500 14px var(--body);
  color: var(--dim);
}
.advanced summary {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 28px;
  list-style: none;
  cursor: pointer;
}
.advanced summary::-webkit-details-marker {
  display: none;
}
.advanced[open] :global(.chev),
.roster-fold[open] :global(.chev) {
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
.practice,
.start {
  min-height: 40px;
  padding: 8px 18px;
  border: 0;
  border-radius: 4px;
  font: 700 16px var(--display);
  text-transform: uppercase;
  cursor: pointer;
}
.practice {
  background: none;
  color: var(--dim);
}
.start {
  background: var(--gold);
  color: #1a1a14;
}
.option:has(input:focus-visible),
.practice:focus-visible,
.start:focus-visible,
.summary:focus-visible,
.advanced summary:focus-visible,
.roster-fold summary:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 1px;
}
@media (hover: hover) {
  .option:hover {
    background: rgba(244, 241, 230, 0.1);
  }
  .practice:hover {
    color: var(--ink);
  }
  .summary:hover {
    background: rgba(244, 241, 230, 0.1);
  }
  .start:hover {
    filter: brightness(1.08);
  }
}
@media (pointer: coarse) {
  .option,
  .practice,
  .start,
  .advanced summary,
  .roster-fold summary {
    min-height: 44px;
  }
  .slider input {
    height: 44px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .advanced :global(.chev),
  .roster-fold :global(.chev) {
    transition: transform 120ms ease-out;
  }
  .option:active,
  .start:active {
    transform: scale(0.97);
    transition: transform 80ms ease-out;
  }
}
/* ---------- a staged setup: the card docked beside the game's view ---------- */
.staged {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
/* the stage: the whole of what the card leaves, which a drag on turns the view; its tabs at the top, the card and the
   hint at the bottom */
.stage-area {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  touch-action: none;
  cursor: grab;
}
.stage-area:active {
  cursor: grabbing;
}
.tabs-field {
  align-self: flex-start;
}
.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border-radius: 6px;
  background: rgba(16, 22, 20, 0.86); /* the gold and the dim words at 4.5:1 or more over a bright sky */
}
.tab {
  min-height: 44px;
  padding: 6px 16px;
  font: 700 18px var(--display);
  text-transform: uppercase;
  letter-spacing: 0.02em;
}
.stage-card {
  align-self: flex-start;
  width: min(100%, 440px);
  margin-top: auto;
}
.stage-card :global(.card) {
  margin-top: 0;
  background: rgba(16, 22, 20, 0.86);
}
.turn {
  display: flex;
  align-items: center;
  gap: 6px;
  align-self: center;
}
.turn-by {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: rgba(16, 22, 20, 0.86);
  color: var(--ink);
  font-size: 18px;
  cursor: pointer;
}
.turn-by:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 1px;
  box-shadow: 0 0 0 6px #000;
}
.turn-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(16, 22, 20, 0.86);
  font: 500 13px var(--body);
  color: var(--ink);
  pointer-events: none;
}
/* over the game's view the white focus ring gets a dark one outside it, so it shows against a bright sky too */
.tab:has(input:focus-visible) {
  box-shadow:
    inset 0 0 0 2px var(--gold),
    0 0 0 6px #000;
}
/* a phone: the stage is the strip over the card; the tabs fill its width, the hint sits under them */
@media (max-width: 759.98px) {
  .stage-area {
    padding: 10px 12px;
  }
  .tabs-field {
    align-self: stretch;
  }
  .tab {
    flex: 1;
    justify-content: center;
    padding: 6px 4px;
    font-size: 15px;
    text-transform: none; /* RC-helikopter fits its third of a phone in its own case, not in capitals */
    letter-spacing: 0;
    white-space: nowrap;
  }
  .tabs {
    flex-wrap: nowrap;
  }
}
/* the hero's options as cards: a sketch, the name, a line and the numbers, one under the other */
.cards {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mode {
  display: grid;
  grid-template-columns: 132px minmax(0, 1fr) 1em;
  align-items: center;
  gap: 12px;
  padding: 8px 12px 8px 8px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.28);
  font-weight: 500;
}
.mode .pic {
  aspect-ratio: 16 / 10;
}
.words {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.name {
  font: 700 18px / 1.1 var(--display);
  text-transform: uppercase;
  letter-spacing: 0.02em;
}
.line-of {
  font: 500 13px / 1.3 var(--body);
  color: var(--ink);
}
.detail,
.why {
  font: 600 13px / 1.3 var(--body);
  font-variant-numeric: tabular-nums;
  color: var(--dim);
}
.mode.unavailable .name,
.mode.unavailable .line-of,
.mode.unavailable .pic {
  opacity: 0.55;
}
.mode.unavailable .why {
  color: var(--ink);
}
@media (max-width: 400px) {
  .mode {
    grid-template-columns: 104px minmax(0, 1fr) 1em;
    gap: 10px;
  }
}
/* a field drawn open for its action: its heading with the button at the row's end, then its options */
.open-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
}
.open-label {
  font: 700 13px / 1 var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dim);
}
.open-field .action {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 6px 14px;
  border: 2px solid var(--gold);
  border-radius: 4px;
  background: none;
  color: var(--gold);
  font: 700 15px var(--display);
  text-transform: uppercase;
  letter-spacing: 0.02em;
  cursor: pointer;
}
.open-field .action:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 1px;
}
@media (hover: hover) {
  .open-field .action:hover {
    background: rgba(240, 200, 60, 0.14);
  }
}
@media (pointer: coarse) {
  .open-field .action {
    min-height: 44px;
  }
}
/* the folded fields: what they hold in a line, Change to open them */
.fold summary {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 4px 10px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.28);
  font: 500 14px var(--body);
  list-style: none;
  cursor: pointer;
}
.fold summary::-webkit-details-marker {
  display: none;
}
.fold-label {
  font: 700 13px var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dim);
}
.fold-now {
  flex: 1;
  min-width: 0;
  color: var(--ink);
}
.fold[open] .change {
  visibility: hidden;
}
.fold > .field {
  margin-top: 8px;
}
.fold[open] :global(.chev) {
  transform: rotate(90deg);
}
.fold summary:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 1px;
}
@media (hover: hover) {
  .mode:hover {
    background: rgba(244, 241, 230, 0.08);
  }
  .fold summary:hover {
    background: rgba(244, 241, 230, 0.1);
  }
}
@media (prefers-reduced-motion: no-preference) {
  .fold :global(.chev) {
    transition: transform 120ms ease-out;
  }
}
</style>
