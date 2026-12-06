<!-- The output's wave, drawn each frame once something has played: it shows a sound too quiet to hear. -->
<script>
let { studio } = $props();

/** draws on the canvas while the player exists; runs again when it is made, on the first Play */
function draw(canvas) {
  const analyser = studio.player?.analyser;
  if (!analyser) return;
  const g = canvas.getContext('2d');
  const data = new Uint8Array(analyser.fftSize);
  const ink = getComputedStyle(document.body).getPropertyValue('--gold');
  let frame = 0;
  const paint = () => {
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
    frame = requestAnimationFrame(paint);
  };
  frame = requestAnimationFrame(paint);
  return () => cancelAnimationFrame(frame);
}
</script>

<canvas id="scope" width="440" height="36" aria-hidden="true" {@attach draw}></canvas>
