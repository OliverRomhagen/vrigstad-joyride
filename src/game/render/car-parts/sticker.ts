// Bumper stickers (#461): text on the back of the car, projected like a decal (render/paint-decals.ts stickerMeshes).
import { stickerMeshes } from '#game/render/paint-decals';
import { projectedDrawer } from './vinyl';

export const STICKER_DRAWER = projectedDrawer(stickerMeshes);
