import * as THREE from 'three';
import { LIT_SHOP_SHARE } from '#game/window-lights';
import { SHOP_MARGIN_M, type Shopfront } from '#world/signage';
import { col } from '#world/three-legacy';
import { HOUSE_PLINTH } from './house-meshes';
import type { LitWindows } from './lit-windows';
import { WINDOW_GLASS } from './window-frames';
import type { WindowSpill } from './window-spill';

// A shop's glazed front (#1342), planned by world/signage.ts `planShopfronts`: glass over the ground floor's painted
// windows on the street wall, in a dark frame, with the entrance and a step in front of it. One mesh for the village, in
// vertex colours, like the signs.

/** the glass stands this far off the wall (m): past the painted windows' skin (0.04), which it covers */
const GLASS_OUT_M = 0.06;
/** the light behind the glass at night is drawn this far off the wall (m): over the glass, behind the frame's bars */
const LIT_OUT_M = 0.07;
/** its light on the ground is cut into cones from no more glass than this (m), so a long shop's follows the ground along it */
const SPILL_MAX_W_M = 6;
/** the frame's bars stand this far off the wall (m), over the glass */
const FRAME_OUT_M = 0.09;
const FRAME_COLOUR = '#b4b8b5'; // pale aluminium, so the bars read against the dark glass
const FRAME_W_M = 0.08;
/** the panel under the glass, a shop window's kick plate (m) */
const KICK_M = 0.3;
const HEADER_M = 0.12;
/** glass is split into bays no wider than this (m) */
const BAY_MAX_M = 2.4;
/** the step in front of the entrance: how far it stands out and how much wider than the door (m), as a house's stoop */
const STEP_OUT_M = 0.5,
  STEP_MARGIN_M = 0.3,
  STEP_DROP_M = 0.15,
  STEP_SINK_M = 0.05;

type Pt = [number, number, number];

/** Where the posts of a shopfront stand along its wall (m), from one end to the other: the ends, the bays' and the entrance's. */
function postsOf(f: Shopfront) {
  const doorLeft = f.entranceAt - f.entranceW / 2,
    doorRight = f.entranceAt + f.entranceW / 2,
    side = (s0: number, s1: number) => {
      const bays = Math.max(1, Math.ceil((s1 - s0) / BAY_MAX_M));
      return Array.from({ length: bays - 1 }, (_, k) => s0 + ((s1 - s0) * (k + 1)) / bays);
    };
  return {
    left: [SHOP_MARGIN_M, ...side(SHOP_MARGIN_M, doorLeft), doorLeft - FRAME_W_M / 2],
    right: [doorRight + FRAME_W_M / 2, ...side(doorRight, f.len - SHOP_MARGIN_M), f.len - SHOP_MARGIN_M],
  };
}

/**
 * The shopfronts as one mesh: glass, frame and entrance on each, and the step. Null when there are none; it hands back
 * what frees the geometry and the material. `heightAt` is the ground's, for the foot of each step.
 */
export function addShopfronts(
  scene: THREE.Scene,
  fronts: readonly Shopfront[],
  heightAt: (x: number, z: number) => number,
) {
  if (!fronts.length) return null;
  const position: number[] = [],
    normal: number[] = [],
    colour: number[] = [],
    glass = col(WINDOW_GLASS),
    frame = col(FRAME_COLOUR),
    step = col(HOUSE_PLINTH);
  // a quad facing `n`: its corners in any order round it, wound to face that way
  const quad = (c: THREE.Color, n: Pt, a: Pt, b: Pt, d: Pt, e: Pt) => {
    const cross = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]),
      cross2 = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]),
      cross3 = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]),
      faces = cross * n[0] + cross2 * n[1] + cross3 * n[2] >= 0,
      q = [a, b, d, e];
    for (const i of faces ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
      position.push(...q[i]);
      normal.push(...n);
      colour.push(c.r, c.g, c.b);
    }
  };
  for (const f of fronts) {
    const at = (s: number, k: number, y: number): Pt => [f.ax + f.ux * s + f.nx * k, y, f.az + f.uz * s + f.nz * k],
      out: Pt = [f.nx, 0, f.nz],
      // a flat piece on the wall plane between two distances along it and two heights
      panel = (c: THREE.Color, k: number, s0: number, s1: number, y0: number, y1: number) =>
        quad(c, out, at(s0, k, y0), at(s1, k, y0), at(s1, k, y1), at(s0, k, y1)),
      doorLeft = f.entranceAt - f.entranceW / 2,
      doorRight = f.entranceAt + f.entranceW / 2,
      left0 = SHOP_MARGIN_M,
      right1 = f.len - SHOP_MARGIN_M;
    // glass in one pane across the whole front, over the painted windows, and the entrance's door in it
    panel(glass, GLASS_OUT_M, left0, right1, f.y0, f.y1);
    // the kick plates, the header over everything and the posts: at the ends, beside the entrance and between the bays
    for (const [s0, s1] of [
      [left0, doorLeft],
      [doorRight, right1],
    ])
      panel(frame, FRAME_OUT_M, s0, s1, f.y0, f.y0 + KICK_M);
    panel(frame, FRAME_OUT_M, left0, right1, f.y1 - HEADER_M, f.y1);
    panel(
      frame,
      FRAME_OUT_M,
      doorLeft - FRAME_W_M,
      doorRight + FRAME_W_M,
      f.y0 + f.entranceH,
      f.y0 + f.entranceH + HEADER_M,
    );
    const { left, right } = postsOf(f);
    for (const s of [...left, ...right])
      panel(frame, FRAME_OUT_M, Math.max(left0, s - FRAME_W_M / 2), Math.min(right1, s + FRAME_W_M / 2), f.y0, f.y1);
    // a double door has its meeting stile down the middle
    if (f.doubleEntrance)
      panel(frame, FRAME_OUT_M, f.entranceAt - FRAME_W_M / 4, f.entranceAt + FRAME_W_M / 4, f.y0, f.y0 + f.entranceH);
    // the step: its top at the entrance's sill, down to the ground in front of it
    const s0 = doorLeft - STEP_MARGIN_M,
      s1 = doorRight + STEP_MARGIN_M,
      [sx, , sz] = at(f.entranceAt, STEP_OUT_M, 0),
      low = Math.min(heightAt(sx, sz), f.y0 - STEP_DROP_M) - STEP_SINK_M;
    quad(
      step,
      [0, 1, 0],
      at(s0, FRAME_OUT_M, f.y0),
      at(s1, FRAME_OUT_M, f.y0),
      at(s1, STEP_OUT_M, f.y0),
      at(s0, STEP_OUT_M, f.y0),
    );
    panel(step, STEP_OUT_M, s0, s1, low, f.y0);
    for (const [s, n] of [
      [s0, -1],
      [s1, 1],
    ] as const)
      quad(
        step,
        [n * f.ux, 0, n * f.uz],
        at(s, FRAME_OUT_M, low),
        at(s, STEP_OUT_M, low),
        at(s, STEP_OUT_M, f.y0),
        at(s, FRAME_OUT_M, f.y0),
      );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return {
    mesh,
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * The light behind each shop's glass at night, and what it throws on the ground outside (#1660), added to the houses' own lit
 * windows: a shop is lit or dark as a whole, rolled from where its front starts, and a lit one stays on all night. Only the glass between the frame's bars is
 * lit: a pane over the whole front would show on top of the bars at a flat angle. Called before the houses are built,
 * which make the panes' mesh.
 */
export function lightShopfronts(
  fronts: readonly Shopfront[],
  litWindows: Pick<LitWindows, 'add'>,
  windowSpill: Pick<WindowSpill, 'add'>,
) {
  for (const f of fronts) {
    const corner = { x: f.ax, z: f.az }, // what the shop's roll hashes
      pane = (s0: number, s1: number, y0: number, y1: number) => {
        if (s1 <= s0 || y1 <= y0) return;
        const s = (s0 + s1) / 2,
          x = f.ax + f.ux * s + f.nx * LIT_OUT_M,
          z = f.az + f.uz * s + f.nz * LIT_OUT_M;
        litWindows.add(x, (y0 + y1) / 2, z, f.ux, f.uz, (s1 - s0) / 2, (y1 - y0) / 2, corner, 0, LIT_SHOP_SHARE, true);
      },
      { left, right } = postsOf(f),
      doorLeft = f.entranceAt - f.entranceW / 2,
      doorRight = f.entranceAt + f.entranceW / 2,
      top = f.y1 - HEADER_M,
      doorTop = f.y0 + f.entranceH;
    for (const posts of [left, right])
      for (let i = 1; i < posts.length; i++)
        pane(posts[i - 1] + FRAME_W_M / 2, posts[i] - FRAME_W_M / 2, f.y0 + KICK_M, top);
    // the entrance, in two leaves round its stile when it is double, and the glass over it
    const stile = f.doubleEntrance ? FRAME_W_M / 4 : 0;
    pane(doorLeft, f.entranceAt - stile, f.y0, Math.min(doorTop, top));
    pane(f.entranceAt + stile, doorRight, f.y0, Math.min(doorTop, top));
    pane(doorLeft, doorRight, doorTop + HEADER_M, top);
    const glassW = f.len - 2 * SHOP_MARGIN_M,
      cones = Math.ceil(glassW / SPILL_MAX_W_M),
      coneW = glassW / cones;
    for (let i = 0; i < cones; i++) {
      const s = SHOP_MARGIN_M + (i + 0.5) * coneW;
      windowSpill.add(f.ax + f.ux * s, f.az + f.uz * s, f.nx, f.nz, f.ux, f.uz, coneW, corner, 0, LIT_SHOP_SHARE, true);
    }
  }
}
