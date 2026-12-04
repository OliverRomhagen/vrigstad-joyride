// The hero's chase, as the game plays it: the Volvo you borrowed stands in its lane, and one police car comes up behind it
// for each wanted star (the game sends one car per star). The wanted stars on the hero drive it. The game's models, as the
// game draws them, loaded from the game's media. Browser only: import it on demand, from an attachment (HeroCars.svelte).
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VEHICLES } from '#game/render/vehicle-registry';
import { addGameLights, Stage } from '#lib/game-look';
import { GAME_URL } from '#lib/site';

const MAX_STARS = 3;
const SPACING_M = 5.2; // from one car's middle to the next behind it: a car is 4.8 m long, so a gap of 0.4 m stays between them
const TARGET_X_M = -6; // the middle of the frame: puts the Volvo right of centre, with the road ahead of it
const HALF_SPAN_M = 10.5; // half the width the frame keeps: the furthest police car and the Volvo's nose
const HALF_HEIGHT_M = 2.8; // half the height it keeps in frame: a car's roof and the ground under it, with room above
const TARGET_Y_M = 1.0; // above the cars' middle, so they sit low in the band, under the hero's hint
const ARRIVE_RATE = 2.5; // how fast a police car drives into its place: the share of the gap closed each second
const AWAY_M = 15; // a police car not wanted drives this far back, out of the frame, before it stops
const FOV = 28;
const ANGLE = THREE.MathUtils.degToRad(75); // from straight up: the lane seen nearly level, from the side
const FACE_RIGHT = -Math.PI / 2; // the models face -z; this turns them to drive toward +x, to the right of the page

/** The lane: the Volvo, and the police behind it, set by how many stars there are. */
export interface HeroLane {
  setStars(stars: number): void;
  stop(): void;
}

/** Starts the lane in `host` and returns what drives it. The models load in the background; the scene shows as they arrive. */
export function startHeroCars(host: HTMLElement): HeroLane {
  const stage = new Stage(host, { fov: FOV, near: 0.5, far: 200 });
  const { scene, camera, controls } = stage;
  addGameLights(scene, { x: 0, y: 0, z: 0 }, 14);

  // the road under them: a see-through plane that only takes their shadows, so the hero's own dark ground shows through
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.ShadowMaterial({ opacity: 0.35 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // a car on the road: its own group, so it can be placed by x alone
  const place = (model: THREE.Object3D, x: number) => {
    const group = new THREE.Group();
    group.rotation.y = FACE_RIGHT;
    group.position.x = x;
    group.add(model);
    scene.add(group);
    return group;
  };
  const slotX = (i: number) => -i * SPACING_M; // police car i (1 to 3) stands behind the Volvo, at x = 0
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const modelFor = (id: string) => {
    const def = VEHICLES.find(v => v.id === id);
    if (!def) throw new Error(`no vehicle ${id} in the registry`);
    // the registry's paths are the game's (media/vehicles/…), served from the game's folder beside the page
    return loader.loadAsync(GAME_URL + def.url).then(gltf => {
      gltf.scene.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return;
        o.castShadow = !stage.coarse; // as the game's: none cast on a phone
        o.receiveShadow = true;
      });
      return gltf.scene;
    });
  };

  // the cars the lane draws, and how many police cars are wanted now
  let stars = 0;
  const police: { group: THREE.Group; i: number }[] = [];
  const goalX = (i: number) => (stars >= i ? slotX(i) : slotX(i) - AWAY_M);

  modelFor('volvo240').then(model => place(model, 0), err => console.warn("Wiki: the hero's Volvo didn't load", err));
  modelFor('xc70-police').then(
    model => {
      for (let i = 1; i <= MAX_STARS; i++) {
        // a police car starts out of the frame, where it drives in from when a star comes
        police.push({ group: place(model.clone(true), goalX(i) - AWAY_M), i });
      }
    },
    err => console.warn("Wiki: the hero's police car didn't load", err),
  );

  // the camera looks level-ish from the side, and backs off until the lane fits the window across and up and down,
  // whichever needs more room (the ResizeObserver calls this on every size change, the first time too)
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.minPolarAngle = controls.maxPolarAngle = ANGLE;
  controls.target.set(TARGET_X_M, TARGET_Y_M, 0);
  stage.resized = (width, height) => {
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const distance = Math.max(HALF_SPAN_M / (tan * (width / height)), HALF_HEIGHT_M / tan);
    camera.position.set(TARGET_X_M, TARGET_Y_M + distance * Math.cos(ANGLE), distance * Math.sin(ANGLE));
    controls.update();
  };

  // a touch screen: the page scrolls past the lane as anywhere else, and the cars don't take drags
  if (stage.coarse) {
    controls.enabled = false;
    stage.renderer.domElement.style.touchAction = 'pan-y';
  }

  stage.frame = dt => {
    for (const car of police) {
      const goal = goalX(car.i);
      // driving in or out: eases toward its place; a visitor who asked for less motion sees it in place at once
      car.group.position.x = stage.still
        ? goal
        : car.group.position.x + (goal - car.group.position.x) * Math.min(1, ARRIVE_RATE * dt);
    }
  };
  stage.start();

  return {
    setStars(next: number) {
      stars = Math.max(0, Math.min(MAX_STARS, Math.round(next)));
    },
    stop() {
      stage.dispose();
      ground.geometry.dispose();
      (ground.material as THREE.Material).dispose();
    },
  };
}
