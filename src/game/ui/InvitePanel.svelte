<script lang="ts">
// The multiplayer prototype's panel for inviting friends (lab: multiplayer), in the corner of the game: by swapping
// codes (&net=webrtc), or by sharing the room's link (&net=relay). It shows the state and calls the steps, which are
// in ../net/invite-swap.svelte.ts and ../net/room-link.svelte.ts.
import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';
import { type InviteSwap, SwapStep } from '#game/net/invite-swap.svelte';
import type { RoomLinkShare } from '#game/net/room-link.svelte';

// one or the other, by how the connector's players join
const { swap, link }: { swap?: InviteSwap; link?: RoomLinkShare } = $props();

let open = $state(false);
let codeBox: HTMLTextAreaElement | undefined = $state();
let linkBox: HTMLInputElement | undefined = $state();

const peers = $derived(swap?.peers ?? link?.peers ?? 0);
const title = $derived(peers ? `Playing with ${peers} ${peers === 1 ? 'friend' : 'friends'}` : 'Playing alone');
const inviting = $derived(swap?.step === SwapStep.INVITING);

// typing a code must not drive the car: the game listens for keys on the window. Only a key typed into a code box: one
// pressed with a button focused (after Invite, Copy, Close) still drives and opens the pause menu. A key let go here
// still reaches the game, or one held since before the panel had focus would stay held
const keepKeys: Attachment<HTMLElement> = panel => {
  const offs = (['keydown', 'keypress'] as const).map(type =>
    on(panel, type, e => {
      if (e.target instanceof HTMLTextAreaElement) e.stopPropagation();
    }),
  );
  return () => {
    for (const off of offs) off();
  };
};

function copyCode() {
  codeBox?.select();
  swap?.copy();
}

function copyLink() {
  linkBox?.select();
  link?.copy();
}
</script>

<div id="mp" {@attach keepKeys}>
  <div class="head">
    <span>{title}</span>
    <button type="button" aria-expanded={open} onclick={() => (open = !open)}>{open ? 'Close' : 'Invite'}</button>
  </div>
  {#if link && (open || link.isError)}
    <div>
      {#if open}
        <p>Send this link to friends to play together:</p>
        <input id="mp-link" aria-label="Link to the room" readonly value={link.url} bind:this={linkBox}>
        <div class="row">
          {#if link.canShare}
            <button type="button" onclick={link.share}>Share</button>
          {/if}
          <button type="button" onclick={copyLink}>Copy link</button>
        </div>
        <p id="mp-notice" class="notice">{link.notice}</p>
      {/if}
      <p id="mp-status" role="status" class={{ error: link.isError }}>{link.status}</p>
    </div>
  {:else if swap && open}
    <div>
      {#if swap.step === SwapStep.IDLE}
        <div class="row">
          <button type="button" disabled={swap.busy} onclick={swap.invite}>Invite a friend</button>
          <button type="button" disabled={swap.busy} onclick={swap.join}>I have an invite</button>
        </div>
        <p id="mp-notice" class="notice">{swap.notice}</p>
      {/if}
      {#if swap.sending}
        <p>
          {inviting ? '1. Send this invite code to your friend:' : '2. Send this reply code back to your friend:'}
        </p>
        <textarea id="mp-out" aria-label="Code to send" readonly value={swap.code} bind:this={codeBox}></textarea>
        <div class="row">
          {#if swap.canShare}
            <button type="button" onclick={swap.share}>Share</button>
          {/if}
          <button type="button" onclick={copyCode}>Copy</button>
        </div>
      {/if}
      {#if swap.pasting}
        <p>{inviting ? '2. Paste the reply code they send back:' : '1. Paste the invite code from your friend:'}</p>
        <textarea id="mp-in" aria-label="Code from your friend" spellcheck="false" bind:value={swap.pasted}></textarea>
      {/if}
      {#if swap.step !== SwapStep.IDLE}
        <div class="row">
          {#if swap.pasting}
            <button type="button" id="mp-go" disabled={swap.busy} onclick={swap.submit}>
              {inviting ? 'Connect' : 'Make the reply code'}
            </button>
          {/if}
          <button type="button" disabled={swap.busy} onclick={swap.startOver}>Start over</button>
        </div>
      {/if}
      <p id="mp-status" role="status" class={{ error: swap.isError }}>{swap.status}</p>
    </div>
  {/if}
</div>

<style>
#mp {
  position: absolute;
  right: max(12px, env(safe-area-inset-right, 0px));
  bottom: calc(12px + env(safe-area-inset-bottom, 0px));
  z-index: 60;
  width: min(340px, calc(100vw - 24px));
  box-sizing: border-box;
  pointer-events: auto;
  font:
    500 13px / 1.4 system-ui,
    sans-serif;
  color: #f4f1e6;
  background: rgba(16, 22, 30, 0.9);
  border: 2px solid #e8c14a;
  border-radius: 6px;
  padding: 8px 10px;
}
button {
  font: inherit;
  color: #10161e;
  background: #e8c14a;
  border: 0;
  border-radius: 4px;
  padding: 5px 10px;
  cursor: pointer;
}
button:disabled {
  opacity: 0.5;
  cursor: default;
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.row {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
p {
  margin: 8px 0 4px;
}
textarea,
input {
  display: block;
  box-sizing: border-box;
  width: 100%;
  resize: none;
  font:
    11px / 1.3 ui-monospace,
    Menlo,
    Consolas,
    monospace;
  color: inherit;
  background: rgba(244, 241, 230, 0.1);
  border: 1px solid rgba(244, 241, 230, 0.4);
  border-radius: 4px;
  padding: 4px 6px;
  word-break: break-all;
  /* the page turns selecting off everywhere; a code has to be selectable to copy it by hand, on iOS too */
  -webkit-user-select: text;
  user-select: text;
  -webkit-touch-callout: default;
}
/* Once the game runs, above the touch pad and the speed plate over it, which reaches about 175px up in a car. On the
   title screen that height would cover Start, so it waits for the title screen to go. */
@media (pointer: coarse) {
  #mp {
    overflow-y: auto;
  }
  :global(#stage:has(#intro[hidden])) #mp {
    bottom: calc(200px + env(safe-area-inset-bottom, 0px));
    max-height: calc(100dvh - 212px - env(safe-area-inset-bottom, 0px) - env(safe-area-inset-top, 0px));
  }
  button {
    min-height: 44px;
  }
}
textarea {
  height: 64px;
}
.error {
  color: #ffb4a8;
}
.notice {
  font-size: 12px;
  opacity: 0.8;
  overflow-wrap: anywhere;
}
</style>
