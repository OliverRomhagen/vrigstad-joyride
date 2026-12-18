<!--
  The car rig's controls, and what the car is doing as a picture: one scene the strip's width, with the car from above
  in its middle, turned off its line of travel as it slides, its skid marks and the ground under it, and on a plate at
  the right a rev counter with the gear and the speed, and the mini-turbo's bar. The picture follows the car each frame on its own (draw, below), never through the page's state, and with no
  easing, so it never lags what you hear. The same figures are words for a screen reader.
-->
<script>
import { TyreGround } from '#game/sim/sounds/tyres';
import { RIG_BLUE_AT, RIG_CAMERA_M, RIG_CARS, SPARK_NAME } from '../rig.svelte.js';
import { GROUND_INPUT } from '../studio.svelte.js';

let { studio } = $props();
const uid = $props.id();
let rig = $derived(studio.rig);
let r = $derived(rig.readout);

/** the scene's height in its own units: its width follows the strip's, so the car keeps its size and the ground fills */
const VIEW_H = 110;
/** the hard top's road: its left edge and width in the scene; grass either side */
const ROAD = { X: 27, W: 56 };
/** the car view: px a metre of road scrolls by, and the size of one tile of the ground's pattern (px) */
const ROAD_PX_PER_M = 4;
const TILE_PX = 16;
/** the car's middle in its view, and its rear wheels from there (px): the skid marks start at them */
const CAR = { X: 55, Y: 62 };
const REAR = { SIDE: 10, BACK: 12 };
/** how far the front wheels turn at full lock, drawn (deg) */
const WHEEL_LOCK_DEG = 28;
/** the rev counter's sweep: from this angle round to its mirror (deg, 0 straight up) */
const SWEEP_DEG = 135;
/** the skid marks at a full slide: no more than this opaque, so they stay a hint */
const MARK_MAX = 0.55;
const DEG = 180 / Math.PI;

/** the rev counter's arc, from -SWEEP to +SWEEP round (60, 56) at radius 40 */
const ARC = (() => {
  const at = deg => {
    const a = (deg - 90) / DEG;
    return `${(60 + 40 * Math.cos(a)).toFixed(2)} ${(56 + 40 * Math.sin(a)).toFixed(2)}`;
  };
  return `M ${at(-SWEEP_DEG)} A 40 40 0 1 1 ${at(SWEEP_DEG)}`;
})();

/** one part of the picture, found once in the view; the function it returns moves it to the rig's live figures */
const part = (el, name) => el.querySelector(`[data-part="${name}"]`);
const parts = (el, name) => el.querySelectorAll(`[data-part="${name}"]`);

/** the car, turned off its line of travel by the slide, its front wheels by the steering */
const carPainter = el => {
  const body = part(el, 'body');
  const wheels = parts(el, 'front');
  return l => {
    body.setAttribute('transform', `translate(${CAR.X} ${CAR.Y}) rotate(${(l.slip * DEG).toFixed(1)})`);
    for (const w of wheels) w.setAttribute('transform', `rotate(${(l.wheel * WHEEL_LOCK_DEG).toFixed(1)})`);
  };
};

/** the skid marks: from the rear wheels where the slide has turned them, straight back along the travel */
const marksPainter = el => {
  const marks = parts(el, 'mark');
  return l => {
    const s = Math.sin(l.slip);
    const c = Math.cos(l.slip);
    marks.forEach((m, i) => {
      const side = i ? REAR.SIDE : -REAR.SIDE;
      const x = (CAR.X + side * c - REAR.BACK * s).toFixed(1);
      m.setAttribute('x1', x);
      m.setAttribute('x2', x);
      m.setAttribute('y1', (CAR.Y + side * s + REAR.BACK * c).toFixed(1));
      m.setAttribute('opacity', (l.skid * MARK_MAX).toFixed(2));
    });
  };
};

/** the ground, scrolling by as far as the car has gone; asked for less motion, it holds still */
const groundPainter = el => {
  const road = parts(el, 'road');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  return l => {
    if (still.matches) return;
    const offset = ((l.travelM * ROAD_PX_PER_M) % TILE_PX).toFixed(1);
    for (const p of road) p.setAttribute('patternTransform', `translate(0 ${offset})`);
  };
};

/** the rev counter's arc and needle, and the gear and speed under it, their text written only when it changes */
const gaugePainter = el => {
  const revs = part(el, 'revs');
  const needle = part(el, 'needle');
  const gear = part(el, 'gear');
  const kmh = part(el, 'kmh');
  const shown = { gear: '', kmh: '' };
  return l => {
    revs.setAttribute('stroke-dasharray', `${(l.revs * 100).toFixed(1)} 100`);
    needle.setAttribute('transform', `rotate(${(-SWEEP_DEG + 2 * SWEEP_DEG * l.revs).toFixed(1)} 60 56)`);
    const g = String(l.gear);
    const k = `${Math.round(l.kmh)} km/h`;
    if (g !== shown.gear) gear.textContent = shown.gear = g;
    if (k !== shown.kmh) kmh.textContent = shown.kmh = k;
  };
};

/** the mini-turbo's bar, and its spark's colour and name when the spark changes */
const turboPainter = el => {
  const charge = part(el, 'charge');
  const spark = part(el, 'spark');
  let shown = -1;
  return l => {
    charge.setAttribute('width', (l.charge * 80).toFixed(1));
    if (l.spark === shown) return;
    shown = l.spark;
    el.dataset.spark = String(l.spark);
    spark.textContent = l.spark ? SPARK_NAME[l.spark] : '';
  };
};

/** keeps the scene's width in its own units to its shape on the page, centred on the car; returns the stop */
const fitScene = el => {
  const scene = el.querySelector('.rig-car');
  const sizes = new ResizeObserver(() => {
    const { width, height } = scene.getBoundingClientRect();
    if (!height) return;
    const w = (VIEW_H * width) / height;
    scene.setAttribute('viewBox', `${(CAR.X - w / 2).toFixed(1)} 0 ${w.toFixed(1)} ${VIEW_H}`);
  });
  sizes.observe(scene);
  return () => sizes.disconnect();
};

/**
 * Draws the picture from the rig's live figures every frame until the view goes: a plain loop that writes attributes,
 * so the page's state doesn't wake 60 times a second. Asked for less motion, the road holds still; the car, the needle
 * and the bar are readings, so they still move.
 */
const draw = el => {
  const unfit = fitScene(el);
  const painters = [carPainter, marksPainter, groundPainter, gaugePainter, turboPainter].map(paint => paint(el));
  let frame = 0;
  const tick = () => {
    for (const paint of painters) paint(rig.live);
    frame = requestAnimationFrame(tick);
  };
  tick();
  return () => {
    cancelAnimationFrame(frame);
    unfit();
  };
};
</script>

<div class="rig">
  <div class="rig-row">
    <label class="rig-pick">
      <span>Car</span>
      <select aria-label="Car" value={rig.model} onchange={e => rig.setModel(e.currentTarget.value)}>
        {#each RIG_CARS as model (model)}
          <option value={model}>{model}</option>
        {/each}
      </select>
    </label>
    <span class="seg" title="What the car drives on: only the hard top is a road">
      {#each Object.keys(GROUND_INPUT) as ground (ground)}
        <button type="button" aria-pressed={rig.ground === ground} onclick={() => rig.setGround(ground)}>
          {ground}
        </button>
      {/each}
    </span>
    <span class="seg" title="What the car's wheels are in: a burst tyre, or water">
      <button type="button" aria-pressed={rig.isFlat} onclick={() => (rig.isFlat = !rig.isFlat)}>flat</button>
      <button type="button" aria-pressed={rig.inWater} onclick={() => (rig.inWater = !rig.inWater)}>water</button>
    </span>
    <span class="seg" title="Where you hear the car from">
      <button type="button" aria-pressed={!rig.seated} onclick={() => rig.setSeated(false)}>Chase</button>
      <button type="button" aria-pressed={rig.seated} aria-label="Driver’s seat" onclick={() => rig.setSeated(true)}>
        <!-- the drawer says only "Seat", so the car, the ground and the ears fit one row at a phone's width -->
        <span class="rig-long">Driver’s seat</span><span class="rig-short">Seat</span>
      </button>
    </span>
    <!-- how far behind the chase camera hears from: beside Chase, as it is Chase's own -->
    {#if !rig.seated}
      <span class="rig-camera">
        <label for="{uid}-camera">camera</label>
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
        <span class="rig-camera-m">{rig.cameraM} m</span>
      </span>
    {/if}
  </div>
  <div class="rig-view" data-ground={rig.ground} {@attach draw}>
    <svg class="rig-car" viewBox="0 0 110 {VIEW_H}" aria-hidden="true">
      <defs>
        <pattern
          id="{uid}-{TyreGround.HARD}"
          data-part="road"
          width="110"
          height={TILE_PX}
          patternUnits="userSpaceOnUse"
        >
          <rect class="ground hard" width="110" height={TILE_PX} />
          <rect class="lane" x="54" width="2" height={TILE_PX / 2} />
        </pattern>
        <pattern
          id="{uid}-{TyreGround.GRAVEL}"
          data-part="road"
          width={TILE_PX}
          height={TILE_PX}
          patternUnits="userSpaceOnUse"
        >
          <rect class="ground gravel" width={TILE_PX} height={TILE_PX} />
          <circle class="grain" cx="4" cy="5" r="1" />
          <circle class="grain" cx="12" cy="12" r="0.8" />
          <circle class="grain" cx="10" cy="3" r="0.6" />
        </pattern>
        <pattern
          id="{uid}-{TyreGround.GRASS}"
          data-part="road"
          width={TILE_PX}
          height={TILE_PX}
          patternUnits="userSpaceOnUse"
        >
          <rect class="ground grass" width={TILE_PX} height={TILE_PX} />
          <path class="blade" d="M4 12 l1 -4 M11 6 l-1 -4 M13 15 l1 -3" />
        </pattern>
      </defs>
      <!-- the ground runs out past any width the strip can have; a hard top is a road with grass either side -->
      {#if rig.ground === TyreGround.HARD}
        <rect x="-2000" width="4110" height={VIEW_H} fill="url(#{uid}-{TyreGround.GRASS})" />
        <rect x={ROAD.X} width={ROAD.W} height={VIEW_H} fill="url(#{uid}-{TyreGround.HARD})" />
        <line class="edge" x1={ROAD.X} x2={ROAD.X} y2={VIEW_H} />
        <line class="edge" x1={ROAD.X + ROAD.W} x2={ROAD.X + ROAD.W} y2={VIEW_H} />
      {:else}
        <rect x="-2000" width="4110" height={VIEW_H} fill="url(#{uid}-{rig.ground})" />
      {/if}
      <line class="mark" data-part="mark" y2={VIEW_H} opacity="0" />
      <line class="mark" data-part="mark" y2={VIEW_H} opacity="0" />
      <!-- the line of travel: straight up; the nose turned off it is the slide -->
      <path class="travel" d="M 49 13 L 55 7 L 61 13" />
      <g data-part="body">
        <rect class="tyre" x="-12" y="8" width="4" height="8" rx="1" />
        <rect class="tyre" x="8" y="8" width="4" height="8" rx="1" />
        <g transform="translate(-10 -12)">
          <rect class="tyre" data-part="front" x="-2" y="-4" width="4" height="8" rx="1" />
        </g>
        <g transform="translate(10 -12)">
          <rect class="tyre" data-part="front" x="-2" y="-4" width="4" height="8" rx="1" />
        </g>
        <rect class="shell" x="-9" y="-19" width="18" height="38" rx="5" />
        <rect class="glass" x="-7" y="-9" width="14" height="6" rx="1.5" />
        <rect class="glass" x="-7" y="10" width="14" height="4" rx="1.5" />
      </g>
    </svg>
    <svg class="rig-gauge" viewBox="0 0 120 118" aria-hidden="true">
      <path class="track" d={ARC} pathLength="100" />
      <path class="revs" data-part="revs" d={ARC} pathLength="100" stroke-dasharray="0 100" />
      <line class="needle" data-part="needle" x1="60" y1="56" x2="60" y2="22" />
      <circle class="hub" cx="60" cy="56" r="2.5" />
      <text class="gear" data-part="gear" x="60" y="78">1</text>
      <text class="kmh" data-part="kmh" x="60" y="91">0 km/h</text>
      <rect class="track-bar" x="20" y="99" width="80" height="4" rx="2" />
      <rect class="charge" data-part="charge" x="20" y="99" width="0" height="4" rx="2" />
      <line class="tick" x1={20 + 80 * RIG_BLUE_AT} x2={20 + 80 * RIG_BLUE_AT} y1="97" y2="105" />
      <line class="tick" x1="100" x2="100" y1="97" y2="105" />
      <text class="spark" data-part="spark" x="60" y="116"></text>
    </svg>
  </div>
  <h3 class="sr-only">What the car is doing</h3>
  <dl class="sr-only">
    <div>
      <dt>speed</dt>
      <dd>{r.kmh} km/h</dd>
    </div>
    <div>
      <dt>revs</dt>
      <dd>{r.revsPct} %</dd>
    </div>
    <div>
      <dt>gear</dt>
      <dd>{r.gear}</dd>
    </div>
    <div>
      <dt>slip</dt>
      <dd>{r.slipDeg}°</dd>
    </div>
    <div>
      <dt>skid</dt>
      <dd>{r.skidPct} %</dd>
    </div>
    <div>
      <dt>turbo</dt>
      <dd>{r.chargePct} % · {r.spark}</dd>
    </div>
  </dl>
</div>
