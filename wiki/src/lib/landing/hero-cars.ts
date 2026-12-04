// The marketing page's hero lineup: three of the game's cars standing in a row on the road's dark ground, each turning slowly.
// They are the game's models, as the game draws them, loaded from the game (its media/ next to the page). Browser only:
// import it on demand, from an attachment (HeroCars.svelte), so the page and its three.js aren't in the first download.
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VEHICLES } from '#game/render/vehicle-registry';
import { GAME_URL } from '#lib/site';
import { addGameLights, Stage } from '#lib/game-look';

const SPACING_M = 5.6; // from one car's middle to the next: a turning car's length (4.8 m) clears its neighbour
const HALF_SPAN_M = 8.4; // half the width the frame keeps: the three cars and their sides
const HALF_HEIGHT_M = 2.8; // half the height it keeps in frame: a car's roof and the ground under it, with room above
const TURN_RAD_S = 0.2; // how fast they turn, so you see each from all sides
const FOV = 28;
const LINEUP = ['volvo240', 'xc70-police', 'duett-epa'] as const;

/** Starts the lineup in `host` and returns what stops it. The models load in the background; the scene shows as they arrive. */
export function startHeroCars(host: HTMLElement): () => void {
  const stage = new Stage(host, { fov: FOV, near: 0.5, far: 200 });
  const { scene, camera, controls } = stage;
  addGameLights(scene, { x: 0, y: 0, z: 0 }, 14);

  // the road under them: a see-through plane that only takes their shadows, so the hero's own dark ground shows through
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.ShadowMaterial({ opacity: 0.35 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // one group per car, so each turns about its own middle
  const turntables: THREE.Group[] = [];
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  LINEUP.forEach((id, i) => {
    const def = VEHICLES.find(v => v.id === id);
    if (!def) return;
    const table = new THREE.Group();
    table.position.x = (i - 1) * SPACING_M;
    scene.add(table);
    turntables.push(table);
    // the registry's paths are the game's (media/vehicles/…), served from the game's folder beside the page
    loader.loadAsync(GAME_URL + def.url).then(
      gltf => {
        const car = gltf.scene;
        car.traverse(o => {
          if (!(o instanceof THREE.Mesh)) return;
          o.castShadow = !stage.coarse; // as the game's: none cast on a phone
          o.receiveShadow = true;
        });
        table.add(car);
      },
      err => console.warn(`Wiki: the hero's ${id} didn't load`, err),
    );
  });

  // the camera looks level-ish from a fixed angle, and backs off until the lineup fits the window across and up and down,
  // whichever needs more room (the ResizeObserver calls this on every size change, the first time too)
  const ANGLE = THREE.MathUtils.degToRad(75); // from straight up: the lineup seen nearly level
  const TARGET_Y_M = 1.0; // above the cars' middle, so they sit low in the band, under the hero's hint
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.minPolarAngle = controls.maxPolarAngle = ANGLE;
  controls.target.set(0, TARGET_Y_M, 0);
  stage.resized = (width, height) => {
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const distance = Math.max(HALF_SPAN_M / (tan * (width / height)), HALF_HEIGHT_M / tan);
    camera.position.set(0, TARGET_Y_M + distance * Math.cos(ANGLE), distance * Math.sin(ANGLE));
    controls.update();
  };

  // a touch screen: the page scrolls past the lineup as anywhere else, and the cars stand still
  if (stage.coarse) {
    controls.enabled = false;
    stage.renderer.domElement.style.touchAction = 'pan-y';
  }

  stage.frame = dt => {
    if (stage.still) return;
    for (const table of turntables) table.rotation.y += TURN_RAD_S * dt;
  };
  stage.start();

  return () => {
    stage.dispose();
    ground.geometry.dispose();
    (ground.material as THREE.Material).dispose();
  };
}
