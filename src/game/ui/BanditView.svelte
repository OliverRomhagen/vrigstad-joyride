<script lang="ts">
// FRUKT on Janne Vegas (../ui/bandit-play.svelte.ts): in the screen, the win table over three reels in a dark window
// with the red win line, or Dubbla's two cards, the one you guess face down; on the deck, the three HÅLL buttons under the reels, SPELA, and
// TA VINST and DUBBLA. The machine around it (credit, stake, coins, leaving) is SlotMachineScreen.svelte's. What is
// printed on the machine is Swedish; what a screen reader hears is English.
import Play from '@lucide/svelte/icons/play';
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
// A card is drawn on a 60 × 84 grid. The pips of a number card stand where a deck's do: three columns, and the ones
// below the middle upside down.
const PIP_L = 19;
const PIP_C = 30;
const PIP_R = 41;
const PIP_TOP = 17;
const PIP_BOTTOM = 67;
const PIP_MID = 42;
const ROW_4 = [17, 33.7, 50.3, 67];
const PIPS: Record<number, readonly (readonly [number, number])[]> = {
  2: [
    [PIP_C, PIP_TOP],
    [PIP_C, PIP_BOTTOM],
  ],
  3: [
    [PIP_C, PIP_TOP],
    [PIP_C, PIP_MID],
    [PIP_C, PIP_BOTTOM],
  ],
  4: [
    [PIP_L, PIP_TOP],
    [PIP_R, PIP_TOP],
    [PIP_L, PIP_BOTTOM],
    [PIP_R, PIP_BOTTOM],
  ],
  5: [
    [PIP_L, PIP_TOP],
    [PIP_R, PIP_TOP],
    [PIP_C, PIP_MID],
    [PIP_L, PIP_BOTTOM],
    [PIP_R, PIP_BOTTOM],
  ],
  6: [PIP_TOP, PIP_MID, PIP_BOTTOM].flatMap(y => [[PIP_L, y] as const, [PIP_R, y] as const]),
  7: [...[PIP_TOP, PIP_MID, PIP_BOTTOM].flatMap(y => [[PIP_L, y] as const, [PIP_R, y] as const]), [PIP_C, 29.5]],
  8: [
    ...[PIP_TOP, PIP_MID, PIP_BOTTOM].flatMap(y => [[PIP_L, y] as const, [PIP_R, y] as const]),
    [PIP_C, 29.5],
    [PIP_C, 54.5],
  ],
  9: [...ROW_4.flatMap(y => [[PIP_L, y] as const, [PIP_R, y] as const]), [PIP_C, PIP_MID]],
  10: [...ROW_4.flatMap(y => [[PIP_L, y] as const, [PIP_R, y] as const]), [PIP_C, 25.3], [PIP_C, 58.7]],
};
const PIP_SIZE = 11;
const ACE_SIZE = 26;
/** The court cards' robes: a black suit's court wears blue, as in a deck. */
const ROBE_BLACK = '#2a4d9b';
const GOLD = '#e0a92b';
const SKIN = '#f2cfa6';
const INK = '#1d1d22';
const HAIR = '#6b3b1f';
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

<!-- a suit's shape, drawn in a box one unit wide centred on 0,0, at (x, y) and size wide, upside down when flipped -->
{#snippet suitShape(suit: Suit, x: number, y: number, size: number, flipped = false)}
  <g transform="translate({x} {y}) rotate({flipped ? 180 : 0}) scale({size})" fill="currentColor">
    {#if suit === Suit.HEARTS}
      <path
        d="M0 .45C-.1 .33-.5 .1-.5-.15-.5-.35-.35-.45-.22-.45-.1-.45-.03-.38 0-.3 .03-.38 .1-.45 .22-.45 .35-.45 .5-.35 .5-.15 .5 .1 .1 .33 0 .45Z"
      />
    {:else if suit === Suit.DIAMONDS}
      <path d="M0-.5Q.18-.2 .38 0 .18 .2 0 .5-.18 .2-.38 0-.18-.2 0-.5Z" />
    {:else if suit === Suit.SPADES}
      <path
        d="M0-.5C.1-.35 .5-.15 .5 .1 .5 .28 .36 .36 .24 .36 .14 .36 .06 .31 .03 .25 .05 .36 .1 .44 .18 .5H-.18C-.1 .44-.05 .36-.03 .25-.06 .31-.14 .36-.24 .36-.36 .36-.5 .28-.5 .1-.5-.15-.1-.35 0-.5Z"
      />
    {:else}
      <circle cx="0" cy="-.24" r=".22" />
      <circle cx="-.25" cy=".1" r=".22" />
      <circle cx=".25" cy=".1" r=".22" />
      <path d="M-.08 0H.08C.06 .28 .1 .42 .18 .5H-.18C-.1 .42-.06 .28-.08 0Z" />
    {/if}
  </g>
{/snippet}

<!-- one half of a court card's picture, above its middle: the king with his crown, beard and sword, the queen with her
  tiara, long hair and a flower, the knave with his cap and halberd; the other half is the same turned round -->
{#snippet courtHalf(rank: number, suit: Suit, robe: string)}
  <!-- what they hold, behind them, on their right -->
  {#if rank === 13}
    <path d="M20 40V19" stroke="#8d8d95" stroke-width="1.4" />
    <path d="M17.5 35H22.5" stroke={GOLD} stroke-width="1.2" />
  {:else if rank === 12}
    <path d="M20 40V27" stroke="#3f7d3a" stroke-width=".8" />
    <circle cx="20" cy="26" r="1.8" fill={robe} />
    <circle cx="20" cy="26" r=".7" fill={GOLD} />
  {:else}
    <path d="M20 40V16" stroke="#7a5228" stroke-width="1" />
    <path d="M20 16L18 20H22Z" fill="#8d8d95" />
    <path d="M20 21C17 21 17 24 20 24" fill="none" stroke="#8d8d95" stroke-width=".9" />
  {/if}
  <!-- the robe, its gold yoke and the other colour under it -->
  <path d="M16 42L18 33Q30 27.5 42 33L44 42Z" fill={robe} />
  <path d="M27 42L28.5 33H31.5L33 42Z" fill={rank === 12 ? ROBE_BLACK : GOLD} opacity=".9" />
  <path d="M20 33.6Q30 28.4 40 33.6L39.2 35.6Q30 31 20.8 35.6Z" fill={GOLD} stroke={INK} stroke-width=".3" />
  {#if rank === 12}
    <!-- her hair, falling to the shoulders -->
    <path d="M24.6 21Q24 29 22 33L26 32Q26 27 26.5 23ZM35.4 21Q36 29 38 33L34 32Q34 27 33.5 23Z" fill={HAIR} />
  {/if}
  <!-- the face -->
  <ellipse cx="30" cy="24.5" rx="4.2" ry="5" fill={SKIN} stroke={INK} stroke-width=".4" />
  <circle cx="28.4" cy="23.6" r=".45" fill={INK} />
  <circle cx="31.6" cy="23.6" r=".45" fill={INK} />
  <path d="M28.9 27.3Q30 28 31.1 27.3" fill="none" stroke="#a3161f" stroke-width=".5" />
  {#if rank === 13}
    <!-- his beard and his crown -->
    <path d="M25.9 25.5Q26.5 32 30 32.6 33.5 32 34.1 25.5 33 28.6 30 28.8 27 28.6 25.9 25.5Z" fill={HAIR} />
    <path
      d="M25.6 20.5L25.2 14.5 27.6 17.2 30 13.2 32.4 17.2 34.8 14.5 34.4 20.5Z"
      fill={GOLD}
      stroke={INK}
      stroke-width=".35"
    />
    <circle cx="30" cy="18.8" r=".8" fill="#a3161f" />
  {:else if rank === 12}
    <!-- her tiara, over the hair's parting -->
    <path d="M25.2 21Q30 17 34.8 21Q30 19.6 25.2 21Z" fill={HAIR} />
    <path
      d="M26.2 19.8Q26.6 16.6 28.2 17.8 30 14.6 31.8 17.8 33.4 16.6 33.8 19.8Z"
      fill={GOLD}
      stroke={INK}
      stroke-width=".35"
    />
    <circle cx="30" cy="17.6" r=".7" fill={ROBE_BLACK} />
  {:else}
    <!-- his moustache, and his cap -->
    <path d="M28.2 26.4Q30 25.4 31.8 26.4" fill="none" stroke={HAIR} stroke-width=".7" />
    <path d="M25.4 21.4Q25.6 16.4 30.4 16.6 35.6 16.8 36.4 21.4Z" fill={robe} stroke={INK} stroke-width=".35" />
    <path d="M24.8 21.6H36.8" stroke={GOLD} stroke-width="1.1" />
  {/if}
  <!-- the suit, by the head, as on a deck's court cards -->
  {@render suitShape(suit, 39, 14.5, 5)}
{/snippet}

<!-- a playing card as a deck's: its rank and suit in two corners, the second upside down, and between them the pips
  where a deck puts them, one big pip for an ace, or the picture of a jack, queen or king in a frame clear of the
  corners -->
{#snippet playingCard(rank: number, turned: boolean)}
  {@const suit = play.suitOf(rank, turned)}
  {@const printed = rankPrinted(rank)}
  {@const robe = isRedSuit(suit) ? '#c8232c' : ROBE_BLACK}
  <div class={{ card: true, turned, red: isRedSuit(suit) }}>
    <svg viewBox="0 0 60 84" aria-hidden="true">
      {#each [false, true] as flipped (flipped)}
        <g transform={flipped ? 'rotate(180 30 42)' : undefined}>
          <text x="6.5" y="11" text-anchor="middle" class="rank">{printed}</text>
          {@render suitShape(suit, 6.5, 16.5, 6)}
        </g>
      {/each}
      {#if rank > 10}
        <rect x="13" y="8" width="34" height="68" rx="1.5" fill="#fbf8ee" stroke="currentColor" stroke-width=".8" />
        {#each [false, true] as flipped (flipped)}
          <g transform={flipped ? 'rotate(180 30 42)' : undefined}>{@render courtHalf(rank, suit, robe)}</g>
        {/each}
        <path d="M13 42H47" stroke="currentColor" stroke-width=".5" />
      {:else if rank === 1}
        {@render suitShape(suit, 30, 42, ACE_SIZE)}
      {:else}
        {#each PIPS[rank] as [x, y] (`${x},${y}`)}
          {@render suitShape(suit, x, y, PIP_SIZE, y > PIP_MID)}
        {/each}
      {/if}
    </svg>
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
  /* never less than three rows of readable symbols */
  min-height: 120px;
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
  /* the title, both cards and the line under them */
  min-height: 190px;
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
  width: 92px;
  height: 128px;
  border-radius: 8px;
  background: #f4f1e6;
  color: #1d1d22;
  box-shadow: 0 2px 0 #9a968a;
}
.card.red {
  color: #c8232c;
}
.card svg {
  width: 100%;
  height: 100%;
}
.card .rank {
  fill: currentColor;
  font-size: 9.5px;
  font-weight: 900;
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
/* a short window: the win table in two columns, and lower keys, leave the reels their height */
@media (max-height: 760px) {
  .table {
    columns: 2;
    column-gap: 12px;
    font-size: 12px;
  }
  .table li {
    break-inside: avoid;
  }
  .square,
  .spin {
    min-height: 44px;
  }
}
/* a phone held sideways: lower reels leave VINST clear of the KREDIT strip */
@media (max-height: 500px) {
  .reels {
    min-height: 90px;
  }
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
