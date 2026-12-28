// The handwritten notes pinned up in the village (sim/notes.ts, #2677), each on a notice board on a post where its
// gateway stands: the board in wood, the paper a canvas painted in the writer's hand (Caveat), its heading big enough
// to read from a few metres off. Made once, standing still. The note opens to read with E (note-screen.svelte.ts).
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import type { GatewaySite } from '#game/sim/gateways';
import { HAND_FONT, NOTES, type Note } from '#game/sim/notes';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { boxGeo, paintMat } from './models';
import { INK_CREASE_DEG } from './toon-style';

/** the board on its post, its face along +z, its foot at y = 0 (m): a village anslagstavla, the paper pinned in its middle */
const POST = '#6b4a2b',
  BOARD = '#8a6440',
  FRAME = '#5c3f24';
const BOARD_PARTS: BoxPart[] = [
  [0.1, 1.9, 0.1, 0, 0.95, -0.06, POST], // the post, behind the board
  [0.8, 0.6, 0.04, 0, 1.5, 0, BOARD], // the board,
  [0.86, 0.05, 0.06, 0, 1.825, 0, FRAME], // framed at the top,
  [0.86, 0.05, 0.06, 0, 1.175, 0, FRAME], // and the bottom,
  [0.92, 0.04, 0.24, 0, 1.87, -0.04, FRAME], // under a little roof against the rain
];
/** the paper: A5 upright, pinned a centimetre proud of the board, a little crooked (m, rad) */
const PAPER_W_M = 0.36,
  PAPER_H_M = 0.5,
  PAPER_Y_M = 1.5,
  PAPER_TILT = 0.035;
/** the paper's canvas (px): 1 px about 0.7 mm, enough for the heading to stay sharp from the chase camera */
const PX_W = 512,
  PX_H = Math.round((PX_W * PAPER_H_M) / PAPER_W_M);
const font = (px: number) => `${HAND_FONT.WEIGHT} ${px}px "${HAND_FONT.FAMILY}", cursive`;

/** Paints `note` on a canvas as it is written: the heading big, the lines under it, the signature at the bottom right. */
function paint(g: CanvasRenderingContext2D, note: Note) {
  g.fillStyle = note.paper;
  g.fillRect(0, 0, PX_W, PX_H);
  g.fillStyle = 'rgba(0, 0, 0, 0.06)'; // a pad's torn edge at the top
  for (let x = 0; x < PX_W; x += 16) g.fillRect(x, 0, 8, 6);
  g.fillStyle = note.ink;
  g.textBaseline = 'alphabetic';
  // the heading as big as fits the paper, minus a margin each side
  const margin = 36,
    room = PX_W - 2 * margin;
  let px = 84;
  g.font = font(px);
  px = Math.floor(px * Math.min(1, room / g.measureText(note.heading).width));
  g.font = font(px);
  g.textAlign = 'center';
  g.fillText(note.heading, PX_W / 2, margin + px);
  g.fillRect(PX_W / 2 - 120, margin + px + 14, 240, 4); // underlined, twice: he means it
  g.fillRect(PX_W / 2 - 100, margin + px + 24, 200, 3);
  g.textAlign = 'left';
  const line = 44;
  g.font = font(line * 0.82);
  note.lines.forEach((l, i) => {
    g.fillText(l, margin, margin + px + 80 + i * line, room);
  });
  g.textAlign = 'right';
  g.fillText(note.signed, PX_W - margin, PX_H - margin, room);
}

/** What the boards need: the scene, the sites with a note and the ground's height. */
export interface NoteBoardsDeps {
  scene: Pick<THREE.Object3D, 'add'>;
  sites: readonly GatewaySite[];
  groundAt(x: number, z: number): number;
  doc: Pick<Document, 'createElement' | 'fonts'>;
}

/** Draws a board for every site with a note, once; the paper is painted again once the handwriting has loaded. */
export function placeNoteBoards({ scene, sites, groundAt, doc }: NoteBoardsDeps) {
  const boardGeo = boxGeo(BOARD_PARTS);
  bakeInkEdges(boardGeo, INK_CREASE_DEG);
  for (const s of sites) {
    if (!s.gateway.note) continue;
    const note = NOTES[s.gateway.note],
      cv = doc.createElement('canvas');
    cv.width = PX_W;
    cv.height = PX_H;
    const g = cv.getContext('2d');
    if (!g) continue;
    paint(g, note);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; // painted in sRGB, as the other canvas textures are
    tex.anisotropy = 4; // read at a slant as you walk up
    const root = new THREE.Group(),
      board = new THREE.Mesh(boardGeo, paintMat),
      paper = new THREE.Mesh(
        new THREE.PlaneGeometry(PAPER_W_M, PAPER_H_M),
        new THREE.MeshLambertMaterial({ map: tex }),
      );
    board.castShadow = board.receiveShadow = true; // as the range's sign does
    paper.receiveShadow = true;
    board.userData[INK_FLAG] = true;
    paper.position.set(0, PAPER_Y_M, 0.03);
    paper.rotation.z = PAPER_TILT;
    root.add(board, paper);
    root.position.set(s.x, groundAt(s.x, s.z), s.z);
    root.rotation.y = Math.PI - s.h; // its face along +z, turned to face the way the site does
    scene.add(root);
    // the letters are the system's own until the hand has arrived
    doc.fonts.load(font(84), note.heading).then(
      () => {
        paint(g, note);
        tex.needsUpdate = true;
      },
      err => console.warn('The handwriting font is missing', err),
    );
  }
}
