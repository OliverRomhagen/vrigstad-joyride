// The soft shape of a cone of light lying on the ground: the cars' beams and the lit windows' spill share it.
import * as THREE from 'three';

/**
 * A cone's soft shape, bright at its start (v = 0) and fading out along it and towards its sides, drawn once on a canvas:
 * the alpha is `along ** alongPow * across ** acrossPow`. The caller disposes it.
 */
export function coneTexture(doc: Pick<Document, 'createElement'>, alongPow: number, acrossPow: number) {
  const cv = doc.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d');
  if (x) {
    const img = x.createImageData(64, 64);
    for (let j = 0; j < 64; j++)
      for (let i = 0; i < 64; i++) {
        const along = 1 - j / 63, // v = 0 at the start
          across = 1 - Math.abs((i / 63) * 2 - 1);
        img.data.set([255, 255, 255, along ** alongPow * across ** acrossPow * 255], (j * 64 + i) * 4);
      }
    x.putImageData(img, 0, 0);
  }
  const t = new THREE.CanvasTexture(cv);
  t.flipY = false; // v runs out from the start, as the geometry's does
  return t;
}
