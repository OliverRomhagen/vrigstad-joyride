// What the minimap shows, a layer per kind of mark (the police, the other cars, each kind of place, the route, the
// ostkaka), each on or off as the player chooses with the Map layers button by the minimap (or O), or in the pause menu's
// settings (settings.svelte.ts makes a switch for each). The HUD draws a kind only while its layer is on. A new layer
// is one entry here, its icon in ui/MinimapLayersButton.svelte, and its draw call in hud.ts behind `shown[layer.id]`.

import { CarMode } from './cars';
import { MapPlaceKind, PlaceKind } from './places';

interface MinimapLayerDef {
  /** As people type and read it: kebab-case. Its setting is `minimap-<id>`. */
  readonly id: string;
  readonly label: string;
  /** One line on what the layer marks, under its switch in the pause menu. */
  readonly help: string;
  readonly shownByDefault: boolean;
}

/** Every layer, in the order the button's list and the menu show them. */
export const MinimapLayer = {
  POLICE: {
    id: 'police',
    label: 'Police',
    help: 'Police cars, as large squares that blink with their lights.',
    shownByDefault: true,
  },
  CARS: { id: 'cars', label: 'Cars', help: 'Every other car, as a small white square.', shownByDefault: true },
  SAFEHOUSES: {
    id: 'safehouses',
    label: 'Safehouses',
    help: 'The green houses where you lie low, kept on the rim when they are further away.',
    shownByDefault: true,
  },
  KIOSK: { id: 'kiosk', label: 'Kiosk', help: 'The kiosk on Torget, a yellow dot.', shownByDefault: true },
  SKROTEN: {
    id: 'skroten',
    label: 'Skroten',
    help: 'The scrapyard that buys cars, an orange square kept on the rim.',
    shownByDefault: true,
  },
  ROUTE: {
    id: 'route',
    label: 'Route',
    help: 'The dashed way along the roads to the spot you set on the map. The spot itself always shows.',
    shownByDefault: true,
  },
  OSTKAKA: {
    id: 'ostkaka',
    label: 'Ostkaka',
    help: 'Ostkaka lying about the village, a cream slice of cake with a green top.',
    shownByDefault: true,
  },
} as const satisfies Record<string, MinimapLayerDef>;
export type MinimapLayer = (typeof MinimapLayer)[keyof typeof MinimapLayer];
export type MinimapLayerId = MinimapLayer['id'];

/** Which layers are on, by layer id: what the HUD reads each frame. */
export type LayersShown = Record<MinimapLayerId, boolean>;

/** Which layers are on, as `isOn` says for each. */
export const layersShown = (isOn: (layer: MinimapLayer) => boolean): LayersShown =>
  Object.fromEntries(Object.values(MinimapLayer).map(layer => [layer.id, isOn(layer)])) as LayersShown;

/** The layer a car's square belongs to: the police's, or every other car's. */
export const carLayer = (mode: CarMode): MinimapLayerId =>
  mode === CarMode.POLICE ? MinimapLayer.POLICE.id : MinimapLayer.CARS.id;

/** The layer each kind of place's mark belongs to: a new kind of place fails the typecheck here until it has one. */
const PLACE_LAYER: Record<PlaceKind, MinimapLayerId> = {
  [PlaceKind.SAFE]: MinimapLayer.SAFEHOUSES.id,
  [PlaceKind.KIOSK]: MinimapLayer.KIOSK.id,
  [PlaceKind.SKROT]: MinimapLayer.SKROTEN.id,
};

/** Whether the minimap draws a car in this mode, with these layers on. */
export const carShown = (shown: Readonly<LayersShown>, mode: CarMode) => shown[carLayer(mode)];

/** Whether the minimap draws a place of this kind, with these layers on. A name alone (Slättsjöbadet's, places.ts
 * `onMaps`) has no layer of its own: it always shows. */
export const placeShown = (shown: Readonly<LayersShown>, kind: MapPlaceKind) =>
  kind === MapPlaceKind.NAME_ONLY || shown[PLACE_LAYER[kind]];
