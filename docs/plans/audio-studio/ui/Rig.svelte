<!--
  The car rig's controls and readouts: which car, what it drives on, where the ears are, and what the car is doing.
  It also hands the open sound to the rig on every edit, so a knob turned here is heard in the car at once.
-->
<script>
import { RIG_CAMERA_M, RIG_CARS } from '../rig.svelte.js';
import { GROUND_INPUT } from '../studio.svelte.js';

let { studio } = $props();
const uid = $props.id();
let rig = $derived(studio.rig);
let r = $derived(rig.readout);

// every edit of a sound the rig plays: the snapshot reads the whole patch, so any change runs this again
$effect(() => {
  const id = studio.rigSoundId;
  if (id) rig.follow(id, $state.snapshot(studio.patch));
});
</script>

<div class="rig">
  <div class="rig-row">
    <label class="rig-pick">
      <span>Car</span>
      <select aria-label="Car" value={rig.type} onchange={e => rig.setType(e.currentTarget.value)}>
        {#each RIG_CARS as type (type)}
          <option value={type}>{type}</option>
        {/each}
      </select>
    </label>
    <span class="seg" title="What the car drives on: only the hard top is a road">
      {#each Object.keys(GROUND_INPUT) as ground (ground)}
        <button type="button" aria-pressed={rig.ground === ground} onclick={() => (rig.ground = ground)}>
          {ground}
        </button>
      {/each}
    </span>
    <span class="seg" title="Where you hear the car from">
      <button type="button" aria-pressed={!rig.seated} onclick={() => rig.setSeated(false)}>Chase</button>
      <button type="button" aria-pressed={rig.seated} aria-label="Driver’s seat" onclick={() => rig.setSeated(true)}>
        <!-- the drawer says only "Seat", so the car, the ground and the ears fit one row at a phone's width -->
        <span class="rig-long">Driver’s seat</span><span class="rig-short">Seat</span>
      </button>
    </span>
  </div>
  {#if !rig.seated}
    <div class="input-grid">
      <div class="cell">
        <div class="cell-top">
          <label for="{uid}-camera">camera</label><span>{rig.cameraM} m</span>
        </div>
        <input
          id="{uid}-camera"
          type="range"
          min={RIG_CAMERA_M.MIN}
          max={RIG_CAMERA_M.MAX}
          value={rig.cameraM}
          style="--p: {(rig.cameraM - RIG_CAMERA_M.MIN) / (RIG_CAMERA_M.MAX - RIG_CAMERA_M.MIN)}"
          aria-valuetext="{rig.cameraM} m behind the car"
          oninput={e => (rig.cameraM = Number(e.currentTarget.value))}
        >
      </div>
    </div>
  {/if}
  <!-- the phone's drawer keeps speed, gear and skid: the rest are "more" -->
  <dl class="rig-read" aria-label="What the car is doing">
    <div>
      <dt>speed</dt>
      <dd>{Math.round(r.kmh)} km/h</dd>
    </div>
    <div class="more">
      <dt>revs</dt>
      <dd>{Math.round(r.revs * 100)} %</dd>
    </div>
    <div>
      <dt>gear</dt>
      <dd>{r.gear}</dd>
    </div>
    <div class="more">
      <dt>slip</dt>
      <dd>{Math.round(r.slipDeg)}°</dd>
    </div>
    <div>
      <dt>skid</dt>
      <dd>{Math.round(r.skid * 100)} %</dd>
    </div>
    <div class="more">
      <dt>turbo</dt>
      <dd>{Math.round(r.charge * 100)} % · {r.spark}</dd>
    </div>
  </dl>
</div>
