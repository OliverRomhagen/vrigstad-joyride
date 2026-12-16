<script lang="ts">
// The tuning panel (#277, #358): a slider for every number in the tunables registry, grouped by its key's prefix
// (`driving`, `vehicle.volvo`, `physics`). It writes through the registry, so the console's tune commands and the
// game see each change at once. Opened by `tune panel` in dev mode; a window in the panels store (PanelId.TUNE), so the
// game keeps running behind it with the mouse free.
import { CANT_COPY_S, COPIED, COPIED_S, copyText } from '#game/sim/copy-text';
import { fromSlider, SLIDER_STEPS, toSlider } from '#game/sim/slider-scale';
import type { Tunables } from '#game/sim/tunables';

const {
  tunables,
  close,
  takeKey,
}: {
  tunables: Tunables;
  close: () => void;
  /** The panel's key handling as the panels store calls it (Esc closes it); true when it used the key. */
  takeKey: (e: KeyboardEvent) => boolean;
} = $props();

// the registry isn't reactive: bumping this after each change makes the rows read it again
let version = $state(0);
const changed = () => version++;

const groups = $derived.by(() => {
  void version;
  const map = new Map<string, string[]>();
  for (const key of tunables.keys()) {
    const group = key.slice(0, key.lastIndexOf('.'));
    const keys = map.get(group);
    if (keys) keys.push(key);
    else map.set(group, [key]);
  }
  return [...map].map(([group, keys]) => ({
    group,
    rows: keys.map(key => {
      const entry = tunables.entry(key);
      if (!entry) throw new Error('no entry for ' + key);
      return { key, entry, value: tunables.get(key), changed: tunables.isChanged(key) };
    }),
  }));
});

const anyChanged = $derived.by(() => {
  void version;
  return tunables.keys().some(k => tunables.isChanged(k));
});

// a value the registry refuses (out of range, not a number) is left as it was, with a note on the row
let problem = $state<Record<string, string>>({});
function setValue(key: string, raw: number) {
  try {
    tunables.set(key, raw);
    delete problem[key];
  } catch (err) {
    problem[key] = err instanceof Error ? err.message : String(err);
  }
  changed();
}
function resetOne(key: string) {
  tunables.reset(key);
  delete problem[key];
  changed();
}
function resetAll() {
  tunables.reset();
  problem = {};
  changed();
}

// one `tune set` line per changed number, so the list pastes into the console or a commit message
const fmt = (v: number) => String(Number(v.toPrecision(12)));
// the button says whether the copy worked for a moment: a page over plain http (the dev server on a LAN address) has no
// clipboard, and a browser can refuse the write
const COPY_LABEL = 'Copy changed';
const CANT_COPY = 'Can’t copy here: paste the lines from the console instead';
let copyLabel = $state(COPY_LABEL);
let copyTimer: ReturnType<typeof setTimeout> | undefined;
function copy() {
  const lines = tunables
    .keys()
    .filter(k => tunables.isChanged(k))
    .map(k => `tune set ${k} ${fmt(tunables.get(k))}`);
  copyText(navigator.clipboard, lines.join('\n')).then(copied => {
    copyLabel = copied ? COPIED : CANT_COPY;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copyLabel = COPY_LABEL), (copied ? COPIED_S : CANT_COPY_S) * 1000);
  });
}

// keys pressed here are the panel's, not the car's: the game's own key handling doesn't see them, and the panel's own
// (Esc closes it) are the ones it takes through the panels. Releases go through, so a key held on the game and let go
// over the panel isn't left held
function keepKeysFromGame(e: KeyboardEvent) {
  e.stopPropagation();
  takeKey(e);
}
</script>

<div class="panel" role="dialog" tabindex="-1" aria-labelledby="tune-title" onkeydown={keepKeysFromGame}>
  <header>
    <h2 id="tune-title">Tune</h2>
    <button type="button" class="close" onclick={close}>Close</button>
  </header>

  <div class="bar">
    <button type="button" onclick={copy} disabled={!anyChanged}>{copyLabel}</button>
    <button type="button" onclick={resetAll} disabled={!anyChanged}>Reset all</button>
  </div>

  {#each groups as { group, rows } (group)}
    <section aria-labelledby="tune-{group}">
      <h3 id="tune-{group}">{group}</h3>
      {#each rows as row (row.key)}
        {@const name = row.key.slice(group.length + 1)}
        <div class="row" class:changed={row.changed}>
          <label for="tune-{row.key}">
            <span class="name">{name}</span>
            <span class="unit">{row.entry.unit}</span>
          </label>
          <div class="controls">
            <input
              id="tune-{row.key}"
              type="range"
              min="0"
              max={SLIDER_STEPS}
              step="any"
              value={toSlider(row.value, row.entry.min, row.entry.max)}
              aria-valuetext="{fmt(row.value)} {row.entry.unit}"
              aria-describedby="tune-{row.key}-help"
              oninput={e => setValue(row.key, fromSlider(e.currentTarget.valueAsNumber, row.entry.min, row.entry.max))}
            >
            <input
              class="num"
              type="number"
              aria-label="{name}, {row.entry.unit}"
              min={row.entry.min}
              max={row.entry.max}
              step="any"
              value={row.value}
              onchange={e => setValue(row.key, e.currentTarget.valueAsNumber)}
            >
            <button type="button" class="reset" onclick={() => resetOne(row.key)} disabled={!row.changed}>Reset</button>
          </div>
          <p id="tune-{row.key}-help" class="help">
            {row.entry.help}. Default {fmt(row.entry.defaultValue)}, from {fmt(row.entry.min)} to {fmt(row.entry.max)}.
          </p>
          {#if problem[row.key]}
            <p class="problem" role="alert">{problem[row.key]}</p>
          {/if}
        </div>
      {/each}
    </section>
  {/each}
</div>

<style>
.panel {
  position: fixed;
  top: 12px;
  right: 12px;
  z-index: 40;
  width: min(380px, calc(100vw - 24px));
  max-height: calc(100vh - 24px);
  overflow-y: auto;
  padding: 12px 14px;
  box-sizing: border-box;
  border: 2px solid var(--gold);
  border-radius: 4px;
  background: rgba(20, 22, 26, 0.94);
  color: var(--ink);
  font: 13px var(--body);
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
h2 {
  margin: 0;
  color: var(--gold);
  font: 600 16px var(--display);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
h3 {
  margin: 14px 0 4px;
  color: var(--gold);
  font: 600 12px var(--display);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.bar {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
button {
  padding: 4px 10px;
  border: 1px solid var(--gold);
  border-radius: 3px;
  background: transparent;
  color: var(--gold);
  cursor: pointer;
  font: 600 12px var(--display);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
button:focus-visible,
input:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}
.row {
  margin-top: 8px;
  padding-left: 8px;
  border-left: 3px solid transparent;
}
.row.changed {
  border-left-color: var(--gold);
}
label {
  display: flex;
  gap: 6px;
  align-items: baseline;
}
.name {
  font-weight: 600;
}
.unit {
  color: var(--dim, #aaa);
  font-size: 11px;
}
.controls {
  display: flex;
  gap: 6px;
  align-items: center;
}
.controls input[type="range"] {
  flex: 1;
  min-width: 0;
}
.num {
  width: 76px;
  background: rgba(244, 241, 230, 0.1);
  color: var(--ink);
  border: 1px solid var(--gold);
  border-radius: 3px;
  padding: 2px 4px;
  font: inherit;
}
.reset {
  padding: 2px 6px;
  font-size: 11px;
}
.help {
  margin: 2px 0 0;
  color: var(--dim, #aaa);
  font-size: 11px;
}
.problem {
  margin: 2px 0 0;
  color: #ff8a80;
  font-size: 11px;
}
</style>
