// The handwritten notes pinned up in the village (sim/notes.ts, #2677), each on a notice board where its gateway stands,
// nailed to a tree or on a post of its own: the board in wood, the paper a canvas painted in the writer's hand (Caveat), its heading big enough
// to read from a few metres off. Made once, standing still. The note opens to read with E (note-screen.svelte.ts).
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { type GatewaySite, hasMode, NOTE_BOARD_Y_M } from '#game/sim/gateways';
import { HAND_FONT, NOTES, type Note, PAPER_HEIGHT_PER_WIDTH, type ShotTarget, TARGET_LOOK } from '#game/sim/notes';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { boxGeo, paintMat } from './models';
import { INK_CREASE_DEG } from './toon-style';

/** the board on its post, its face along +z, its foot at y = 0 (m): a village anslagstavla, the paper pinned in its middle */
const POST = '#6b4a2b',
  BOARD = '#8a6440',
  FRAME = '#5c3f24';
const Y = NOTE_BOARD_Y_M;
const BOARD_PARTS: BoxPart[] = [
  [0.8, 0.6, 0.04, 0, Y, 0, BOARD], // the board,
  [0.86, 0.05, 0.06, 0, Y + 0.325, 0, FRAME], // framed at the top,
  [0.86, 0.05, 0.06, 0, Y - 0.325, 0, FRAME], // and the bottom,
];
/** under a little roof against the rain: on a post, deep enough to reach back over it; on a tree, only over the board, as
 * a deeper one would stand out behind the trunk */
const ROOF_ON_POST: BoxPart = [0.92, 0.04, 0.24, 0, Y + 0.37, -0.04, FRAME],
  ROOF_ON_TREE: BoxPart = [0.92, 0.04, 0.12, 0, Y + 0.37, 0.02, FRAME];
/** the post, behind the board, for a board with no tree to be nailed to */
const POST_PART: BoxPart = [0.1, 1.9, 0.1, 0, 0.95, -0.06, POST];
/** a spent case pushed into the board through each top corner of a note on a target, its brass rim out (m) */
const BRASS = '#b8913a',
  CASE_W_M = 0.012,
  CASE_OUT_M = 0.025,
  CASE_IN_M = 0.03; // in from the paper's corner
/** the paper: A5 upright, pinned a centimetre proud of the board, a little crooked (m, rad) */
const PAPER_W_M = 0.36,
  PAPER_H_M = PAPER_W_M * PAPER_HEIGHT_PER_WIDTH,
  PAPER_TILT = 0.035;
/** the paper's canvas (px): 1 px about 0.7 mm, enough for the heading to stay sharp from the chase camera */
const PX_W = 512,
  PX_H = Math.round(PX_W * PAPER_HEIGHT_PER_WIDTH);
const font = (px: number) => `${HAND_FONT.WEIGHT} ${px}px "${HAND_FONT.FAMILY}", cursive`;

/** Paints `note` on a canvas as it is written: the heading big, the lines under it, the signature at the bottom right. */
function paint(g: CanvasRenderingContext2D, note: Note) {
  g.fillStyle = note.paper;
  g.fillRect(0, 0, PX_W, PX_H);
  g.fillStyle = 'rgba(0, 0, 0, 0.06)'; // a pad's torn edge at the top
  for (let x = 0; x < PX_W; x += 16) g.fillRect(x, 0, 8, 6);
  if (note.onTarget) paintTargetBack(g, note.onTarget);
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
  g.fillText(note.signature, PX_W - margin, PX_H - margin, room);
}

/** the target's rings, as they show through from its front, and its black bull, faint from behind (px) */
const RING_STEP_PX = TARGET_LOOK.RING_STEP * PX_W,
  HOLE_PX = TARGET_LOOK.HOLE_R * PX_W,
  WIPE_PX = TARGET_LOOK.WIPE_R * PX_W;

/** The back of a shot target, under the writing: its rings and bull faint through the paper, and the holes through it. */
function paintTargetBack(g: CanvasRenderingContext2D, t: ShotTarget) {
  const bx = t.bull.x * PX_W,
    by = t.bull.y * PX_H;
  g.fillStyle = 'rgba(0, 0, 0, 0.05)';
  g.beginPath();
  g.arc(bx, by, TARGET_LOOK.BULL_RINGS * RING_STEP_PX, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(0, 0, 0, 0.07)';
  g.lineWidth = TARGET_LOOK.LINE * PX_W;
  for (let i = 1; i <= TARGET_LOOK.RINGS; i++) {
    g.beginPath();
    g.arc(bx, by, i * RING_STEP_PX, 0, Math.PI * 2);
    g.stroke();
  }
  for (const h of t.holes) {
    const x = h.x * PX_W,
      y = h.y * PX_H;
    g.fillStyle = 'rgba(70, 66, 60, 0.45)';
    g.beginPath();
    g.arc(x, y, WIPE_PX, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2b1d10'; // the board's dark wood, through the hole
    g.beginPath();
    g.arc(x, y, HOLE_PX, 0, Math.PI * 2);
    g.fill();
  }
}

/** What the boards need: the scene, the sites with a note and the ground's height. */
export interface NoteBoardsDeps {
  scene: Pick<THREE.Object3D, 'add'>;
  sites: readonly GatewaySite[];
  groundAt(x: number, z: number): number;
  doc: Pick<Document, 'createElement' | 'fonts'>;
}

// the two spent cases at the paper's top corners, turned with it
function caseParts(): BoxPart[] {
  const c = Math.cos(PAPER_TILT),
    sn = Math.sin(PAPER_TILT);
  return [-1, 1].map((side): BoxPart => {
    const x = side * (PAPER_W_M / 2 - CASE_IN_M),
      y = PAPER_H_M / 2 - CASE_IN_M;
    return [CASE_W_M, CASE_W_M, CASE_OUT_M, x * c - y * sn, Y + x * sn + y * c, 0.03 + CASE_OUT_M / 2, BRASS];
  });
}

/** Draws a board for every site with a note, once; the paper is painted again once the handwriting has loaded. */
export function placeNoteBoards({ scene, sites, groundAt, doc }: NoteBoardsDeps) {
  // each made once, the first time a board needs it
  const geos = new Map<string, THREE.BufferGeometry>(),
    geo = (key: string, parts: () => BoxPart[], ink: boolean) => {
      let made = geos.get(key);
      if (!made) {
        made = boxGeo(parts());
        if (ink) bakeInkEdges(made, INK_CREASE_DEG);
        geos.set(key, made);
      }
      return made;
    };
  for (const s of sites) {
    if (!hasMode(s.gateway) || !s.gateway.note) continue;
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
      board = new THREE.Mesh(
        s.onTree
          ? geo('tree', () => [...BOARD_PARTS, ROOF_ON_TREE], true)
          : geo('post', () => [POST_PART, ...BOARD_PARTS, ROOF_ON_POST], true),
        paintMat,
      ),
      paper = new THREE.Mesh(
        new THREE.PlaneGeometry(PAPER_W_M, PAPER_H_M),
        new THREE.MeshLambertMaterial({ map: tex }),
      );
    board.castShadow = board.receiveShadow = true; // as the range's sign does
    paper.receiveShadow = true;
    board.userData[INK_FLAG] = true;
    paper.position.set(0, Y, 0.03);
    paper.rotation.z = PAPER_TILT;
    root.add(board, paper);
    // too small to ink: a line round each would hide the brass
    if (note.onTarget) root.add(new THREE.Mesh(geo('cases', caseParts, false), paintMat));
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
