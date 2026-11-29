// The town trees' and bank greenery's colours (#250 §8.2): restrained late-summer greens for the "Warm Nostalgia +
// Dusty Late Summer" look (#225). Pure: sRGB hex, which each page converts as its materials take colour. One set of
// tokens, so a season (#114) or the map's theme can recolour every crown without touching placements or geometry.
export const VegetationColour = {
  /** a broad crown's inner and lower parts */
  CROWN_DEEP: 'crown-deep',
  /** a dense crown */
  CROWN_SUMMER: 'crown-summer',
  /** a light tree's crown, and the tops of the others */
  CROWN_LIGHT: 'crown-light',
  /** dry late-summer highlights on the tops */
  CROWN_DUST: 'crown-dust',
  SHRUB: 'shrub',
  BARK: 'bark',
  /** a light tree's paler trunk */
  BARK_LIGHT: 'bark-light',
} as const;
export type VegetationColour = (typeof VegetationColour)[keyof typeof VegetationColour];

export const VEGETATION_PALETTE: Readonly<Record<VegetationColour, number>> = {
  [VegetationColour.CROWN_DEEP]: 0x46633a,
  [VegetationColour.CROWN_SUMMER]: 0x5f8045,
  [VegetationColour.CROWN_LIGHT]: 0x7e9a5a,
  [VegetationColour.CROWN_DUST]: 0x8a9461,
  [VegetationColour.SHRUB]: 0x5e6e3a,
  [VegetationColour.BARK]: 0x5a4a3c,
  [VegetationColour.BARK_LIGHT]: 0x8c8578,
};
