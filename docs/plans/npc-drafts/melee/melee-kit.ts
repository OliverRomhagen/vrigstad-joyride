// What the two melee pages share: the styles' descriptions, the props, the walls, the comic effects, the sound and the
// keys and touch pad that become one intent. `above.html` draws it all from above in its own toon look; `game-view.html`
// through the game's own renderer, camera and first person. The rules are in melee-sim.ts.
import * as THREE from 'three';
import { col } from '#world/three-legacy';
import { type Fx, FxKind, type Intent, Kind, Style, type Wall } from './melee-sim.ts';

// ---------- what each style is, for the panel ----------
export interface StyleInfo {
  name: string;
  about: string;
  keys: [string, string][];
  hitPause: boolean;
  lunge: boolean;
}
export const STYLES: Record<Style, StyleInfo> = {
  [Style.SNAPPY]: {
    name: 'Snappy (Kingdom Hearts)',
    about:
      'Each hit lunges at the nearest person. Tap three times for a chain that ends in a finisher; launch someone up and keep hitting them in the air.',
    keys: [
      ['J / left click', 'hit; tap again for the chain'],
      ['K / right click', 'launcher: pops them up, you follow'],
      ['J in the air', 'air hits; the third slams them down'],
    ],
    hitPause: true,
    lunge: true,
  },
  [Style.WORLD]: {
    name: 'World is your weapon (Dad \u2019n Me)',
    about:
      'Tap to jab, hold to pick up whatever is in front of you: a bin, a gnome, a crate, a gas bottle, a person. Throw it, or swing it as a club.',
    keys: [
      ['J / left click', 'jab; hold to pick up'],
      ['J holding something', 'throw it'],
      ['K holding something', 'swing it as a club'],
      ['K empty-handed', 'kick (try the ball)'],
    ],
    hitPause: true,
    lunge: false,
  },
  [Style.FLOPPY]: {
    name: 'Floppy (Gang Beasts)',
    about:
      'Big swings carried by your own speed: run into a haymaker. Hold to grab and drag, hold the second button to spin, let go to fling. The dropkick floors you too.',
    keys: [
      ['J / left click', 'haymaker; run first for more'],
      ['hold J', 'grab and drag; let go to drop'],
      ['hold K while dragging', 'spin; let go to fling'],
      ['K empty-handed', 'dropkick'],
    ],
    hitPause: false,
    lunge: false,
  },
};

// ---------- the props ----------
/** Makes a material for a colour (sRGB hex): the sandbox's own toon, or a lit material the game's toon pass converts. */
export type MaterialFor = (colour: string) => THREE.Material;

export function makeProp(kind: Kind, mat: MaterialFor) {
  const g = new THREE.Group();
  const mesh = (geo: THREE.BufferGeometry, c: string) => {
    const m = new THREE.Mesh(geo, mat(c));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  const cyl = (r0: number, r1: number, h: number, c: string) => mesh(new THREE.CylinderGeometry(r0, r1, h, 14), c);
  switch (kind) {
    case Kind.BIN: {
      g.add(cyl(0.31, 0.27, 0.86, '#2f4f3a'));
      const lid = cyl(0.34, 0.34, 0.06, '#24382b');
      lid.position.y = 0.46;
      g.add(lid);
      break;
    }
    case Kind.GNOME: {
      const body = cyl(0.12, 0.17, 0.24, '#33558a');
      body.position.y = -0.1;
      const face = mesh(new THREE.SphereGeometry(0.1, 12, 8), '#e9c3a0');
      face.position.y = 0.06;
      const beard = mesh(new THREE.ConeGeometry(0.09, 0.16, 10), '#ece6d6');
      beard.position.set(0, -0.02, -0.06);
      beard.rotation.x = Math.PI;
      const hat = mesh(new THREE.ConeGeometry(0.12, 0.22, 12), '#a3322b');
      hat.position.y = 0.2;
      g.add(body, face, beard, hat);
      break;
    }
    case Kind.CRATE: {
      g.add(mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), '#9a7444'));
      for (const y of [-0.2, 0.2]) {
        const slat = mesh(new THREE.BoxGeometry(0.76, 0.08, 0.76), '#7d5c34');
        slat.position.y = y;
        g.add(slat);
      }
      break;
    }
    case Kind.GAS: {
      g.add(cyl(0.18, 0.18, 0.66, '#b13a2c'));
      const neck = cyl(0.07, 0.12, 0.12, '#8d8d86');
      neck.position.y = 0.39;
      g.add(neck);
      break;
    }
    case Kind.BALL:
      g.add(mesh(new THREE.IcosahedronGeometry(0.22, 1), '#eeeae0'));
      break;
  }
  return g;
}

/** The brick walls, each with its studs on top, as a Lego brick's. */
export function makeWalls(walls: readonly Wall[], mat: MaterialFor) {
  const group = new THREE.Group();
  const studGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10);
  const studs: [number, number, number, boolean][] = [];
  for (const wl of walls) {
    const low = wl.h < 1.1;
    const brick = new THREE.Mesh(
      new THREE.BoxGeometry(wl.x1 - wl.x0, wl.h, wl.z1 - wl.z0),
      mat(low ? '#a3473a' : '#8c4b3c'),
    );
    brick.castShadow = brick.receiveShadow = true;
    brick.position.set((wl.x0 + wl.x1) / 2, wl.h / 2, (wl.z0 + wl.z1) / 2);
    group.add(brick);
    for (let x = wl.x0 + 0.25; x < wl.x1; x += 0.5)
      for (let z = wl.z0 + 0.25; z < wl.z1; z += 0.5) studs.push([x, wl.h + 0.05, z, low]);
  }
  for (const low of [true, false]) {
    const list = studs.filter(s => s[3] === low);
    const inst = new THREE.InstancedMesh(studGeo, mat(low ? '#a3473a' : '#8c4b3c'), list.length);
    const m = new THREE.Matrix4();
    list.forEach((s, i) => {
      inst.setMatrixAt(i, m.makeTranslation(s[0], s[1], s[2]));
    });
    group.add(inst);
  }
  return group;
}

/** Removes a group and frees its geometries, but for those in `keep`; materials are cached and shared, so they stay. */
export function drop(scene: THREE.Scene, group: THREE.Object3D, keep: ReadonlySet<THREE.BufferGeometry>) {
  scene.remove(group);
  group.traverse(o => {
    if (o instanceof THREE.InstancedMesh) o.dispose(); // its per-instance buffer goes only with this
    if (o instanceof THREE.Mesh && !keep.has(o.geometry)) o.geometry.dispose();
  });
}

const _q = new THREE.Quaternion();
const _qt = new THREE.Quaternion();
const _axis = new THREE.Vector3();
const Y = new THREE.Vector3(0, 1, 0);
/** Turns a group to a heading, then tips it over by `tilt` toward `tiltTo` (both rad, headings). */
export function orient(group: THREE.Object3D, heading: number, tilt: number, tiltTo: number) {
  _q.setFromAxisAngle(Y, -heading);
  _axis.set(Math.cos(tiltTo), 0, Math.sin(tiltTo));
  _qt.setFromAxisAngle(_axis, -tilt);
  group.quaternion.copy(_qt).multiply(_q);
}

// ---------- sound: small synthesised hits, made on the first press ----------
export class Sound {
  on = true;
  private ac: AudioContext | null = null;
  private noise: AudioBuffer | null = null;

  /** Makes the context on a press (a browser allows it only then), and wakes it. */
  wake() {
    if (!this.ac) {
      this.ac = new AudioContext();
      this.noise = this.ac.createBuffer(1, this.ac.sampleRate, this.ac.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ac.state === 'suspended') void this.ac.resume();
  }

  play(kind: FxKind) {
    if (!this.on || !this.ac) return;
    switch (kind) {
      case FxKind.SWING:
        this.burst(500, 1800, 0.14, 0.05);
        break;
      case FxKind.HIT:
        this.burst(1400, 500, 0.09, 0.22);
        this.thump(170, 0.1, 0.25);
        break;
      case FxKind.BIG_HIT:
      case FxKind.BREAK:
        this.burst(900, 250, 0.16, 0.3);
        this.thump(120, 0.18, 0.4);
        break;
      case FxKind.THUD:
        this.thump(90, 0.12, 0.2);
        break;
      case FxKind.BOOM:
        this.burst(900, 60, 0.7, 0.5, 'lowpass');
        this.thump(70, 0.5, 0.5);
        break;
      case FxKind.GRAB:
        this.thump(300, 0.06, 0.08);
        break;
    }
  }

  private burst(freq0: number, freq1: number, len: number, gain: number, type: BiquadFilterType = 'bandpass') {
    const a = this.ac as AudioContext;
    const t = a.currentTime;
    const src = a.createBufferSource();
    src.buffer = this.noise;
    const f = a.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq0, t);
    f.frequency.exponentialRampToValueAtTime(freq1, t + len);
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(a.destination);
    src.start(t);
    src.stop(t + len + 0.05);
  }

  private thump(freq: number, len: number, gain: number) {
    const a = this.ac as AudioContext;
    const t = a.currentTime;
    const o = a.createOscillator();
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.4, t + len);
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + len + 0.05);
  }
}

// ---------- the comic effects: swing arcs, stars, a word for each hit ----------
export const STAR = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 ? 0.45 : 1;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(s);
})();
const ARC = new THREE.RingGeometry(0.35, 1, 24, 1, Math.PI / 2 - 1, 2).rotateX(-Math.PI / 2);
const BALL = new THREE.SphereGeometry(1, 20, 14);
/** The dizzy stars over someone knocked down: one material for all of them. */
export const starMaterial = new THREE.MeshBasicMaterial({ color: col('#f2d24b') });

const WORDS: Partial<Record<FxKind, string[]>> = {
  [FxKind.HIT]: ['PANG!', 'SMACK!', 'PLASK!'],
  [FxKind.BIG_HIT]: ['KLONK!', 'BOFF!', 'SMÄLL!'],
  [FxKind.BOOM]: ['BOM!'],
  [FxKind.THUD]: ['DUNS'],
  [FxKind.BREAK]: ['KRASCH!'],
};

type FxMaterial = THREE.MeshBasicMaterial | THREE.SpriteMaterial;
interface Effect {
  /** which free list its material goes back to */
  pool: string;
  mesh: THREE.Mesh | THREE.Sprite;
  life: number;
  t: number;
  update: (k: number) => void;
}

/** Shows what the rules emit: an arc for a swing, a star and a word for a hit, a ball of fire for a gas bottle. */
export class Effects {
  /** how hard the camera should shake now (m), dying away; the page applies it, or not under reduced motion */
  shake = 0;
  /** how big the words are: smaller from your own eyes, where a hit is half a metre away */
  wordScale = 1;
  /** whether a swing draws its arc: from your own eyes it is a wedge across the view, so first person leaves it out */
  arcs = true;
  private readonly list: Effect[] = [];
  // materials of finished effects, by kind, kept for the next: freeing one would free its shader too, and the next hit
  // after a quiet moment would build it again in the middle of the hit pause
  private readonly free = new Map<string, FxMaterial[]>();
  private readonly words = new Map<string, THREE.CanvasTexture>();
  private wordTurn = 0;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly camera: THREE.Camera,
    private readonly sound: Sound,
  ) {}

  show(f: Fx) {
    this.sound.play(f.kind);
    if (f.kind === FxKind.SWING) {
      if (!this.arcs) return;
      const m = new THREE.Mesh(
        ARC,
        this.material(
          'arc',
          () =>
            new THREE.MeshBasicMaterial({
              color: 0xffffff,
              transparent: true,
              depthWrite: false,
              side: THREE.DoubleSide,
              toneMapped: false,
            }),
        ),
      );
      m.position.set(f.x, f.y, f.z);
      m.rotation.y = -f.heading;
      m.scale.setScalar(f.reach);
      this.spawn('arc', m, 0.16, k => {
        this.fade(m, k, 0.7);
        m.scale.setScalar(f.reach * (1 + k * 0.15));
      });
      return;
    }
    if (f.kind === FxKind.GRAB || f.kind === FxKind.THROW) return;
    const big = f.kind === FxKind.BIG_HIT || f.kind === FxKind.BOOM || f.kind === FxKind.BREAK;
    this.shake = Math.max(
      this.shake,
      f.kind === FxKind.BOOM ? 0.45 : big ? 0.16 : f.kind === FxKind.THUD ? 0.05 : 0.07,
    );
    if (f.kind === FxKind.BOOM) {
      const m = new THREE.Mesh(
        BALL,
        this.material('boom', () => this.flat('#f0a23a')),
      );
      m.position.set(f.x, f.y, f.z);
      this.spawn('boom', m, 0.4, k => {
        m.scale.setScalar(0.5 + k * 4);
        this.fade(m, k);
      });
    } else if (f.kind !== FxKind.THUD) {
      const pool = big ? 'star-big' : 'star';
      const m = new THREE.Mesh(
        STAR,
        this.material(pool, () => this.flat(big ? '#f2d24b' : '#ffffff')),
      );
      m.position.set(f.x, f.y, f.z);
      this.spawn(pool, m, 0.16, k => {
        m.quaternion.copy(this.camera.quaternion);
        m.scale.setScalar((big ? 0.8 : 0.45) * (0.4 + k));
        this.fade(m, k);
      });
    }
    const words = WORDS[f.kind];
    if (!words) return;
    const material = this.material(
      'word',
      () => new THREE.SpriteMaterial({ transparent: true, depthTest: false, toneMapped: false }),
    ) as THREE.SpriteMaterial;
    material.map = this.wordTexture(words[this.wordTurn++ % words.length]);
    const sprite = new THREE.Sprite(material);
    sprite.position.set(f.x, f.y + 0.6, f.z);
    const size = (f.kind === FxKind.BOOM ? 2.6 : big ? 1.6 : 1.1) * this.wordScale;
    this.spawn('word', sprite, 0.55, k => {
      sprite.scale.set(size * (k < 0.15 ? k / 0.15 : 1), (size * 96) / 256, 1);
      sprite.position.y += 0.012;
      sprite.material.opacity = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    });
  }

  /** Moves every effect on by `dt` (s) and frees the finished ones; the shake dies away too. */
  update(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      e.t += dt;
      const k = Math.min(1, e.t / e.life);
      e.update(k);
      if (k >= 1) {
        this.scene.remove(e.mesh);
        this.free.get(e.pool)?.push(e.mesh.material as FxMaterial);
        this.list.splice(i, 1);
      }
    }
    this.shake *= Math.exp(-12 * dt);
  }

  private spawn(pool: string, mesh: THREE.Mesh | THREE.Sprite, life: number, update: (k: number) => void) {
    this.scene.add(mesh);
    this.list.push({ pool, mesh, life, t: 0, update });
    update(0);
  }

  /** A finished effect's material of this kind, or a new one; drawn as painted, past the tone mapping. */
  private material(pool: string, make: () => FxMaterial) {
    let list = this.free.get(pool);
    if (!list) {
      list = [];
      this.free.set(pool, list);
    }
    const m = list.pop() ?? make();
    m.opacity = 1;
    return m;
  }

  private flat(colour: string) {
    return new THREE.MeshBasicMaterial({ color: col(colour), transparent: true, depthWrite: false, toneMapped: false });
  }

  private fade(mesh: THREE.Mesh, k: number, from = 1) {
    (mesh.material as THREE.MeshBasicMaterial).opacity = from * (1 - k);
  }

  private wordTexture(text: string) {
    const known = this.words.get(text);
    if (known) return known;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 96;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.font = '900 64px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 10;
    g.strokeStyle = '#2f363c';
    g.strokeText(text, 128, 50);
    g.fillStyle = '#f2d24b';
    g.fillText(text, 128, 50);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; // painted in sRGB: without it the word reads paler than painted
    this.words.set(text, t);
    return t;
  }
}

// ---------- input: keys, mouse buttons and the touch pad become one intent ----------
export const Button = {
  HIT: 'hit',
  SPECIAL: 'special',
  JUMP: 'jump',
  DODGE: 'dodge',
} as const;
export type Button = (typeof Button)[keyof typeof Button];

/** The touch pad's elements, by id: the stick's area, its base and knob, and a button for each of `Button`. */
export interface PadIds {
  stick: string;
  base: string;
  knob: string;
  buttons: Record<Button, string>;
}

/**
 * Turns the keys (`keys`: a key's code to its button), the mouse's left and right buttons on `canvas`, and the touch
 * pad into an `Intent`. A press and a release between two steps both count: the edges stay until `clearEdges`.
 */
export class Pad {
  /** key codes and buttons held now */
  readonly held = new Set<string>();
  /** the stick, −1 to 1 on each axis, y down */
  readonly stick = { x: 0, y: 0 };
  private readonly edges = {
    hitPressed: false,
    hitReleased: false,
    specialPressed: false,
    specialReleased: false,
    jump: false,
    dodge: false,
  };
  private stickId: number | null = null;
  private stickX = 0;
  private stickY = 0;

  constructor(
    private readonly keys: Readonly<Record<string, Button>>,
    canvas: HTMLElement,
    ids: PadIds,
    private readonly sound: Sound,
  ) {
    addEventListener('keydown', e => {
      if (e.repeat) return;
      const b = this.keys[e.code];
      if (b) {
        this.press(b, true);
        e.preventDefault();
      }
      this.held.add(e.code);
    });
    addEventListener('keyup', e => {
      const b = this.keys[e.code];
      if (b) this.press(b, false);
      this.held.delete(e.code);
    });
    addEventListener('blur', () => {
      for (const b of [Button.HIT, Button.SPECIAL]) if (this.held.has(b)) this.press(b, false);
      this.held.clear();
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    // the mouse's buttons from `buttons`, on every event: a second button pressed while the first is held comes as a
    // pointermove, not a pointerdown, and only the last let go fires pointerup (Floppy's drag, then spin, needs both)
    let wasOnCanvas = false;
    const mouse = (e: PointerEvent, onCanvas: boolean) => {
      if (e.pointerType !== 'mouse') return;
      if (e.type === 'pointerdown') wasOnCanvas = onCanvas;
      if (!wasOnCanvas) return; // a click on the panel isn't a hit
      this.press(Button.HIT, (e.buttons & 1) !== 0);
      this.press(Button.SPECIAL, (e.buttons & 2) !== 0);
      if (!e.buttons) wasOnCanvas = false;
    };
    canvas.addEventListener('pointerdown', e => mouse(e, true));
    addEventListener('pointerdown', e => {
      if (e.target !== canvas) mouse(e, false);
    });
    addEventListener('pointermove', e => mouse(e, true));
    addEventListener('pointerup', e => mouse(e, true));

    const stickEl = document.getElementById(ids.stick) as HTMLElement;
    const baseEl = document.getElementById(ids.base) as HTMLElement;
    const knobEl = document.getElementById(ids.knob) as HTMLElement;
    stickEl.addEventListener('pointerdown', e => {
      this.stickId = e.pointerId;
      this.stickX = e.clientX;
      this.stickY = e.clientY;
      baseEl.style.display = 'block';
      baseEl.style.left = `${e.clientX}px`;
      baseEl.style.top = `${e.clientY - stickEl.getBoundingClientRect().top}px`;
      stickEl.setPointerCapture(e.pointerId);
      this.sound.wake();
    });
    stickEl.addEventListener('pointermove', e => {
      if (e.pointerId !== this.stickId) return;
      const dx = e.clientX - this.stickX;
      const dy = e.clientY - this.stickY;
      const d = Math.hypot(dx, dy);
      const k = Math.min(1, d / 45) / (d || 1);
      this.stick.x = dx * k;
      this.stick.y = dy * k;
      knobEl.style.transform = `translate(${this.stick.x * 35}px, ${this.stick.y * 35}px)`;
    });
    const endStick = (e: PointerEvent) => {
      if (e.pointerId !== this.stickId) return;
      this.stickId = null;
      this.stick.x = this.stick.y = 0;
      baseEl.style.display = 'none';
      knobEl.style.transform = '';
    };
    stickEl.addEventListener('pointerup', endStick);
    stickEl.addEventListener('pointercancel', endStick);
    for (const [b, id] of Object.entries(ids.buttons) as [Button, string][]) {
      const el = document.getElementById(id) as HTMLElement;
      el.addEventListener('pointerdown', e => {
        el.setPointerCapture(e.pointerId);
        this.press(b, true);
      });
      const up = () => this.press(b, false);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    }
  }

  press(b: Button, down: boolean) {
    if (down) this.sound.wake();
    if (b === Button.HIT || b === Button.SPECIAL) {
      if (down === this.held.has(b)) return;
      const e = this.edges;
      if (b === Button.HIT) e[down ? 'hitPressed' : 'hitReleased'] = true;
      else e[down ? 'specialPressed' : 'specialReleased'] = true;
    } else if (down) this.edges[b] = true;
    if (down) this.held.add(b);
    else this.held.delete(b);
  }

  /** The move along the ground, turned by `yaw` (the camera's heading, rad), and the buttons. */
  intent(yaw: number): Intent {
    const h = this.held;
    let fwd = (h.has('KeyW') || h.has('ArrowUp') ? 1 : 0) - (h.has('KeyS') || h.has('ArrowDown') ? 1 : 0);
    let right = (h.has('KeyD') || h.has('ArrowRight') ? 1 : 0) - (h.has('KeyA') || h.has('ArrowLeft') ? 1 : 0);
    if (this.stick.x || this.stick.y) {
      fwd = -this.stick.y;
      right = this.stick.x;
    }
    const fx = Math.sin(yaw);
    const fz = -Math.cos(yaw);
    let mx = fx * fwd - fz * right;
    let mz = fz * fwd + fx * right;
    const m = Math.hypot(mx, mz);
    if (m > 1) {
      mx /= m;
      mz /= m;
    }
    const e = this.edges;
    return {
      mx,
      mz,
      jump: e.jump,
      dodge: e.dodge,
      hitHeld: h.has(Button.HIT),
      hitPressed: e.hitPressed,
      hitReleased: e.hitReleased,
      specialHeld: h.has(Button.SPECIAL),
      specialPressed: e.specialPressed,
      specialReleased: e.specialReleased,
    };
  }

  clearEdges() {
    const e = this.edges;
    e.hitPressed = e.hitReleased = e.specialPressed = e.specialReleased = e.jump = e.dodge = false;
  }
}
