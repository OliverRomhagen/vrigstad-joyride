<!--
  The output's wave, drawn each frame once something has played, and a level meter beside it: the bar is the sound's
  loudness now, the tick and the number its peak since the last Play, both before the listening volume, so two sounds
  compare whatever the page's volume. The number turns gold while the master's soft clip squashes the sound.
-->
<script>
let { studio } = $props();

/** the meter's floor: quieter than this reads as silence (dB below full scale) */
const FLOOR_DB = -48;
/** how often the peak's number is written: often enough to follow, rarely enough not to flicker (ms) */
const READOUT_MS = 120;
/** the drawing stops after this long in silence with nothing going on until Stop, and starts again on the next play */
const QUIET_MS = 1500;
/** below this the output counts as silence */
const SILENCE = 1e-4;
const toDb = v => (v > 0 ? 20 * Math.log10(v) : -Infinity);
const share = db => Math.max(0, Math.min(1, (db - FLOOR_DB) / -FLOOR_DB));

let peakDb = $state(-Infinity);
let clipped = $state(false);
/** signed, with a typographic minus (a hyphen reads as a dash at this size): over full scale reads +, as it should stand out */
const signed = db => `${db > 0 ? '+' : db < 0 ? '−' : ''}${Math.abs(db).toFixed(1)} dB`;
let readout = $derived(Number.isFinite(peakDb) ? signed(peakDb) : '');

/**
 * draws on the canvas while something sounds. It runs again on every play (it reads the play count), each time with
 * a fresh peak, and stops itself once the output has been silent a moment, so a silent page draws nothing
 */
function draw(canvas) {
  const player = studio.player;
  const analyser = player?.analyser;
  if (!analyser || !studio.meterEpoch) return;
  const bar = canvas.parentElement?.querySelector('.meter');
  const g = canvas.getContext('2d');
  const data = new Uint8Array(analyser.fftSize);
  const ink = getComputedStyle(document.body).getPropertyValue('--gold');
  let hold = 0;
  let quietSince = 0;
  let clipSeen = false;
  let written = 0;
  let frame = 0;
  const paint = now => {
    analyser.getByteTimeDomainData(data);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = ink;
    g.lineWidth = 1.5;
    g.beginPath();
    for (let x = 0; x < canvas.width; x++) {
      const v = data[Math.floor((x / canvas.width) * data.length)] / 128 - 1;
      const y = canvas.height / 2 - v * (canvas.height / 2 - 1);
      if (x) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
    const level = player.levels();
    hold = Math.max(hold, level.peak);
    clipSeen ||= level.clipping;
    bar?.style.setProperty('--level', String(share(toDb(level.rms * Math.SQRT2))));
    bar?.style.setProperty('--hold', String(share(toDb(hold))));
    if (now - written > READOUT_MS) {
      written = now;
      peakDb = hold > 0 ? toDb(hold) : -Infinity;
      clipped = clipSeen;
    }
    // silent for a moment, and nothing goes on until Stop: stop drawing, the number stays
    if (level.peak > SILENCE || studio.sounding) quietSince = now;
    else if (!quietSince) quietSince = now;
    if (now - quietSince > QUIET_MS) {
      g.clearRect(0, 0, canvas.width, canvas.height);
      bar?.style.setProperty('--level', '0');
      return;
    }
    frame = requestAnimationFrame(paint);
  };
  frame = requestAnimationFrame(paint);
  return () => cancelAnimationFrame(frame);
}
</script>

<canvas id="scope" width="120" height="28" aria-hidden="true" {@attach draw}></canvas>
<span class="meter" aria-hidden="true"><i></i></span>
<span
  class={['peak', { clipped }]}
  title={clipped
    ? 'Peak since the last Play: the master’s soft clip squashed it. Turn the sound’s level down in Mix'
    : 'Peak since the last Play, before the listening volume: compare it with other sounds'}
>
  {#if readout}
    <span class="sr">peak </span>{readout}
    {#if clipped}
      <span class="clip-mark">clip</span>
    {/if}
  {/if}
</span>
