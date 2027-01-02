<script lang="ts">
// The game, at /play/ (#1268): its markup is prerendered, so the intro and a shared link's card are there before any script,
// and src/game/main.ts starts in the browser, finding the page's elements by id. Its styles are global.
import { onMount } from 'svelte';
import { tabTitle } from '#lib/site';
import { SpaceButtonLabel } from '#game/ui/pad-labels';
import { showSetupFailure } from '#game/ui/setup-failure';
import './game.css';

// the tab's title is the game's name; a shared link's card invites you to play it
const TAB_TITLE = 'Vrigstad Joyride';
const TITLE = 'Play Vrigstad Joyride';
const DESCRIPTION = 'Drive a borrowed Volvo 240 through the real village of Vrigstad, Sweden, and outrun the police. Free in your browser.';

// Start is disabled in the prerendered HTML, until the page has hydrated and markEarlyTap can keep a press: before
// then a press does nothing at all. From then on it stays enabled, as the game keeps a press while it loads (#870)
let hydrated = $state(false);

onMount(() => {
  hydrated = true;
  if (import.meta.env.SSR) return; // keeps the game out of the prerender's own build
  // the game's code failed to load, or threw as it started: the fail message says what broke (#2196)
  import('#game/main').catch(err => {
    console.error(err);
    showSetupFailure(err);
  });
});

// A tap on Start before the game's code has arrived marks the button with how it was pressed, and the game starts from it
// once it can (keepStartTap in main.ts), as a tap while the world builds is kept
const markEarlyTap = (e: MouseEvent & { currentTarget: HTMLButtonElement }) => {
  const go = e.currentTarget;
  if (go.dataset.tapped === undefined) go.dataset.tapped = e instanceof PointerEvent ? e.pointerType : '';
};
</script>

<svelte:head>
  <title>{tabTitle(TAB_TITLE)}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
  <meta name="claude:viewport-fit-sides" content="cover">
  <meta name="description" content={DESCRIPTION}>
  <meta property="og:title" content={TITLE}>
  <meta property="og:description" content={DESCRIPTION}>
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Vrigstad Joyride">
</svelte:head>

<!-- Every link out of the game is a full page load (the root layout's beforeNavigate), so the router doesn't take it, nor
     download the next page's code on a hover or a tap it would throw away: its hover and tap listeners return at once (#2257) -->
<div id="stage" data-sveltekit-reload data-sveltekit-preload-data="off">
  <canvas id="gl" tabindex="0" aria-label="Game view: Vrigstad at street level"></canvas>
  <div id="fail" hidden>This game needs WebGPU or WebGL 2, which this browser or view does not provide.</div>
  <div id="ui">
    <div id="tl"><div id="mini-frame"><canvas id="mini" width="296" height="296" aria-label="Minimap"></canvas><div id="minimap-rim"></div></div><div id="sign"><span id="street">Torget</span><small id="near"></small></div><div id="mode-on" class="plate" role="group" aria-label="Mode" hidden></div><div id="clock" class="plate" role="group" aria-label="Time of day"></div><button type="button" id="coords" class="plate" title="Copy a link to this spot" hidden><span></span><small></small></button></div>
    <div id="tr"><div id="hp" class="plate" role="meter" aria-label="Health" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><i><b></b></i></div><div id="stars" class="plate" aria-label="Wanted level"></div><div id="gallery" class="plate" role="group" aria-label="Round at the range" hidden></div><div id="arena" class="plate" role="group" aria-label="Challenge round" hidden></div><div id="kr" class="plate"></div><div id="potato" class="plate" role="group" aria-label="Het potatis" hidden></div><button type="button" id="pets" class="plate" aria-keyshortcuts="P" hidden><kbd aria-hidden="true">P</kbd>Pets</button><button type="button" id="hands" class="plate" title="In your hands" hidden></button><button type="button" id="menu" class="plate" aria-keyshortcuts="Escape"><kbd aria-hidden="true">Esc</kbd>Menu<small class="build" id="build" aria-hidden="true"></small></button></div>
    <div id="bl"><div id="joy" hidden><div id="knob"></div></div></div>
    <div id="br">
      <div id="speed" class="plate" hidden><em id="carname"></em><b id="kmh">0</b><span>km/h</span><div id="dmg" class="meter" role="meter" aria-label="Car damage" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span>Damage</span><i><b></b></i></div></div>
      <div id="pad" hidden><button type="button" id="p-brake">{SpaceButtonLabel.JUMP}</button><button type="button" id="p-down" hidden>Down</button><button type="button" id="p-act">Use</button><button type="button" id="p-crouch" aria-pressed="false" hidden>Crouch</button><button type="button" id="p-view" hidden>View</button><button type="button" id="p-limiter" hidden>Limiter</button><button type="button" id="p-hop" hidden>Hop</button><button type="button" id="p-cloak" hidden>Cloak</button></div>
    </div>
  </div>
  <div id="prompt" class="plate" hidden></div>
  <div id="kmenu" class="plate" role="group" aria-labelledby="kmenu-t" aria-live="polite" hidden></div>
  <canvas id="confetti" aria-hidden="true" hidden></canvas>
  <div id="garage" class="workshop" role="dialog" aria-label="Plåt-Pelle’s garage" hidden></div>
  <div id="look" role="dialog" aria-modal="true" aria-label="Character builder" hidden></div>
  <div id="toast" class="plate" hidden></div>
  <div id="toast-said" role="status"></div>
  <div id="hud-said" role="status"></div>
  <div id="build-panel" class="plate" role="region" aria-label="Build mode" hidden>
    <p id="bp-title">Build mode</p>
    <label>Wall colour <input type="color" id="bp-colour" value="#c8a060" disabled></label>
    <div class="row"><select id="bp-kind" aria-label="What to add"></select><button type="button" id="bp-add">Add</button><button type="button" id="bp-turn" disabled>Turn (R)</button></div>
    <div class="row"><button type="button" id="bp-save" disabled>Save</button><button type="button" id="bp-discard" disabled>Discard</button><button type="button" id="bp-done">Close</button></div>
    <div class="row"><button type="button" id="bp-copy" disabled>Copy edits</button><button type="button" id="bp-download" disabled>Download edits</button></div>
    <ol id="bp-changes" aria-label="Unsaved changes"></ol>
    <p class="help" id="bp-help"></p>
  </div>
  <div id="devcon" class="plate" role="dialog" aria-label="Dev console" hidden><ol role="log"></ol><input type="text" aria-label="Command" aria-describedby="devcon-hint" placeholder="help · Tab completes · Esc closes" autocomplete="off" autocapitalize="off" spellcheck="false"><p class="hint" id="devcon-hint" hidden></p></div>
  <div id="hide" class="plate" hidden></div>
  <div id="hurt" aria-hidden="true"></div>
  <div id="title-card" hidden><div><h2 id="title-card-t">Gripen!</h2><p id="title-card-p">Busted. The police drop you off at Torget.</p></div></div>
  <!-- the bag, after the title card like the pause menu; it pauses the game itself, so the pause menu never opens over it -->
  <div id="inventory" hidden></div>
  <!-- a mode's setup screen (the arena's first): it pauses the game itself, as the bag does -->
  <div id="mode-setup" hidden></div>
  <!-- a handwritten note open to read (Gunnar's notice at Torget): it pauses the game itself, as the bag does -->
  <div id="note-screen" hidden></div>
  <!-- after the title card, so it paints over a Gripen! card that is up when the game pauses -->
  <div id="pause" role="dialog" aria-modal="true" aria-labelledby="pause-t" hidden><div class="menu">
    <div class="menu-rail">
      <p class="menu-kicker" id="pause-t">Paused</p>
      <div id="menu-tabs"></div>
    </div>
    <div class="menu-pane">
      <div class="menu-head"><h2 id="menu-title">Menu</h2><p id="menu-subtitle"></p></div>
      <div id="menu-panels"></div>
    </div>
    <button type="button" id="resume" class="menu-resume">Resume<kbd aria-hidden="true">Esc</kbd></button>
  </div></div>
  <div id="intro">
    <div id="card">
      <h1>Vrigstad <span>Joyride</span></h1>
      <p>The whole village at street level: 881 buildings and every street from the real map. Walk around, borrow a Volvo 240 without asking, and try not to get caught.</p>
      <dl>
        <dt>Move / drive</dt><dd>W A S D or arrow keys. On a phone, the left stick.</dd>
        <dt>Steal / get out</dt><dd>E (or the Use button)</dd>
        <dt>Sprint / jump</dt><dd>Shift and Space on foot. On a phone, the Jump button.</dd>
        <dt>Brake / reverse</dt><dd>S in a car, held at a stop to back up. On a phone, pull the stick back.</dd>
        <dt>Drift</dt><dd>Space and steer at speed: the handbrake. Steer the other way a little to keep the slide going until the sparks turn blue or orange, then let go for a boost. On a phone, the Drift button.</dd>
        <dt>Shove / kick</dt><dd>Click or X, right button or C, with nothing in your hands. On a phone, the Shove and Kick buttons.</dd>
        <dt>Look around</dt><dd>Move the mouse. On a phone, drag the view.</dd>
        <dt>Pause / settings</dt><dd>Esc, or the Menu button</dd>
        <dt>Minimap</dt><dd>+ and − zoom it, O picks what it shows. Or the buttons on its ring.</dd>
        <dt>Lie low</dt><dd>Go inside a safehouse (green house on the minimap) for a minute</dd>
        <dt>Back to Torget</dt><dd>R</dd>
      </dl>
      <div id="go-box"><button type="button" id="go" data-loading disabled={!hydrated} onclick={markEarlyTap}>Loading…</button></div><!-- its text is START_TEXT's, and the fill over it while loading StartFill's: src/game/ui/loading.svelte.ts -->
      <p id="credits" class="fine">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors. Elevation: Mapzen terrain tiles. Landmarks and Torget traced from <a href="https://minkarta.lantmateriet.se/" target="_blank" rel="noopener">Lantmäteriets Min karta</a>, ©Lantmäteriet, processed, CC BY 4.0. Vehicle models by Axel Tidehorn, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>; tractor model by Axel Tidehorn, created with Meshy, CC BY 4.0 (<a href="media/vehicles/NOTICE.txt" target="_blank" rel="noopener">sources and licence</a>).</p>
    </div>
  </div>
</div>
