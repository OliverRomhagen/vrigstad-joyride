<script lang="ts">
// The pickadoll lab's weapon and ammo plates, at the top right. The weapon button: a tap steps on to the next weapon,
// and a hold opens the wheel, which a drag then points into. A click from the keyboard (Enter or Space on the focused
// button) has no pointer, and steps on. The button takes the touch whole (touch-action in index.html), so a drag isn't
// taken for a pan and cancelled; a cancel, or the capture lost some other way, closes the wheel and picks nothing.
// Styled with the HUD's other plates in index.html.
import type { LabHud, LabHudDeps } from './lab-hud.svelte';

const { hud, deps }: { hud: LabHud; deps: LabHudDeps } = $props();

// the touch or click on the weapon button that holds it, -1 for none: plain data, as nothing on screen shows it
const finger = { id: -1, x: 0, y: 0 };

function holdWheel(e: PointerEvent & { currentTarget: HTMLButtonElement }) {
  e.preventDefault();
  if (finger.id !== -1 || e.button !== 0) return; // the left button or a finger: a right click opens no wheel
  Object.assign(finger, { id: e.pointerId, x: e.clientX, y: e.clientY });
  e.currentTarget.setPointerCapture(e.pointerId);
  deps.holdWheel();
}

function pointWheel(e: PointerEvent) {
  if (e.pointerId !== finger.id) return;
  deps.pointWheel(e.clientX - finger.x, e.clientY - finger.y);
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

function nextAmmo() {
  deps.nextAmmo();
  deps.refocus();
}
</script>

<button
  type="button"
  class="plate lab-weapon"
  aria-keyshortcuts={deps.keys.weapon}
  aria-label="Weapon: {hud.weapon}"
  onpointerdown={holdWheel}
  onpointermove={pointWheel}
  onpointerup={letGoWheel}
  onpointercancel={letGoWheel}
  onlostpointercapture={letGoWheel}
  onclick={stepWeapon}
>
  <kbd aria-hidden="true">{deps.keys.weapon}</kbd>{hud.weapon}
</button>
<button
  type="button"
  class="plate lab-weapon"
  aria-keyshortcuts={deps.keys.ammo}
  aria-label="Ammo: {hud.ammo.name}"
  onclick={nextAmmo}
>
  <kbd aria-hidden="true">{deps.keys.ammo}</kbd><hud.ammo.icon aria-hidden="true" />{hud.ammo.name}
</button>
