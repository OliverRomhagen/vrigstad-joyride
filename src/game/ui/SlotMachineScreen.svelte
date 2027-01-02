<script lang="ts">
// Janne Vegas open on screen (slot-machine.svelte.ts): one cabinet, black with silver edges under its red topper, as it
// stands in the pizzeria. Its tube shows SÄTT IN, VÄLJ SPEL with the games as tiles, or the game picked (its own view,
// slot-games.ts), over the strip with KREDIT and INSATS in red digits; under it the game's buttons, then the machine's:
// the coins, INSATS and MENY. LÄMNA pays the credit back. Printed on the machine in Swedish, as the real ones were;
// aria-labels and the live line in English. Inspired by the 90s ferry and restaurant machines (RAY's Potti, Jack Vegas).
import LogOut from '@lucide/svelte/icons/log-out';
import { cubicOut } from 'svelte/easing';
import { Tween } from 'svelte/motion';
import { SLOTS_NAME } from '#game/render/pizzeria';
import { Coin, GamePart, MACHINE_KEYS, MachineView, type SlotMachine } from './slot-machine.svelte';

const { machine }: { machine: SlotMachine } = $props();

const HEADING_ID = 'slot-machine-heading';
const COINS = [
  { coin: Coin.ONE, label: `+${Coin.ONE}`, aria: `Put in ${Coin.ONE} riksdaler` },
  { coin: Coin.FIVE, label: `+${Coin.FIVE}`, aria: `Put in ${Coin.FIVE} riksdaler` },
  { coin: Coin.ALL, label: 'ALLT', aria: 'Put in all you can' },
] as const;
// five red digits: the top prize at the top stake, 777 at 100 kr, is 10 000
const led = (kr: number) => String(Math.min(kr, 99_999)).padStart(5, '0');
/** How long money takes to count up in the LEDs (ms), as the real machines' did; a stake taken drops at once. */
const COUNT_MS = 500;
const credit = Tween.of(() => machine.credit.kr, {
  duration: (from, to) => (to > from && !machine.calm ? COUNT_MS : 0),
  easing: cubicOut,
});
// a press on the deck shouldn't take the focus from the machine, or Space would press that button again
const keepFocus = (e: MouseEvent) => e.preventDefault();

// the keyboard on the machine as it opens and as its screen changes, not on a button under the key that opened it;
// on VÄLJ SPEL, on the tile picked
const focusMachine = (el: HTMLElement) => {
  if (machine.view !== MachineView.SELECT) el.focus();
};
const focusTile = (i: number) => (el: HTMLElement) => {
  if (machine.tile === i && machine.view === MachineView.SELECT) el.focus();
};
</script>

{#if machine.isOpen}
  <div
    class="backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby={HEADING_ID}
    tabindex="-1"
    {@attach focusMachine}
  >
    <div class="cabinet">
      <header class="topper">
        <h2 id={HEADING_ID} aria-label="Janne Vegas">
          <span class="first">{SLOTS_NAME.FIRST}</span>
          <span class="last">{SLOTS_NAME.LAST}</span>
        </h2>
        <button
          type="button"
          class="key leave"
          aria-label="Leave, and take your credit"
          aria-keyshortcuts="Escape"
          onclick={machine.leave}
        >
          <kbd aria-hidden="true">{MACHINE_KEYS.LEAVE.LABEL}</kbd><LogOut size="1em" aria-hidden="true" />LÄMNA
        </button>
      </header>

      <div class="crt">
        <div class="picture">
          {#if machine.view === MachineView.INSERT}
            <div class="insert">
              <p class="big">SÄTT IN PENGAR</p>
              <p>{Coin.ONE} KR ÅT GÅNGEN</p>
            </div>
          {:else if machine.view === MachineView.SELECT}
            <div class="select">
              <p class="big">VÄLJ SPEL</p>
              <div class="tiles">
                {#each machine.games as game, i (game.id)}
                  <button
                    type="button"
                    class={{ tile: true, picked: machine.tile === i }}
                    aria-keyshortcuts={String(i + 1)}
                    onclick={() => machine.pick(i)}
                    {@attach focusTile(i)}
                  >
                    <kbd aria-hidden="true">{i + 1}</kbd>
                    <span class="tile-name">{game.name}</span>
                    <span class="tile-blurb">{game.blurb}</span>
                  </button>
                {/each}
              </div>
            </div>
          {:else if machine.game && machine.session}
            {@const View = machine.game.view}
            <View play={machine.session} part={GamePart.SCREEN} />
          {/if}
        </div>
        <p class="strip">
          <span class="label">KREDIT</span><span class="led" data-ghost="88888">{led(Math.round(credit.current))}</span>
          <span class="label">INSATS</span><span class="led gold" data-ghost="888">{machine.stake}</span>
        </p>
      </div>

      <div class="deck">
        {#if machine.view === MachineView.GAME && machine.game && machine.session}
          {@const View = machine.game.view}
          <View play={machine.session} part={GamePart.DECK} />
        {/if}
        <div class="machine-row">
          {#each COINS as c (c.coin)}
            <button
              type="button"
              class="key coin"
              aria-label={c.aria}
              aria-keyshortcuts={c.coin === Coin.ONE ? 'C' : undefined}
              disabled={machine.coinKr(c.coin) <= 0}
              onmousedown={keepFocus}
              onclick={() => machine.insert(c.coin)}
            >
              {#if c.coin === Coin.ONE}
                <kbd aria-hidden="true">{MACHINE_KEYS.COIN.LABEL}</kbd>
              {/if}
              {c.label}
            </button>
          {/each}
          <button
            type="button"
            class="key"
            aria-label="Stake: {machine.stake} riksdaler. Change it"
            aria-keyshortcuts="I"
            disabled={machine.view === MachineView.INSERT || !machine.betweenRounds}
            onmousedown={keepFocus}
            onclick={machine.nextStake}
          >
            <kbd aria-hidden="true">{MACHINE_KEYS.STAKE.LABEL}</kbd>INSATS
          </button>
          <button
            type="button"
            class="key"
            aria-label="Back to the games"
            aria-keyshortcuts="M"
            disabled={machine.view !== MachineView.GAME || !machine.betweenRounds}
            onmousedown={keepFocus}
            onclick={machine.menu}
          >
            <kbd aria-hidden="true">{MACHINE_KEYS.MENU.LABEL}</kbd>MENY
          </button>
        </div>
      </div>
    </div>
    <p class="sr-only" aria-live="polite">{machine.line}</p>
  </div>
{/if}

<style>
.backdrop {
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: safe center;
  padding: 16px 12px calc(16px + env(safe-area-inset-bottom));
  background: rgba(8, 10, 16, 0.55);
  /* the last resort on a short window: the machine never squeezes its reels away, it scrolls instead */
  overflow-y: auto;
  outline: none;
}
/* the machine: black, silver-edged, as in the room (render/pizzeria.ts) */
.cabinet {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: min(520px, 100%);
  /* one height whatever it shows (coins, the menu, a game, Dubbla), and never past the window: the tube takes what's left */
  height: min(100%, 860px);
  min-height: min-content;
  padding: 12px;
  border-radius: 10px;
  background: linear-gradient(#1a1a1f, #0e0e12);
  border: 2px solid #9ea1ab;
  box-shadow:
    inset 0 0 0 1px #d8dae0,
    0 14px 40px rgba(0, 0, 0, 0.5);
  color: #e9e4d0;
  font:
    700 15px / 1.2 ui-monospace,
    "SFMono-Regular",
    Menlo,
    Consolas,
    monospace;
  text-transform: uppercase;
}
.topper {
  position: relative;
  display: flex;
  justify-content: center;
  padding: 8px 0 10px;
  border-radius: 6px;
  background: linear-gradient(#b8202a, #6e0c13);
  box-shadow: inset 0 0 0 3px #e0b43a;
}
.topper h2 {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 0;
  font: 900 18px / 1 var(--display, sans-serif);
  color: #fff;
  letter-spacing: 0.12em;
  text-shadow: 0 2px 0 #5a070c;
}
.topper .last {
  font-size: 34px;
  color: #ffd23a;
}
.leave {
  position: absolute;
  top: 6px;
  right: 6px;
  min-height: 36px;
  font-size: 12px;
}
/* the tube: dark blue, lines across it, darker towards its rounded corners */
.crt {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  /* room for the win table and three rows of symbols, or Dubbla's two cards */
  min-height: 280px;
  border-radius: 18px / 14px;
  background: #0a1240;
  border: 6px solid #0e0e12;
  box-shadow: inset 0 0 24px rgba(0, 0, 0, 0.7);
}
.crt::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse at center, transparent 55%, rgba(0, 0, 0, 0.5)),
    repeating-linear-gradient(transparent 0 2px, rgba(0, 0, 0, 0.22) 2px 3px);
}
.picture {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 10px 12px;
}
.big {
  margin: 0 0 8px;
  font-size: 22px;
  color: #ffd23a;
  text-align: center;
  letter-spacing: 0.1em;
}
.insert {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  text-align: center;
}
.insert p {
  margin: 0;
}
.tiles {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 10px;
}
.tile {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 140px;
  padding: 12px;
  border: 2px solid rgba(233, 228, 208, 0.35);
  border-radius: 6px;
  background: #05081c;
  color: #e9e4d0;
  font: inherit;
  cursor: pointer;
}
.tile.picked,
.tile:focus-visible {
  border-color: #ffd23a;
  outline: none;
  box-shadow: 0 0 0 2px rgba(255, 210, 58, 0.35);
}
.tile-name {
  font-size: 26px;
  color: #e8433a;
  letter-spacing: 0.08em;
}
.tile-blurb {
  font-size: 11px;
  color: #9aa3c8;
  text-transform: none;
}
.tile kbd {
  position: absolute;
  top: 6px;
  left: 6px;
}
.strip {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 0;
  padding: 6px 14px;
  background: #000;
}
.strip .led.gold {
  margin-left: 0;
  /* room for the ghost 888, which would otherwise print over INSATS */
  min-width: calc(3ch + 0.24em);
  text-align: right;
  color: #ffd23a;
  text-shadow:
    0 0 3px rgba(255, 210, 58, 0.7),
    0 0 10px rgba(255, 210, 58, 0.3);
}
.strip .label:nth-of-type(2) {
  margin-left: auto;
}
/* what the games' views share: LED digits, and the deck's lit buttons */
.cabinet :global(.label) {
  color: #9aa3c8;
  font-size: 12px;
}
.cabinet :global(.led) {
  position: relative;
  color: #ff3a2a;
  font-size: 20px;
  letter-spacing: 0.08em;
  /* lit segments glow, close in and a little wider */
  text-shadow:
    0 0 3px rgba(255, 58, 42, 0.8),
    0 0 10px rgba(255, 58, 42, 0.35);
  font-variant-numeric: tabular-nums;
}
/* the unlit segments, dim behind the digits, as on a real seven-segment display; right-aligned under them */
.cabinet :global(.led[data-ghost])::before {
  content: attr(data-ghost);
  position: absolute;
  right: 0;
  opacity: 0.13;
  text-shadow: none;
  white-space: nowrap;
}
.deck {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.machine-row {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
}
.cabinet :global(.key) {
  /* raised on an edge of its own colour, which a press sinks into */
  --edge: #050507;
  --glow: 0 0 0 transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 56px;
  padding: 0 8px;
  border: 1px solid #9ea1ab;
  border-radius: 6px;
  background: linear-gradient(#2a2a31, #18181d);
  color: #e9e4d0;
  font: inherit;
  cursor: pointer;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.16),
    0 4px 0 var(--edge),
    0 5px 6px rgba(0, 0, 0, 0.4),
    var(--glow);
}
.cabinet :global(.key:not(:disabled):active) {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.16),
    0 1px 0 var(--edge),
    var(--glow);
}
.cabinet :global(.key:disabled) {
  opacity: 0.4;
  cursor: default;
}
/* lit from inside, as the real buttons' bulbs were */
.cabinet :global(.key.lit) {
  --edge: #8a5d00;
  --glow: 0 0 14px rgba(255, 210, 58, 0.45);
  background:
    radial-gradient(ellipse at 50% 40%, rgba(255, 255, 255, 0.55), transparent 70%), linear-gradient(#ffdd55, #e0a81e);
  color: #2a1a00;
  border-color: #ffe9a0;
}
.cabinet :global(.key.spin) {
  --edge: #4a070b;
  background:
    radial-gradient(ellipse at 50% 40%, rgba(255, 255, 255, 0.22), transparent 70%), linear-gradient(#d0343c, #8a141b);
  border-color: #f08a8e;
  color: #fff;
}
.cabinet :global(.key:focus-visible) {
  outline: 3px solid #fff;
  outline-offset: 1px;
}
.cabinet :global(kbd) {
  display: inline-block;
  padding: 0 4px;
  border-radius: 3px;
  background: #e9e4d0;
  color: #161c1a;
  font: 700 11px / 1.4 var(--display, sans-serif);
  text-transform: none;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@media (pointer: coarse) {
  .cabinet :global(kbd) {
    display: none;
  }
}
@media (max-width: 480px) {
  .backdrop {
    padding: 8px 6px calc(8px + env(safe-area-inset-bottom));
  }
  .cabinet {
    padding: 8px;
  }
  .machine-row {
    grid-template-columns: repeat(3, 1fr);
  }
}
/* a short window (a laptop, a small phone): a smaller topper and keys leave the tube its room */
@media (max-height: 760px) {
  .cabinet {
    gap: 8px;
    padding: 8px;
  }
  .topper {
    padding: 4px 0 6px;
  }
  .topper h2 {
    font-size: 14px;
  }
  .topper .last {
    font-size: 22px;
  }
  .big {
    margin-bottom: 4px;
    font-size: 18px;
  }
  .crt {
    /* the win table, the reels, VINST and the strip all show; the backdrop scrolls a little where they don't fit */
    min-height: min-content;
  }
  .cabinet :global(.key) {
    min-height: 44px;
  }
}
/* a narrow phone: the name stands to the left, clear of LÄMNA on the right */
@media (max-width: 480px) {
  .topper {
    justify-content: flex-start;
    padding-left: 16px;
  }
}
/* a phone held sideways: the deck stands beside the tube, not under it */
@media (orientation: landscape) and (max-height: 500px) {
  .cabinet {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(220px, 300px);
    grid-template-rows: auto minmax(0, 1fr);
    width: min(900px, 100%);
  }
  .topper {
    grid-area: 1 / 1;
  }
  .crt {
    grid-area: 2 / 1;
    min-height: 200px;
  }
  .deck {
    grid-area: 1 / 2 / 3 / 3;
    justify-content: flex-end;
  }
  .machine-row {
    grid-template-columns: repeat(3, 1fr);
  }
}
@media (hover: hover) {
  .cabinet :global(.key:not(:disabled):hover) {
    filter: brightness(1.15);
  }
  .tile:hover {
    border-color: rgba(255, 210, 58, 0.7);
  }
}
@media (forced-colors: active) {
  .cabinet,
  .crt,
  .tile {
    border: 1px solid CanvasText;
  }
}
/* the machine rises into view; leaving is a quicker plain fade */
@media (prefers-reduced-motion: no-preference) {
  .cabinet {
    transition:
      opacity 200ms ease-out,
      transform 200ms ease-out;
    @starting-style {
      opacity: 0;
      transform: translateY(12px);
    }
  }
  .cabinet :global(.key) {
    transition:
      transform 70ms ease-out,
      box-shadow 70ms ease-out;
  }
  .cabinet :global(.key:not(:disabled):active) {
    transform: translateY(3px);
  }
}
</style>
