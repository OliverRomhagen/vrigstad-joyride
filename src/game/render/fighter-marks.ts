// What shows over a fighter (sim/fighter.ts): a thin health bar once they have been hit, while they are utslagen little
// birds going round their head, and while they aim, a gold "!" that grows as the shot comes. Sprites in the scene, as the adopt heart is, so they shrink with distance and hide
// behind walls with the one they're over. No numbers: the bar shows the hits piling up, not a meter to read.
import * as THREE from 'three';
import type { Npc } from '#game/pedestrians';
import { FIGHTER } from '#game/sim/fighter';
import { STANDING_HEAD_M } from '#game/sim/ragdoll';

const BAR_W_M = 0.9,
  BAR_H_M = 0.09,
  BAR_Y_M = 2.2; // the bar's size, and its middle's height over a standing fighter's feet, a hand over the head (m)
const BAR_POP_K = 0.25; // a hit pops the bar this much taller for the flinch, settling as it fades
const BIRDS = 3,
  BIRD_M = 0.32,
  BIRD_R_M = 0.42, // how many birds, their size and how far from the head they circle (m)
  BIRD_TURN_S = 1.4; // one round (s)
const WARN_Y_M = 2.7, // the aim's "!": its middle over a standing fighter's feet, over the bar (m)
  WARN_M = [0.5, 0.8] as const; // its size as the aim starts and as he fires (m)
const OVER_HEAD_M = 0.3; // over the head, lying where the ragdoll has it or standing still utslagen (m)

/** What the marks read from the rest of the game. */
export interface FighterMarksDeps {
  scene: THREE.Scene;
  crowd: { readonly npcs: readonly Npc[] };
  groundAt(x: number, z: number): number;
  /** where a downed one's head is drawn, into `out`; false while they aren't down (Ragdolls.headOf) */
  headOf(n: Npc, out: { x: number; y: number; z: number }): boolean;
}

/** One fighter's marks. */
interface Marks {
  back: THREE.Sprite;
  fill: THREE.Sprite;
  birds: THREE.Sprite[];
  warn: THREE.Sprite;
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
  // a gold disc with a dark "!": the HUD's gold, which no paint or straw in the arena is, so it reads as a warning
  private readonly warnMat = canvasMaterial(
    32,
    32,
    g => {
      g.fillStyle = '#1c1a18';
      g.beginPath();
      g.arc(16, 16, 15, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#f2b632';
      g.beginPath();
      g.arc(16, 16, 12.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#1c1a18';
      g.fillRect(14, 7, 4, 12);
      g.fillRect(14, 22, 4, 4);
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
      birds = Array.from({ length: BIRDS }, () => new THREE.Sprite(this.birdMat)),
      warn = new THREE.Sprite(this.warnMat);
    back.renderOrder = 1;
    fill.renderOrder = 2; // over its back
    for (const s of [back, fill, warn, ...birds]) {
      s.visible = false;
      scene.add(s);
    }
    for (const b of birds) b.scale.setScalar(BIRD_M);
    return { back, fill, birds, warn };
  }

  private drop(m: Marks) {
    for (const s of [m.back, m.fill, m.warn, ...m.birds]) this.g.scene.remove(s);
  }

  private place(n: Npc, m: Marks, nowS: number) {
    const f = n.fighter!,
      { at } = this,
      isOut = f.outS > 0,
      showsBar = !isOut && !n.down && f.hp < f.hpMax;
    m.back.visible = m.fill.visible = showsBar;
    m.warn.visible = f.aimS > 0 && !isOut;
    if (m.warn.visible) {
      // grows towards the shot, so its size says how soon; with less motion it holds the larger size
      const k = this.calm ? 1 : 1 - Math.min(1, f.aimS / Math.max(1e-3, f.aimForS)),
        size = (WARN_M[0] + (WARN_M[1] - WARN_M[0]) * k) * n.scale;
      m.warn.position.set(n.x, this.g.groundAt(n.x, n.z) + WARN_Y_M * n.scale, n.z);
      m.warn.scale.set(size, size, 1);
    }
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
    // round the head: lying, where the ragdoll has it, which the knock carried away from where he stood
    if (this.g.headOf(n, at)) at.y += OVER_HEAD_M * n.scale;
    else at.set(n.x, this.g.groundAt(n.x, n.z) + (STANDING_HEAD_M + OVER_HEAD_M) * n.scale, n.z); // as the ragdoll got up
    const turn = this.calm ? 0 : (nowS / BIRD_TURN_S) * Math.PI * 2;
    for (let i = 0; i < BIRDS; i++) {
      const a = turn + (i / BIRDS) * Math.PI * 2;
      m.birds[i].position.set(
        at.x + Math.cos(a) * BIRD_R_M,
        at.y + Math.sin(a * 2) * 0.04,
        at.z + Math.sin(a) * BIRD_R_M,
      );
    }
  }
}
