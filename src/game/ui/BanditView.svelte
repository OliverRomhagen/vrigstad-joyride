<script lang="ts">
// FRUKT on Janne Vegas (../ui/bandit-play.svelte.ts): in the screen, the win table over three reels in a dark window
// with the red win line, or Dubbla's two cards, the one you guess face down; on the deck, the three HÅLL buttons under the reels, SPELA, and
// TA VINST and DUBBLA. The machine around it (credit, stake, coins, leaving) is SlotMachineScreen.svelte's. What is
// printed on the machine is Swedish; what a screen reader hears is English.
import Club from '@lucide/svelte/icons/club';
import Diamond from '@lucide/svelte/icons/diamond';
import Heart from '@lucide/svelte/icons/heart';
import Play from '@lucide/svelte/icons/play';
import Spade from '@lucide/svelte/icons/spade';
import { cubicOut } from 'svelte/easing';
import { Tween } from 'svelte/motion';
import { BanditSymbol, DoubleGuess, REEL_STRIP, REELS } from '#game/sim/bandit';
import { BANDIT_KEYS, type BanditPlay, isRedSuit, rankPrinted, Suit, SYMBOL_SPOKEN } from './bandit-play.svelte';
import { GamePart } from './slot-machine.svelte';

const { play, part }: { play: BanditPlay; part: GamePart } = $props();

/** Each symbol's name as printed on the win table. */
const PRINTED: Record<BanditSymbol, string> = {
  [BanditSymbol.SEVEN]: '777',
  [BanditSymbol.BAR]: 'BAR',
  [BanditSymbol.BELL]: 'KLOCKA',
  [BanditSymbol.LINGON]: 'LINGON',
  [BanditSymbol.PLUM]: 'PLOMMON',
  [BanditSymbol.LEMON]: 'CITRON',
  [BanditSymbol.CHERRY]: 'KÖRSBÄR',
};
const SUIT_ICON = { [Suit.HEARTS]: Heart, [Suit.DIAMONDS]: Diamond, [Suit.CLUBS]: Club, [Suit.SPADES]: Spade };
const at = (i: number) => REEL_STRIP[(i + REEL_STRIP.length) % REEL_STRIP.length];
// the symbols a still reel shows: the one on the line and its neighbours above and below
const window3 = (reel: number) => [-1, 0, 1].map(d => at(play.bandit.stops[reel] + d));
// five red digits: the top prize at the top stake, 777 at 100 kr, is 10 000
const led = (kr: number) => String(Math.min(kr, 99_999)).padStart(5, '0');
/** How long a win takes to count up in VINST (ms), as SlotMachineScreen's credit does; a win taken drops at once. */
const COUNT_MS = 500;
const win = Tween.of(() => play.winKr, {
  duration: (from, to) => (to > from && !play.calm ? COUNT_MS : 0),
  easing: cubicOut,
});
const reels = Array.from({ length: REELS }, (_, i) => i);
// a press on the deck shouldn't take the focus from the machine, or Space would press that button again
const keepFocus = (e: MouseEvent) => e.preventDefault();

const won = $derived(!play.spinning && (play.result?.times ?? 0) > 0 && play.bandit.winKr > 0);
// Dubbla's two cards: yours face up on the left, and the one you guess face down on the right (next null) until it turns
const card = $derived(
  play.doubling
    ? { ref: play.doubling.ref, next: null }
    : play.lastDouble
      ? { ref: play.lastDouble.ref, next: play.lastDouble.card }
      : null,
);
</script>

<!-- a playing card: its rank and suit in two corners, the second upside down, and a big pip in the middle, or for a
  jack, queen or king its letter framed as a court card's picture -->
{#snippet playingCard(rank: number, turned: boolean)}
  {@const suit = play.suitOf(rank, turned)}
  {@const Icon = SUIT_ICON[suit]}
  {@const printed = rankPrinted(rank)}
  <div class={{ card: true, turned, red: isRedSuit(suit) }}>
    <span class="corner"><span>{printed}</span><Icon size="0.8em" fill="currentColor" /></span>
    {#if rank > 10}
      <span class="court"><span>{printed}</span><Icon size="0.45em" fill="currentColor" /></span>
    {:else}
      <Icon class="pip" size="1em" fill="currentColor" />
    {/if}
    <span class="corner end"><span>{printed}</span><Icon size="0.8em" fill="currentColor" /></span>
  </div>
{/snippet}

{#snippet symbol(s: BanditSymbol)}
  <svg class="symbol" viewBox="0 0 40 40" aria-hidden="true">
    {#if s === BanditSymbol.SEVEN}
      <text x="20" y="33" text-anchor="middle" class="seven">7</text>
    {:else if s === BanditSymbol.BAR}
      <rect x="3" y="12" width="34" height="16" rx="2" fill="#17171c" stroke="#e9e4d0" stroke-width="2" />
      <text x="20" y="24.5" text-anchor="middle" class="bar">BAR</text>
    {:else if s === BanditSymbol.BELL}
      <path d="M8 29 Q9 9 20 9 Q31 9 32 29 Z" fill="#e6b521" stroke="#9a6f0c" stroke-width="1.5" />
      <circle cx="20" cy="32" r="3" fill="#e6b521" />
    {:else if s === BanditSymbol.LINGON}
      <ellipse cx="25" cy="10" rx="7" ry="3.5" transform="rotate(-28 25 10)" fill="#3f8a3a" />
      <circle cx="14" cy="21" r="6" fill="#c4122a" />
      <circle cx="26" cy="22" r="6" fill="#c4122a" />
      <circle cx="19" cy="31" r="6" fill="#a80f24" />
    {:else if s === BanditSymbol.PLUM}
      <path d="M20 9 Q22 5 26 4" stroke="#5a3b1a" stroke-width="2" fill="none" />
      <ellipse cx="20" cy="23" rx="11" ry="13" fill="#6b2d7a" />
      <ellipse cx="16" cy="18" rx="3" ry="5" fill="#9a5cb0" />
    {:else if s === BanditSymbol.LEMON}
      <path
        d="M5 21 Q8 9 20 9 Q32 9 35 21 Q32 33 20 33 Q8 33 5 21 Z"
        fill="#f2d132"
        stroke="#b89a12"
        stroke-width="1.5"
      />
    {:else}
      <path d="M13 26 Q16 12 26 6 M27 26 Q25 14 26 6" stroke="#3f8a3a" stroke-width="2" fill="none" />
      <circle cx="12" cy="28" r="7" fill="#d2232a" />
      <circle cx="28" cy="28" r="7" fill="#b81c24" />
    {/if}
  </svg>
{/snippet}

{#snippet key(label: string)}
  <kbd aria-hidden="true">{label}</kbd>
{/snippet}

{#if part === GamePart.SCREEN}
  <div class="bandit">
    <ol class="table" aria-label="Win table">
      {#each play.pays as row (row.symbol)}
        {@const lit = won && play.result?.times === row.times}
        <li
          class={{ lit, blink: lit && play.blinking }}
          aria-label="Three {SYMBOL_SPOKEN[row.symbol]} pay {row.kr} riksdaler"
        >
          <span class="marker" aria-hidden="true"
            >{#if lit}
              <Play size="1em" fill="currentColor" />
            {/if}</span
          >
          <span class="name" aria-hidden="true">{PRINTED[row.symbol]}</span>
          <span class="dots" aria-hidden="true"></span>
          <span class="pays" aria-hidden="true">{row.kr}</span>
        </li>
      {/each}
    </ol>
    {#if card}
      <div class="double" aria-hidden="true">
        <p class="title">DUBBLA</p>
        <div class="cards">
          {@render playingCard(card.ref, false)}
          {#if card.next === null}
            <div class="card back"></div>
          {:else}
            {@render playingCard(card.next, true)}
          {/if}
        </div>
        <p class="ask">
          {#if play.doubling}
            HÖG ELLER LÅG? VINST {play.bandit.winKr * 2} KR
          {:else if play.lastDouble?.won}
            RÄTT! VINST {play.bandit.winKr} KR
          {:else}
            FEL. INGEN VINST
          {/if}
        </p>
      </div>
    {:else}
      <div class="reels" aria-hidden="true">
        {#each reels as reel (reel)}
          <div class={{ reel: true, turning: play.turning(reel), held: play.bandit.held[reel] || play.keeps(reel) }}>
            {#if play.turning(reel)}
              <div class="strip">
                {#each [...REEL_STRIP, ...REEL_STRIP.slice(0, 3)] as s, i (i)}
                  <div class="cell">{@render symbol(s)}</div>
                {/each}
              </div>
            {:else}
              {#each window3(reel) as s, i (i)}
                <div class={{ cell: true, line: i === 1, blink: i === 1 && won && play.blinking, lit: i === 1 && won }}>
                  {@render symbol(s)}
                </div>
              {/each}
            {/if}
          </div>
        {/each}
        <div class="winline"></div>
      </div>
    {/if}
    <p class="led-row">
      <span class="label">VINST</span><span class="led" data-ghost="88888">{led(Math.round(win.current))}</span>
    </p>
  </div>
{:else}
  <div class="bandit-deck">
    <div class="holds">
      {#each reels as reel (reel)}
        <button
          type="button"
          class={{ key: true, square: true, lit: play.bandit.held[reel] }}
          aria-label="Hold reel {reel + 1}"
          aria-pressed={play.bandit.held[reel]}
          aria-keyshortcuts={BANDIT_KEYS.HOLD.LABELS[reel]}
          disabled={!play.canHold(reel)}
          onmousedown={keepFocus}
          onclick={() => play.hold(reel)}
        >
          {@render key(BANDIT_KEYS.HOLD.LABELS[reel])}HÅLL
        </button>
      {/each}
    </div>
    {#if play.doubling}
      <div class="pair">
        <button
          type="button"
          class="key lit"
          aria-label="Higher"
          aria-keyshortcuts="ArrowUp H"
          onmousedown={keepFocus}
          onclick={() => play.guess(DoubleGuess.HIGH)}
        >
          {@render key(BANDIT_KEYS.HIGH.LABEL)}HÖG
        </button>
        <button
          type="button"
          class="key lit"
          aria-label="Lower"
          aria-keyshortcuts="ArrowDown L"
          onmousedown={keepFocus}
          onclick={() => play.guess(DoubleGuess.LOW)}
        >
          {@render key(BANDIT_KEYS.LOW.LABEL)}LÅG
        </button>
      </div>
    {:else}
      <button
        type="button"
        class="key spin"
        aria-label={play.spinning ? 'Stop the reels' : 'Spin'}
        aria-keyshortcuts="Space"
        disabled={!play.spinning && !play.canSpin}
        onmousedown={keepFocus}
        onclick={play.spin}
      >
        {@render key(BANDIT_KEYS.SPIN.LABEL)}{play.spinning ? 'STOPP' : 'SPELA'}
      </button>
    {/if}
    <div class="pair">
      <button
        type="button"
        class="key"
        aria-label="Take the win"
        aria-keyshortcuts="T"
        disabled={play.winKr <= 0 || !!play.doubling}
        onmousedown={keepFocus}
        onclick={play.take}
      >
        {@render key(BANDIT_KEYS.TAKE.LABEL)}TA VINST
      </button>
      <button
        type="button"
        class="key"
        aria-label="Double the win"
        aria-keyshortcuts="D"
        disabled={!play.canDouble}
        onmousedown={keepFocus}
        onclick={play.double}
      >
        {@render key(BANDIT_KEYS.DOUBLE.LABEL)}DUBBLA
      </button>
    </div>
  </div>
{/if}

<style>
.bandit {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.table {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
  line-height: 1.35;
}
.table li {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 4px;
  border-radius: 2px;
  color: #c9cfee;
}
.table .marker {
  display: inline-flex;
  width: 1em;
  color: #ffd23a;
}
.table .dots {
  flex: 1;
  border-bottom: 2px dotted rgba(255, 210, 58, 0.3);
  transform: translateY(-3px);
}
.table .pays {
  color: #ffd23a;
  min-width: 4ch;
  text-align: right;
}
.table li.lit {
  background: rgba(255, 210, 58, 0.18);
  color: #fff;
}
.reels {
  position: relative;
  flex: 1;
  min-height: 0;
  /* the reels take the height the screen leaves them, and size their symbols from it */
  container-type: size;
  display: grid;
  align-items: center;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding: 6px;
  background: #05081c;
  border-radius: 4px;
}
.reel {
  --cell: 56px;
  position: relative;
  height: calc(3 * var(--cell));
  overflow: hidden;
  background: linear-gradient(#8e8a7e, #f0ece0 30%, #f0ece0 70%, #8e8a7e);
  border-radius: 3px;
  /* sunk into the screen: the window's edge shades the drum */
  box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.45);
}
/* the drum curving away top and bottom, and a faint glare on the glass over it, above the symbols */
.reel::after {
  content: "";
  position: absolute;
  inset: 0;
  background:
    linear-gradient(rgba(0, 0, 0, 0.32), transparent 24%, transparent 76%, rgba(0, 0, 0, 0.32)),
    linear-gradient(170deg, rgba(255, 255, 255, 0.22), transparent 30%);
  pointer-events: none;
}
@supports (height: 1cqh) {
  .reel {
    --cell: min(calc((100cqh - 12px) / 3), 88px);
  }
}
.reel.held {
  box-shadow:
    inset 0 2px 5px rgba(0, 0, 0, 0.45),
    0 0 0 2px #ffd23a;
}
.cell {
  position: relative;
  display: grid;
  place-items: center;
  height: var(--cell);
}
.cell:not(.line) {
  opacity: 0.55;
}
.cell.lit {
  background: rgba(255, 210, 58, 0.35);
}
.symbol {
  width: 86%;
  height: 86%;
  /* printed on the drum: a hair of shadow lifts each off it */
  filter: drop-shadow(0 1px 0 rgba(0, 0, 0, 0.28));
}
.symbol .seven {
  font: 900 34px / 1 sans-serif;
  fill: #d2232a;
  stroke: #7a1015;
  stroke-width: 1.5;
}
.symbol .bar {
  font: 900 11px / 1 sans-serif;
  fill: #e9e4d0;
}
.reel.turning .strip {
  filter: blur(1.5px);
  opacity: 0.8;
}
.winline {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 2px;
  margin-top: -1px;
  background: rgba(232, 67, 58, 0.85);
  pointer-events: none;
}
.double {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  min-height: 0;
  gap: 8px;
  padding: 8px 0;
  background: #05081c;
  border-radius: 4px;
}
.double .title {
  margin: 0;
  color: #ffd23a;
  font-size: 18px;
  letter-spacing: 0.2em;
}
.cards {
  display: flex;
  align-items: center;
  gap: 14px;
}
.card {
  position: relative;
  display: grid;
  place-items: center;
  width: 92px;
  height: 128px;
  border-radius: 8px;
  background: #f4f1e6;
  color: #1d1d22;
  font-size: 48px;
  font-weight: 900;
  box-shadow: 0 2px 0 #9a968a;
}
.card.red {
  color: #c8232c;
}
/* the rank over its suit, top left, and the same turned round in the bottom right */
.corner {
  position: absolute;
  top: 6px;
  left: 7px;
  display: flex;
  flex-direction: column;
  align-items: center;
  font-size: 18px;
  line-height: 1;
}
.corner.end {
  top: auto;
  left: auto;
  bottom: 6px;
  right: 7px;
  transform: rotate(180deg);
}
/* a court card's picture: its letter over its suit in a thin frame */
.court {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 54px;
  height: 80px;
  border: 2px solid currentColor;
  border-radius: 4px;
  font-size: 40px;
  line-height: 1;
}
.card.back {
  /* the machine's red back, a lattice inside a white border, as a deck's */
  background:
    repeating-linear-gradient(45deg, transparent 0 5px, rgba(255, 255, 255, 0.16) 5px 7px),
    repeating-linear-gradient(-45deg, transparent 0 5px, rgba(255, 255, 255, 0.16) 5px 7px), #a3161f;
  border: 5px solid #f4f1e6;
  box-sizing: border-box;
}
.double .ask {
  margin: 0;
  color: #e9e4d0;
  font-size: 13px;
  text-align: center;
}
.led-row {
  display: flex;
  justify-content: flex-end;
  align-items: baseline;
  gap: 8px;
  margin: 0;
}
/* the deck: HÅLL in three under the reels, SPELA the widest, TA VINST and DUBBLA side by side */
.bandit-deck {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.holds,
.pair {
  display: grid;
  gap: 8px;
}
.holds {
  grid-template-columns: repeat(3, 1fr);
}
.pair {
  grid-template-columns: 1fr 1fr;
}
.square {
  min-height: 64px;
}
.spin {
  min-height: 64px;
  font-size: 20px;
}
@media (prefers-reduced-motion: no-preference) {
  /* the strip runs down past the window; each reel's stop swaps it for the result */
  .reel.turning .strip {
    animation: reel-turn 0.35s linear infinite;
  }
  @keyframes reel-turn {
    from {
      transform: translateY(calc(-1 * (var(--cell) * 16)));
    }
    to {
      transform: translateY(0);
    }
  }
  /* a win blinks at 2 Hz, four times, then holds still lit */
  .blink {
    animation: win-blink 0.5s steps(1, end) 4;
  }
  /* a won line glints: two small stars twinkle over its symbols, off each other's beat */
  .cell.lit::before,
  .cell.lit::after {
    content: "";
    position: absolute;
    width: 14px;
    height: 14px;
    background: #fff7d0;
    clip-path: polygon(50% 0, 58% 42%, 100% 50%, 58% 58%, 50% 100%, 42% 58%, 0 50%, 42% 42%);
    opacity: 0;
    animation: glint 1.2s ease-in-out infinite;
    pointer-events: none;
  }
  .cell.lit::before {
    top: 12%;
    right: 14%;
  }
  .cell.lit::after {
    bottom: 16%;
    left: 12%;
    width: 10px;
    height: 10px;
    animation-delay: 0.6s;
  }
  @keyframes glint {
    40%,
    60% {
      opacity: 1;
      transform: scale(1) rotate(20deg);
    }
    0%,
    100% {
      opacity: 0;
      transform: scale(0.3) rotate(0deg);
    }
  }
  @keyframes win-blink {
    50% {
      background: transparent;
      opacity: 0.6;
    }
  }
  .card {
    transition: transform 160ms ease-out;
    @starting-style {
      transform: translateY(6px);
    }
  }
  /* the guessed card turns over: in from edge on, quick, as a flick of the wrist */
  .card.turned {
    animation: turn-over 180ms ease-out;
  }
  @keyframes turn-over {
    from {
      transform: rotateY(90deg);
    }
  }
}
@media (prefers-reduced-motion: reduce) {
  .reel.turning .strip {
    opacity: 0.3;
    transition: opacity 200ms;
  }
}
</style>
