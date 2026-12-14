import * as THREE from 'three';
import type { Sign } from '#world/signage';

/** one cell of the sign atlas (px): a board's face, drawn once and shared by every sign with that word and look */
const CELL_W = 256;
const CELL_H = 64;
const COLUMNS = 4;
const BORDER_PX = 5;
const LETTER_PAD_PX = 14;

/** boards of one word and look share a face unless their shapes differ: the letters are drawn for the board's shape */
const aspectOf = (s: Sign) => Math.round((s.w / s.h) * 2) / 2;
const faceKey = (s: Sign) => `${s.text}|${s.style.board}|${s.style.text}|${aspectOf(s)}`;

// the canvas is drawn in sRGB, and the texture says so, as the other canvas textures do
const css = (hex: number) => `#${hex.toString(16).padStart(6, '0')}`;

export interface SignsHandle {
  mesh: THREE.Mesh;
  dispose(): void;
}

/**
 * The shop signs of planSigns as one mesh: a quad each, standing off its wall, their faces in one canvas atlas. Null when
 * there are none; it hands back what frees the geometry, the atlas and the material. The letters are drawn with the page's own sans-serif, so å, ä and ö come with it.
 */
export function addSigns(scene: THREE.Scene, signs: readonly Sign[], maxAnisotropy: number): SignsHandle | null {
  if (!signs.length) return null;
  const cellOf = new Map<string, number>();
  const faces: Sign[] = [];
  for (const s of signs) {
    const key = faceKey(s);
    if (!cellOf.has(key)) {
      cellOf.set(key, faces.length);
      faces.push(s);
    }
  }
  const rows = Math.ceil(faces.length / COLUMNS);
  const canvas = document.createElement('canvas');
  canvas.width = COLUMNS * CELL_W;
  canvas.height = rows * CELL_H;
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  faces.forEach((s, i) => {
    const x0 = (i % COLUMNS) * CELL_W;
    const y0 = Math.floor(i / COLUMNS) * CELL_H;
    g.fillStyle = css(s.style.text);
    g.fillRect(x0, y0, CELL_W, CELL_H);
    g.fillStyle = css(s.style.board);
    g.fillRect(x0 + BORDER_PX, y0 + BORDER_PX, CELL_W - 2 * BORDER_PX, CELL_H - 2 * BORDER_PX);
    g.fillStyle = css(s.style.text);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // the cell is stretched to the board's shape when drawn: draw the letters squeezed the other way, so they come out true
    const sx = CELL_W / CELL_H / aspectOf(s);
    let px = CELL_H * 0.62;
    g.font = `700 ${px}px system-ui, sans-serif`;
    const fit = (CELL_W - 2 * LETTER_PAD_PX) / (g.measureText(s.text).width * sx);
    if (fit < 1) {
      px *= fit;
      g.font = `700 ${px}px system-ui, sans-serif`;
    }
    g.save();
    g.translate(x0 + CELL_W / 2, y0 + CELL_H / 2 + 2);
    g.scale(sx, 1);
    g.fillText(s.text, 0, 0);
    g.restore();
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  for (const s of signs) {
    const cell = cellOf.get(faceKey(s)) as number;
    const u0 = (cell % COLUMNS) / COLUMNS;
    const v1 = 1 - Math.floor(cell / COLUMNS) / rows;
    const u1 = u0 + 1 / COLUMNS;
    const v0 = v1 - 1 / rows;
    // seen from outside, the board's right is (nz, 0, -nx)
    const rx = (s.nz * s.w) / 2;
    const rz = (-s.nx * s.w) / 2;
    const hy = s.h / 2;
    const corner = (sx: number, sy: number) => [s.x + sx * rx, s.y + sy * hy, s.z + sx * rz];
    const [bl, br, tr, tl] = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    position.push(...bl, ...br, ...tr, ...bl, ...tr, ...tl);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    for (let k = 0; k < 6; k++) normal.push(s.nx, 0, s.nz);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const material = new THREE.MeshLambertMaterial({ map: texture });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return {
    mesh,
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
