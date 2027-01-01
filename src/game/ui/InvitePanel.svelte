<script lang="ts">
// The menu's Friends tab (lab: multiplayer; docs/plans/panels.md, "The menu: one screen with tabs"): who you play with,
// and inviting friends, by swapping codes (&net=webrtc) or by sharing the room's link (&net=relay). From the tabs room it
// starts an online room over the relay, and any other room leaves for the tabs one, both by loading the page again
// (#2577). It shows the state and calls the steps, which are in ../net/friends.svelte.ts, ../net/invite-swap.svelte.ts
// and ../net/room-link.svelte.ts.
// The menu takes every key while it is open, so typing a code never drives the car. Once the RC toys are in, the room's rules
// show here too, which its host sets (../net/room-rules.ts). So does the player's name (#3001), kept between visits,
// which the room's host shows with their results in a top ten: warned of as it's typed when it breaks a rule
// (../sim/player-name.ts), and saved when it's left or Enter is pressed.
import Copy from '@lucide/svelte/icons/copy';
import Globe from '@lucide/svelte/icons/globe';
import LogOut from '@lucide/svelte/icons/log-out';
import Share2 from '@lucide/svelte/icons/share-2';
import { tick, untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { Connector } from '#game/net/connector-names';
import { type Friends, NetPhase } from '#game/net/friends.svelte';
import type { InviteSwap } from '#game/net/invite-swap.svelte';
import type { RoomLinkShare } from '#game/net/room-link.svelte';
import { ToyHits } from '#game/net/room-rules';
import { checkName, NAME_CHECK_LINE, NAME_MAX, NameCheck } from '#game/sim/player-name';
import Switch from './Switch.svelte';

const { friends }: { friends: Friends } = $props();

let codeBox: HTMLTextAreaElement | undefined = $state();
let linkBox: HTMLInputElement | undefined = $state();
let roomHeading: HTMLElement | undefined = $state();
let inviting: HTMLElement | undefined = $state();
let rulesBox: HTMLElement | undefined = $state();

// the name as typed: saved once it passes the rules, or is emptied
let draft = $state(untrack(() => friends.name));
let nameSaid = $state('');
const nameCheck = $derived(checkName(draft));
let nameLeft = $state(false); // the field was left since the last key: a name too short is warned of only then
const nameWarning = $derived(nameCheck === NameCheck.TOO_SHORT && !nameLeft ? '' : NAME_CHECK_LINE[nameCheck]);

// The menu opened again, the field shown after it was hidden: it goes back to the saved name, with no warning. Not
// while it has the focus, as a phone's keyboard coming up can scroll it out of view and back
const backToSaved: Attachment<HTMLInputElement> = input => {
  const seen = new IntersectionObserver(([e]) => {
    if (!e?.isIntersecting || document.activeElement === input) return;
    draft = friends.name;
    nameSaid = '';
    nameLeft = false;
  });
  seen.observe(input);
  return () => seen.disconnect();
};
const shownAs = $derived(friends.shownAs);

// typed here, so the static analysis sees what the markup reads of them
const swap: InviteSwap | null = $derived(friends.swap);
const link: RoomLinkShare | null = $derived(friends.link);
const ready = $derived(friends.phase === NetPhase.READY);
const peers = $derived(friends.peers);
const toyHits = $derived(friends.toyHits);
const hosting = $derived(friends.hosting);
// any room but this browser's tabs, joined or not: a way back to the tabs room, out of a broken link's room too
const canLeave = $derived(friends.connector !== Connector.TABS);
const playing = $derived(peers ? `Playing with ${peers} ${peers === 1 ? 'friend' : 'friends'}` : 'Playing alone');
const phaseText = $derived(
  friends.phase === NetPhase.CONNECTING
    ? 'Connecting…'
    : friends.phase === NetPhase.STOPPED
      ? `Multiplayer stopped. ${friends.problem}`.trim()
      : playing,
);

// Once multiplayer stops, the invite steps and the rules go: focus on one of their buttons or boxes would fall to the page, so it
// moves to the Room heading, above the line that says it stopped (that line is a status, read out once already).
// Before the update, while the focus is still inside them
$effect.pre(() => {
  if (friends.phase !== NetPhase.STOPPED) return;
  untrack(() => {
    const at = document.activeElement;
    if (inviting?.contains(at) || rulesBox?.contains(at)) tick().then(() => roomHeading?.focus());
  });
});

// Whether the player's last press was a key, not a pointer or a tap. Safari, on a Mac and on iOS, focuses no button a
// click or a tap presses, so the focus sits on the page itself; moving it after a tap would raise a phone's keyboard
// over the menu at the paste box, and with a friend's step change nobody pressed anything. Only a keyboard needs it
let keyboardLast = false;

// A step of the code swap replaces the buttons of the one before ("Invite a friend", "Start over"), so the focus on the
// one pressed would fall to the page, and a keyboard's next Tab would start at the top of the menu: it moves to the new
// step's first control instead. Checked before the update, while the focus is still where it was; a pressed button
// that went busy keeps it (aria-disabled, not disabled); one dropped to the page counts too, while the tab is shown
$effect.pre(() => {
  if (!swap) return;
  void [swap.idle, swap.sending, swap.pasting];
  untrack(() => {
    if (!keyboardLast) return;
    const at = document.activeElement,
      shown = (inviting?.getClientRects().length ?? 0) > 0, // not hidden behind another tab
      wasHere = inviting?.contains(at) || (at === document.body && shown);
    if (!wasHere) return;
    tick().then(() => {
      if (friends.phase === NetPhase.STOPPED) return; // the effect above has put it on the Room heading
      inviting?.querySelector<HTMLElement>('button:not([aria-disabled="true"]), textarea, input')?.focus();
    });
  });
});

function copyCode() {
  codeBox?.select();
  swap?.copy();
}

function saveName() {
  if (nameCheck !== NameCheck.OK && nameCheck !== NameCheck.EMPTY) return; // the warning says why
  const kept = friends.setName(draft);
  draft = friends.name;
  nameSaid = kept ? 'Saved.' : 'Kept for this visit: this browser keeps no data.';
}

function copyLink() {
  linkBox?.select();
  link?.copy();
}
</script>

<svelte:window onkeydown={() => (keyboardLast = true)} onpointerdown={() => (keyboardLast = false)} />

<section aria-labelledby="friends-room">
  <h3 id="friends-room" tabindex="-1" bind:this={roomHeading}>Room</h3>
  <p id="friends-phase" role="status" class={{ error: friends.phase === NetPhase.STOPPED, playing: ready }}>
    {phaseText}
  </p>
  {#if canLeave}
    <div class="row">
      <button type="button" id="mp-leave" onclick={() => friends.switchRoom(Connector.TABS)}>
        <LogOut size="1em" aria-hidden="true" />Leave the online room
      </button>
    </div>
    <p class="notice">
      The game reloads where you stand, and your car, money and stars start over. You're back in this browser's own
      room, with its other tabs.
    </p>
  {/if}
</section>

{#if friends.profile}
  <div>
    <section aria-labelledby="friends-name">
      <h3 id="friends-name">Your name</h3>
      <input
        id="mp-name"
        aria-labelledby="friends-name"
        aria-describedby="mp-name-said mp-name-help"
        autocomplete="nickname"
        spellcheck="false"
        enterkeyhint="done"
        maxlength={NAME_MAX * 2}
        bind:value={draft}
        aria-invalid={!!nameWarning}
        oninput={() => {
          nameSaid = '';
          nameLeft = false;
        }}
        onblur={() => (nameLeft = true)}
        onchange={saveName}
        {@attach backToSaved}
      >
      <p id="mp-name-said" role="status" class={{ error: !!nameWarning }}>{nameWarning || nameSaid}</p>
      <p id="mp-name-help" class="notice">
        Shown with your results in the room's top tens.{shownAs ? ` In this room you're ${shownAs}.` : ''}
      </p>
    </section>
  </div>
{/if}

<div bind:this={inviting}>
  {#if ready && link}
    <section aria-labelledby="friends-invite">
      <h3 id="friends-invite">Invite</h3>
      <p>Send this link to friends to play together:</p>
      <input id="mp-link" aria-label="Link to the room" readonly value={link.url} bind:this={linkBox}>
      <p id="mp-status" role="status" class={{ error: link.isError }}>{link.status}</p>
      <div class="row">
        {#if link.canShare}
          <button type="button" onclick={link.share}><Share2 size="1em" aria-hidden="true" />Share</button>
        {/if}
        <button type="button" onclick={copyLink}><Copy size="1em" aria-hidden="true" />Copy link</button>
      </div>
      <p id="mp-notice" class="notice">{link.notice}</p>
    </section>
  {:else if ready && swap}
    <section aria-labelledby="friends-invite">
      <h3 id="friends-invite">Invite</h3>
      {#if swap.idle}
        <div class="row">
          <button type="button" aria-disabled={swap.busy} onclick={swap.invite}>Invite a friend</button>
          <button type="button" aria-disabled={swap.busy} onclick={swap.join}>I have an invite</button>
        </div>
      {/if}
      {#if swap.sending}
        <label for="mp-out">
          {swap.inviting ? '1. Send this invite code to your friend:' : '2. Send this reply code back to your friend:'}
        </label>
        <textarea id="mp-out" rows="3" readonly value={swap.code} bind:this={codeBox}></textarea>
        <div class="row">
          {#if swap.canShare}
            <button type="button" onclick={swap.share}><Share2 size="1em" aria-hidden="true" />Share</button>
          {/if}
          <button type="button" onclick={copyCode}><Copy size="1em" aria-hidden="true" />Copy</button>
        </div>
      {/if}
      {#if swap.pasting}
        <label for="mp-in">
          {swap.inviting ? '2. Paste the reply code they send back:' : '1. Paste the invite code from your friend:'}
        </label>
        <textarea id="mp-in" rows="3" spellcheck="false" bind:value={swap.pasted}></textarea>
      {/if}
      <!-- under the boxes and above the buttons, where it shows without scrolling: Connecting…, or what went wrong -->
      <p id="mp-status" role="status" class={{ error: swap.isError }}>{swap.status}</p>
      {#if !swap.idle}
        <div class="row">
          {#if swap.pasting}
            <button type="button" id="mp-go" aria-disabled={swap.busy} onclick={swap.submit}>
              {swap.inviting ? 'Connect' : 'Make the reply code'}
            </button>
          {/if}
          <button type="button" aria-disabled={swap.busy} onclick={swap.startOver}>Start over</button>
        </div>
      {/if}
      {#if swap.idle}
        <p id="mp-notice" class="notice">{swap.notice}</p>
      {/if}
    </section>
  {:else if ready}
    <section aria-labelledby="friends-invite">
      <h3 id="friends-invite">Invite</h3>
      <p class="notice">Open this page in another tab of this browser: each tab is another player in this room.</p>
      {#if friends.connector === Connector.TABS}
        <p>Or play online, with friends on other devices: you get a link to send them.</p>
        <div class="row">
          <button type="button" id="mp-online" onclick={() => friends.switchRoom(Connector.RELAY)}>
            <Globe size="1em" aria-hidden="true" />Play online
          </button>
        </div>
        <p class="notice">
          The game reloads where you stand{peers ? ', and leaves the other tabs' : ''}, and your car, money and stars
          start over. Before Start, it says what joining shares with the server.
        </p>
      {/if}
    </section>
  {/if}
</div>

<div bind:this={rulesBox}>
  {#if ready && toyHits !== null}
    <section aria-labelledby="friends-rules">
      <h3 id="friends-rules">Rules</h3>
      <label class="rule" for="room-toy-hits">
        <span class="name">Toy hits only paint</span>
        <Switch
          id="room-toy-hits"
          checked={toyHits === ToyHits.PAINT}
          change={on => friends.setToyHits(on ? ToyHits.PAINT : ToyHits.DAMAGE)}
          describedBy="room-toy-hits-help"
          disabled={!hosting}
        />
      </label>
      <p id="room-toy-hits-help" class="notice">
        When on, toy guns only paint planes, and none is shot down.{hosting ? '' : ' Only the host can change this.'}
      </p>
    </section>
  {/if}
</div>

<style>
section + div > section,
div + div > section {
  margin-top: 24px; /* twice the room between groups as within them, as on Play */
}
/* a switch's row, as the settings' and the lab's are */
.rule {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin: 0;
  cursor: pointer;
}
.rule:has(:global(:disabled)) {
  cursor: default;
  opacity: 0.45; /* as Settings dims a setting that can't change */
}
.name {
  font-weight: 600;
}
h3 {
  margin: 0 0 10px;
  color: var(--dim);
  font: 600 12px var(--display);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
p,
label {
  display: block;
  margin: 10px 0 6px;
  font-size: 13px;
  text-wrap: pretty;
}
h3 + p {
  margin-top: 0;
}
.playing {
  font: 600 18px var(--display);
}
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}
/* the outlined buttons of Settings' Reload */
button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 12px;
  border: 1px solid var(--gold);
  border-radius: 4px;
  background: transparent;
  color: var(--gold);
  cursor: pointer;
  font: 600 13px var(--display);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
button[aria-disabled="true"] {
  opacity: 0.5;
  cursor: default;
}
button:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}
textarea,
input {
  display: block;
  box-sizing: border-box;
  width: 100%;
  resize: none;
  font:
    12px / 16px ui-monospace,
    Menlo,
    Consolas,
    monospace;
  color: var(--ink);
  background: rgba(244, 241, 230, 0.05);
  border: 1px solid rgba(244, 241, 230, 0.4);
  border-radius: 8px;
  padding: 8px 10px;
  word-break: break-all;
  /* the page turns selecting off everywhere; a code has to be selectable to copy it by hand, on iOS too */
  -webkit-user-select: text;
  user-select: text;
  -webkit-touch-callout: default;
}
/* rows="3": whole lines. A text box shows its overflow in its padding, which showed half a fourth line: the room
   around the text is a transparent border instead, which clips, and the visible line is an outline just inside it */
textarea {
  height: auto;
  padding: 0 2px;
  border: 8px solid transparent;
  outline: 1px solid rgba(244, 241, 230, 0.4);
  outline-offset: -1px;
}
textarea:focus-visible,
input:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 1px;
}
/* a name is read, not copied as a code is: the body's font */
#mp-name {
  font: 14px / 20px var(--body);
}
/* focused only when multiplayer stops under a button, to keep the place; nothing to press, so no ring after a click
   or a tap, but the buttons' ring after a key, which shows where the focus went */
#friends-room:focus:not(:focus-visible) {
  outline: none;
}
#friends-room:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}
.error {
  color: #ffb4a8;
}
.notice {
  color: var(--dim);
  font-size: 12px;
  overflow-wrap: anywhere;
}
@media (pointer: coarse) {
  button {
    min-height: 44px; /* a finger-sized target */
  }
}
@media (prefers-reduced-motion: no-preference) {
  button {
    transition:
      scale 0.15s ease-out,
      background-color 0.15s ease-out;
  }
  button:active:not([aria-disabled="true"]) {
    scale: 0.97;
  }
}
@media (hover: hover) {
  button:hover:not([aria-disabled="true"]) {
    background: rgba(242, 194, 48, 0.12);
  }
}
</style>
