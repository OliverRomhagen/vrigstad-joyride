import * as THREE from 'three';
import { SIGN_DEPTH_M, type Sign, SignFace, SignLayout, TradeMark } from '#world/signage';
import { litAmount } from './lit-windows';

// The shop signs (#798, #2292) planned by world/signage.ts `planSigns`: plastic boxes lit from inside, their letters and
// colours as the sign makers of the 70s to the 90s had them. One mesh for the village, its faces in one canvas atlas.

/** one cell of the sign atlas (px): one sign's face */
const CELL_W = 512;
const CELL_H = 128;
const COLUMNS = 4;
/** the dark edge of the box round its face (px of the cell), whose colour its sides have too */
const RIM_PX = 4;
const RIM_SHADE = 0.35;
/** how bright a lit sign is, of its own colours: it adds to what the street's light shows of them */
const LIT = 1.3;
const PALE = 0xfff6e2,
  INK = 0x1c1a1c;
/** a colour lighter than this (0 to 1) is too light for letters on white, so they are INK */
const LIGHT = 0.6;
/** how tall the small line's capitals are, of the sign's height */
const SMALL_CAP = 0.22;

/** each typeface's weight, and how tall its capitals are at a size of 1 */
const FACES: Record<SignFace, { weight: number; cap: number }> = {
  [SignFace.PLAIN]: { weight: 700, cap: 0.688 },
  [SignFace.HEAVY]: { weight: 400, cap: 0.688 },
  [SignFace.ROUND]: { weight: 400, cap: 0.676 },
  [SignFace.WRITTEN]: { weight: 400, cap: 0.75 },
};
const fontOf = (face: SignFace, px: number) => `${FACES[face].weight} ${px}px "${face}", system-ui, sans-serif`;

/** The marks as strokes on a grid of 8 x 8, y down, and how thick they are drawn. */
const MARKS: Record<TradeMark, { d: string; width: number }> = {
  [TradeMark.CROSS]: { d: 'M4 0V8M0 4H8', width: 2.7 },
  [TradeMark.SCISSORS]: {
    d: 'M2.2 0L5.3 5.4M5.8 0L2.7 5.4M3 6.5a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0M7.6 6.5a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0',
    width: 0.75,
  },
  [TradeMark.FLOWER]: {
    // the petals are dots: a stroke of no length at all is not drawn
    d: 'M4 1.2V1.21M2.2 2.6V2.61M5.8 2.6V2.61M2.9 4.5V4.51M5.1 4.5V4.51M4 4.5V8M4 7.4Q6.4 7.4 6.8 5.8',
    width: 1.1,
  },
  [TradeMark.CUP]: {
    d: 'M0.8 3.4H6V5.6A2 2 0 0 1 4 7.6H2.8A2 2 0 0 1 0.8 5.6ZM6 4H6.6A1.1 1.1 0 0 1 6.6 6.2H6M2.4 0.4V1.9M4.4 0.4V1.9',
    width: 0.75,
  },
  [TradeMark.CUTLERY]: { d: 'M2 0V8M0.6 0V2.4Q0.6 3.4 2 3.4Q3.4 3.4 3.4 2.4V0M6 8V0Q7.6 1.4 7.4 4.6H6', width: 0.75 },
};

// the canvas is drawn in sRGB, and the texture says so, as the other canvas textures do
const css = (hex: number) => `#${hex.toString(16).padStart(6, '0')}`;
const channels = (hex: number) => [hex >> 16, (hex >> 8) & 255, hex & 255];
const luma = (hex: number) => {
  const [r, g, b] = channels(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const shade = (hex: number, k: number) => channels(hex).reduce((sum, c) => (sum << 8) | Math.round(c * k), 0);

/** Draws a sign's face, `w` wide and CELL_H tall, from the origin. */
function drawFace(g: CanvasRenderingContext2D, { text, small, look }: Sign, w: number) {
  const h = CELL_H,
    { layout, face } = look,
    box = (colour: number, x: number, y: number, bw: number, bh: number) => {
      g.fillStyle = css(colour);
      g.fillRect(x, y, bw, bh);
    },
    // a line round (x, y), its capitals `cap` of the sign's height, or less where it is too wide for `room`
    line = (said: string, face: SignFace, colour: number, x: number, y: number, room: number, cap: number) => {
      let px = (cap * h) / FACES[face].cap;
      g.font = fontOf(face, px);
      px *= Math.min(1, room / g.measureText(said).width);
      g.font = fontOf(face, px);
      g.fillStyle = css(colour);
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.fillText(said, x, y + (px * FACES[face].cap) / 2);
    },
    big = face === SignFace.PLAIN || face === SignFace.HEAVY ? text.toUpperCase() : text,
    onPale = luma(look.board) > LIGHT ? INK : look.board;
  g.lineJoin = g.lineCap = 'round';
  switch (layout) {
    case SignLayout.FRAME: {
      box(look.board, 0, 0, w, h);
      g.strokeStyle = css(look.text);
      g.lineWidth = h * 0.035;
      g.strokeRect(h * 0.13, h * 0.13, w - h * 0.26, h * 0.74);
      if (small) {
        // the small line stands in the frame's top, which it breaks
        g.font = fontOf(SignFace.PLAIN, (SMALL_CAP * h) / FACES[SignFace.PLAIN].cap);
        const gap = Math.min(w - h * 0.6, g.measureText(small).width + h * 0.2);
        box(look.board, (w - gap) / 2, h * 0.08, gap, h * 0.1);
        line(small, SignFace.PLAIN, look.text, w / 2, h * 0.17, gap - h * 0.2, SMALL_CAP);
      }
      line(big, face, look.text, w / 2, h * (small ? 0.6 : 0.52), w - h * 0.5, small ? 0.36 : 0.48);
      break;
    }
    case SignLayout.FOOT: {
      const foot = small ? 0.36 : 0.2; // tall enough for the small line
      box(PALE, 0, 0, w, h);
      box(look.board, 0, h * (1 - foot), w, h * foot);
      if (small) line(small, SignFace.PLAIN, look.text, w / 2, h * (1 - foot / 2), w - h * 0.3, SMALL_CAP);
      line(big, face, onPale, w / 2, h * (small ? 0.36 : 0.43), w - h * 0.3, small ? 0.4 : 0.54);
      break;
    }
    case SignLayout.MARK: {
      box(PALE, 0, 0, w, h);
      box(look.board, 0, 0, h, h);
      if (look.mark) {
        const { d, width } = MARKS[look.mark],
          k = (h * 0.62) / 8;
        g.save();
        g.translate(h * 0.19, h * 0.19);
        g.scale(k, k);
        g.lineWidth = width;
        if (look.mark === TradeMark.CROSS) g.lineCap = 'butt';
        g.strokeStyle = css(look.text);
        g.stroke(new Path2D(d));
        g.restore();
      }
      if (small) line(small, SignFace.PLAIN, INK, (w + h) / 2, h * 0.23, w - h * 1.3, SMALL_CAP);
      line(big, face, onPale, (w + h) / 2, h * (small ? 0.65 : 0.52), w - h * 1.3, small ? 0.4 : 0.56);
      break;
    }
    case SignLayout.STRIPES: {
      box(look.board, 0, 0, w, h);
      const end = w - h * 1.15; // where the letters end
      g.lineCap = 'butt';
      g.lineWidth = h * 0.085;
      look.stripes.forEach((colour, k) => {
        const x = w - h * (0.2 + 0.13 * k),
          y = h * (0.82 - 0.13 * k);
        g.strokeStyle = css(colour);
        g.beginPath();
        g.moveTo(end, y);
        g.arcTo(x, y, x, 0, h * 0.16);
        g.lineTo(x, 0);
        g.stroke();
      });
      if (small) line(small, SignFace.PLAIN, look.text, end / 2, h * 0.22, end - h * 0.3, SMALL_CAP);
      line(big, face, look.text, end / 2, h * (small ? 0.65 : 0.52), end - h * 0.3, small ? 0.4 : 0.56);
    }
  }
}

export interface SignsHandle {
  mesh: THREE.Mesh;
  /** the signs are lit: the test hook's `lights.signsLit` */
  readonly lit: boolean;
  /** Once a frame, with lightLevel's dark: the signs come on with the windows. */
  update(dark: number): void;
  dispose(): void;
}

/**
 * The shop signs of planSigns as one mesh: a box each on its wall, their faces in one canvas atlas. Null when there are
 * none; it hands back what lights them, and what frees the geometry, the atlas and the material.
 */
export function addSigns(scene: THREE.Scene, signs: readonly Sign[], maxAnisotropy: number): SignsHandle | null {
  if (!signs.length) return null;
  const rows = Math.ceil(signs.length / COLUMNS);
  const canvas = document.createElement('canvas');
  canvas.width = COLUMNS * CELL_W;
  canvas.height = rows * CELL_H;
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const cellAt = (i: number) => [(i % COLUMNS) * CELL_W, Math.floor(i / COLUMNS) * CELL_H];
  const draw = () =>
    signs.forEach((s, i) => {
      const [x0, y0] = cellAt(i),
        w = (CELL_H * s.w) / s.h; // the face is drawn in its true shape and squeezed or stretched into the cell
      g.save();
      g.translate(x0, y0);
      g.beginPath();
      g.rect(0, 0, CELL_W, CELL_H);
      g.clip();
      g.save();
      g.scale(CELL_W / w, 1);
      drawFace(g, s, w);
      g.restore();
      g.strokeStyle = css(shade(s.look.board, RIM_SHADE));
      g.lineWidth = 2 * RIM_PX; // half of it is outside the cell
      g.strokeRect(0, 0, CELL_W, CELL_H);
      g.restore();
    });
  draw();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  signs.forEach((s, i) => {
    const [x0, y0] = cellAt(i),
      u = (px: number) => (x0 + px) / canvas.width,
      v = (px: number) => 1 - (y0 + px) / canvas.height;
    // seen from outside, the sign's right is (nz, 0, -nx); `back` 1 is on the wall
    const corner = (sx: number, sy: number, back: number) => [
      s.x + (sx * s.nz * s.w) / 2 - back * s.nx * SIGN_DEPTH_M,
      s.y + (sy * s.h) / 2,
      s.z - (sx * s.nx * s.w) / 2 - back * s.nz * SIGN_DEPTH_M,
    ];
    const quad = (n: number[], corners: number[][], uvs: number[][]) => {
      for (const k of [0, 1, 2, 0, 2, 3]) {
        position.push(...corners[k]);
        normal.push(...n);
        uv.push(...uvs[k]);
      }
    };
    // half a pixel in, so a face takes nothing from its neighbour in the atlas
    const [left, right, top, foot] = [u(0.5), u(CELL_W - 0.5), v(0.5), v(CELL_H - 0.5)];
    quad(
      [s.nx, 0, s.nz],
      [corner(-1, -1, 0), corner(1, -1, 0), corner(1, 1, 0), corner(-1, 1, 0)],
      [
        [left, foot],
        [right, foot],
        [right, top],
        [left, top],
      ],
    );
    // the four sides, in the rim's colour: one point of it for all their corners, which no mip level blurs
    const rim = [u(RIM_PX / 2), v(RIM_PX / 2)],
      ring = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
    ring.forEach(([ax, ay], k) => {
      const [bx, by] = ring[(k + 1) % 4],
        out = [(ax + bx) / 2, (ay + by) / 2]; // along the wall and up
      quad(
        [out[0] * s.nz, out[1], -out[0] * s.nx],
        [corner(ax, ay, 1), corner(bx, by, 1), corner(bx, by, 0), corner(ax, ay, 0)],
        [rim, rim, rim, rim],
      );
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const material = new THREE.MeshLambertMaterial({ map: texture, emissiveMap: texture });
  material.emissive.setScalar(1);
  material.emissiveIntensity = 0;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  scene.add(mesh);

  // the letters are the system's own until the typefaces have arrived
  let disposed = false;
  Promise.allSettled(Object.values(SignFace).map(face => document.fonts.load(fontOf(face, CELL_H), 'Åäö'))).then(
    loads => {
      for (const load of loads)
        if (load.status === 'rejected') console.warn('A shop sign typeface is missing', load.reason);
      if (disposed) return;
      draw();
      texture.needsUpdate = true;
    },
  );
  return {
    mesh,
    get lit() {
      return material.emissiveIntensity > 0;
    },
    update(dark) {
      material.emissiveIntensity = LIT * litAmount(dark);
    },
    dispose() {
      disposed = true;
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
