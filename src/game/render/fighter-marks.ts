// What shows over a fighter (sim/fighter.ts): a thin health bar once they have been hit, and, while they are utslagen,
// little birds going round their head. Sprites in the scene, as the adopt heart is, so they shrink with distance and hide
// behind walls with the one they're over. No numbers: the bar shows the hits piling up, not a meter to read.
import * as THREE from 'three';
import type { Npc } from '#game/pedestrians';
import { FIGHTER } from '#game/sim/fighter';

const BAR_W_M = 0.9,
  BAR_H_M = 0.09,
  BAR_Y_M = 2.2; // the bar's size, and its middle's height over a standing fighter's feet, a hand over the head (m)
const BAR_POP_K = 0.25; // a hit pops the bar this much taller for the flinch, settling as it fades
const BIRDS = 3,
  BIRD_M = 0.22,
  BIRD_R_M = 0.38, // how many birds, their size and how far from the head they circle (m)
  BIRD_TURN_S = 1.4; // one round (s)
const HEAD_Y_M = 1.75, // over a fighter standing, still utslagen: the head (m)
  LYING_Y_M = 0.45; // over one lying, as the ragdoll leaves them

/** What the marks read from the rest of the game. */
export interface FighterMarksDeps {
  scene: THREE.Scene;
  crowd: { readonly npcs: readonly Npc[] };
  groundAt(x: number, z: number): number;
}

/** One fighter's marks. */
interface Marks {
  back: THREE.Sprite;
  fill: THREE.Sprite;
  birds: THREE.Sprite[];
}

/** A flat sprite material drawn once on a canvas: the HUD's colours, not the scene's light. */
function canvasMaterial(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, cutOut = false) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  paint(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; // painted in sRGB, or it shows paler than painted
  // a cut-out is drawn as an opaque thing is, so the ink pass draws no outline behind it across it; the bar's fill can't be
  // one, as opaque things draw before see-through ones and its back would then darken it
  return cutOut
    ? new THREE.SpriteMaterial({ map: t, transparent: false, alphaTest: 0.5, fog: false, toneMapped: false })
    : new THREE.SpriteMaterial({ map: t, depthWrite: false, fog: false, toneMapped: false });
}

/** The health bars and the birds over every fighter in the crowd. */
export class FighterMarks {
  private readonly g: FighterMarksDeps;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly marks = new Map<Npc, Marks>();
  private readonly backMat = canvasMaterial(64, 8, g => {
    g.fillStyle = 'rgba(20, 18, 16, .6)';
    g.fillRect(0, 0, 64, 8);
  });
  private readonly fillMat = canvasMaterial(64, 8, g => {
    g.fillStyle = '#e0563f';
    g.fillRect(0, 0, 64, 8);
  });
  // a small yellow bird side on: a round body, a darker wing, an eye and an orange beak
  private readonly birdMat = canvasMaterial(
    32,
    32,
    g => {
      g.fillStyle = '#f2cf3a';
      g.beginPath();
      g.arc(15, 18, 9, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#d6a51f';
      g.beginPath();
      g.ellipse(12, 19, 5, 3.5, -0.3, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#e8822a';
      g.beginPath();
      g.moveTo(23, 15);
      g.lineTo(30, 17);
      g.lineTo(23, 19);
      g.fill();
      g.fillStyle = '#1c1a18';
      g.beginPath();
      g.arc(19, 15, 1.6, 0, Math.PI * 2);
      g.fill();
    },
    true,
  );
  private readonly at = new THREE.Vector3();

  constructor(g: FighterMarksDeps) {
    this.g = g;
  }

  /** Once a frame, at `nowS`, the game's time as the frame draws it (s): the birds' clock, which stops while paused. */
  update(nowS: number) {
    const { marks } = this;
    for (const n of this.g.crowd.npcs) if (n.fighter && !marks.has(n)) marks.set(n, this.make());
    for (const [n, m] of marks) {
      if (!n.fighter || !this.g.crowd.npcs.includes(n)) {
        this.drop(m);
        marks.delete(n);
        continue;
      }
      this.place(n, m, nowS);
    }
  }

  private make(): Marks {
    const { scene } = this.g,
      back = new THREE.Sprite(this.backMat),
      fill = new THREE.Sprite(this.fillMat),
      birds = Array.from({ length: BIRDS }, () => new THREE.Sprite(this.birdMat));
    back.renderOrder = 1;
    fill.renderOrder = 2; // over its back
    for (const s of [back, fill, ...birds]) {
      s.visible = false;
      scene.add(s);
    }
    for (const b of birds) b.scale.setScalar(BIRD_M);
    return { back, fill, birds };
  }

  private drop(m: Marks) {
    for (const s of [m.back, m.fill, ...m.birds]) this.g.scene.remove(s);
  }

  private place(n: Npc, m: Marks, nowS: number) {
    const f = n.fighter!,
      { at } = this,
      isOut = f.outS > 0,
      showsBar = !isOut && !n.down && f.hp < f.hpMax;
    m.back.visible = m.fill.visible = showsBar;
    for (const b of m.birds) b.visible = isOut;
    if (showsBar) {
      // where the rules have him, not his drawn model: asking for that would take him out of the instanced crowd for as
      // long as the bar shows. Between two steps it lags him by at most a step's walk, a couple of centimetres
      at.set(n.x, this.g.groundAt(n.x, n.z), n.z);
      const tall = BAR_H_M * (1 + (BAR_POP_K * f.flinchS) / FIGHTER.FLINCH_S) * n.scale,
        y = at.y + BAR_Y_M * n.scale;
      m.back.position.set(at.x, y, at.z);
      m.back.scale.set(BAR_W_M * n.scale, tall, 1);
      // the fill is anchored where its left end meets the bar's: a sprite's left edge is center.x of its width left of
      // where it stands, and half the bar's width is that share of a fill `share` as wide
      const share = Math.max(1e-3, f.hp / f.hpMax);
      m.fill.position.set(at.x, y, at.z);
      m.fill.center.set(0.5 / share, 0.5);
      m.fill.scale.set(BAR_W_M * n.scale * share, tall, 1);
    }
    if (!isOut) return;
    const y = this.g.groundAt(n.x, n.z) + (n.down ? LYING_Y_M : HEAD_Y_M) * n.scale,
      turn = this.calm ? 0 : (nowS / BIRD_TURN_S) * Math.PI * 2;
    for (let i = 0; i < BIRDS; i++) {
      const a = turn + (i / BIRDS) * Math.PI * 2;
      m.birds[i].position.set(n.x + Math.cos(a) * BIRD_R_M, y + Math.sin(a * 2) * 0.04, n.z + Math.sin(a) * BIRD_R_M);
    }
  }
}
