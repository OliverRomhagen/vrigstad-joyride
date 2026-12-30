<script lang="ts">
// The weapon plate, at the top right: a tap steps on to the next weapon, and a hold opens the wheel, which a drag then
// points into. A click from the keyboard (Enter or Space on the focused button) has no pointer, and steps on. The
// button takes the touch whole (touch-action in the game's page), so a drag isn't taken for a pan and cancelled; a cancel,
// or the capture lost some other way, closes the wheel and picks nothing.
import HudPlate from './HudPlate.svelte';
import WeaponTile from './WeaponTile.svelte';
import type { WeaponHud, WeaponHudDeps } from './weapon-hud.svelte';

const { hud, deps }: { hud: WeaponHud; deps: WeaponHudDeps } = $props();

// the touch or click that holds the button, -1 for none: plain data, as nothing on screen shows it
const finger = { id: -1, x: 0, y: 0, isTouch: false };

function holdWheel(e: PointerEvent & { currentTarget: HTMLButtonElement }) {
  e.preventDefault();
  // a finger the game let go of (the pause can keep its pointerup from arriving) no longer holds the button
  if (finger.id !== -1 && !deps.isWheelHeld()) finger.id = -1;
  if (finger.id !== -1 || e.button !== 0) return; // the left button or a finger: a right click opens no wheel
  Object.assign(finger, { id: e.pointerId, x: e.clientX, y: e.clientY, isTouch: e.pointerType === 'touch' });
  e.currentTarget.setPointerCapture(e.pointerId);
  deps.holdWheel();
}

function pointWheel(e: PointerEvent) {
  if (e.pointerId !== finger.id) return;
  deps.pointWheel(e.clientX - finger.x, e.clientY - finger.y, finger.isTouch);
  finger.x = e.clientX;
  finger.y = e.clientY;
}

function letGoWheel(e: PointerEvent) {
  if (e.pointerId !== finger.id) return;
  finger.id = -1;
  deps.letGoWheel(e.type === 'pointerup');
  deps.refocus();
}

function stepWeapon(e: MouseEvent) {
  if (e.detail === 0) deps.nextWeapon();
}
</script>

{#if hud.isShown}
  <HudPlate
    key={deps.keys.weapon}
    class="lab-weapon"
    aria-label="Weapon: {hud.weapon}"
    onpointerdown={holdWheel}
    onpointermove={pointWheel}
    onpointerup={letGoWheel}
    onpointercancel={letGoWheel}
    onlostpointercapture={letGoWheel}
    onclick={stepWeapon}
  >
    <span class="picture"><WeaponTile look={hud.look} /></span>{hud.weapon}
  </HudPlate>
{/if}

<style>
/* the picture between the key and the name, into the plate's padding: with a mouse, smaller, so the plate is about as
   tall as its neighbours; on a touch screen, whose plates are a finger tall, whole */
.picture {
  display: inline-flex;
  margin: -4px 6px -4px 0;
  --weapon-tile-size: 28px;
}
@media (pointer: coarse) {
  .picture {
    margin: -2px 6px -2px 0;
    --weapon-tile-size: initial;
  }
}
</style>
