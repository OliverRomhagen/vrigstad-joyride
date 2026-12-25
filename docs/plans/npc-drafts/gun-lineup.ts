// Every modelled gun in a row, as the game builds it (gun-models.ts), seen from its right and its left: a sheet to
// compare a look on. Lit softly as the game's daylight, with the game's own materials, less its screen ink.
// Nothing here is in the game.
import * as THREE from 'three';
import { GunsInHand, MODELLED_WEAPONS } from '/src/game/render/gun-models';

const COLUMNS = 4;
const CELL_W_M = 1.3;
const CELL_H_M = 0.62;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#cfc6b4');
scene.add(new THREE.HemisphereLight('#fff4e0', '#5d5548', 1.6));
const sun = new THREE.DirectionalLight('#fff1d6', 2.2);
sun.position.set(2, 4, 5);
scene.add(sun);

const guns = new GunsInHand(false),
  labels: { text: string; at: THREE.Vector3 }[] = [];
const sides = [
  { name: 'right side', turn: -Math.PI / 2 },
  { name: 'left side', turn: Math.PI / 2 },
];
const rows = Math.ceil(MODELLED_WEAPONS.length / COLUMNS);
MODELLED_WEAPONS.forEach((weapon, i) => {
  sides.forEach((side, s) => {
    const look = guns.look(weapon);
    if (!look) return;
    const model = s === 0 ? look.model : look.model.clone();
    // the hand's frame (barrel down -y, top towards -z) stood up: barrel along x, top up, one side to the camera
    const holder = new THREE.Group();
    model.rotation.set(Math.PI / 2, 0, 0);
    holder.add(model);
    holder.rotation.y = side.turn;
    const box = new THREE.Box3().setFromObject(holder),
      centre = box.getCenter(new THREE.Vector3()),
      size = box.getSize(new THREE.Vector3()),
      fit = Math.min(1, (CELL_W_M * 0.86) / Math.max(size.x, size.z), (CELL_H_M * 0.7) / size.y),
      col = i % COLUMNS,
      row = Math.floor(i / COLUMNS) + s * rows,
      at = new THREE.Vector3((col - (COLUMNS - 1) / 2) * CELL_W_M, -(row - (rows * 2 - 1) / 2) * CELL_H_M, 0);
    holder.scale.setScalar(fit);
    holder.position.copy(at).sub(centre.multiplyScalar(fit));
    scene.add(holder);
    labels.push({ text: `${weapon} · ${side.name}${fit < 1 ? ` · ×${fit.toFixed(2)}` : ''}`, at: at.clone() });
  });
});

const halfW = (COLUMNS * CELL_W_M) / 2,
  halfH = rows * CELL_H_M,
  camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 20);
camera.position.set(0, 0, 8);

const tags = labels.map(l => {
  const tag = document.createElement('div');
  tag.className = 'tag';
  tag.textContent = l.text;
  document.body.append(tag);
  return { tag, at: l.at };
});

function resize() {
  const w = innerWidth,
    h = innerHeight,
    aspect = w / h,
    want = halfW / halfH;
  if (aspect > want) {
    camera.left = -halfH * aspect;
    camera.right = halfH * aspect;
    camera.top = halfH;
    camera.bottom = -halfH;
  } else {
    camera.left = -halfW;
    camera.right = halfW;
    camera.top = halfW / aspect;
    camera.bottom = -halfW / aspect;
  }
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  renderer.render(scene, camera);
  for (const { tag, at } of tags) {
    const p = at
      .clone()
      .add(new THREE.Vector3(0, -CELL_H_M * 0.42, 0))
      .project(camera);
    tag.style.left = `${((p.x + 1) / 2) * w}px`;
    tag.style.top = `${((1 - p.y) / 2) * h}px`;
  }
}
addEventListener('resize', resize);
resize();
document.body.dataset.ready = 'true';
