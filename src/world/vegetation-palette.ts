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
  /** a garden's low spreading shrub, its juniper and its flowering shrub (#145) */
  SHRUB_SAGE: 'shrub-sage',
  SHRUB_JUNIPER: 'shrub-juniper',
  SHRUB_BLOOM: 'shrub-bloom',
  /** the gardens' flowers, one of them a garden: GARDEN_ACCENTS */
  FLOWER_ROSE: 'flower-rose',
  FLOWER_CREAM: 'flower-cream',
  FLOWER_OCHRE: 'flower-ochre',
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
  [VegetationColour.SHRUB_SAGE]: 0x6f8452,
  [VegetationColour.SHRUB_JUNIPER]: 0x4a5f3c,
  [VegetationColour.SHRUB_BLOOM]: 0x5f8045,
  [VegetationColour.FLOWER_ROSE]: 0xb9808a,
  [VegetationColour.FLOWER_CREAM]: 0xe2d6b8,
  [VegetationColour.FLOWER_OCHRE]: 0xc08f45,
  [VegetationColour.BARK]: 0x5a4a3c,
  [VegetationColour.BARK_LIGHT]: 0x8c8578,
};

/** A garden's flowers by its accent: one colour for its flowering shrubs and its beds. No violet, which marks the gateways. */
export const GARDEN_ACCENTS = [
  VegetationColour.FLOWER_ROSE,
  VegetationColour.FLOWER_CREAM,
  VegetationColour.FLOWER_OCHRE,
] as const;
