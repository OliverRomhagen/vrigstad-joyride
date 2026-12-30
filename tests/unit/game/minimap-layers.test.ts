import { describe, expect, it } from 'vitest';
import { CarMode } from '#game/cars';
import { carLayer, carShown, layersShown, MinimapLayer, placeShown } from '#game/minimap-layers';
import { MapPlaceKind, PlaceKind } from '#game/places';
import { minimapSetting, SETTINGS_KEY, Settings, type SettingsStorage } from '#game/settings.svelte';

function storage(): SettingsStorage & { saved: Map<string, string> } {
  const saved = new Map<string, string>();
  return {
    saved,
    getItem: k => saved.get(k) ?? null,
    setItem: (k, v) => void saved.set(k, v),
    removeItem: k => void saved.delete(k),
  };
}

const allOn = () => layersShown(() => true);

describe('minimap layers', () => {
  it('has a kebab-case id for each layer, and every layer shown by default', () => {
    for (const layer of Object.values(MinimapLayer)) expect(layer.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    const s = new Settings(null);
    expect(layersShown(layer => s.get(minimapSetting(layer)))).toEqual({
      police: true,
      cars: true,
      safehouses: true,
      kiosk: true,
      skroten: true,
      route: true,
      ostkaka: true,
    });
  });

  it('gives each layer a setting of its own, minimap-<layer>, in the Minimap group', () => {
    expect(minimapSetting(MinimapLayer.POLICE).id).toBe('minimap-police');
    expect(minimapSetting(MinimapLayer.OSTKAKA).id).toBe('minimap-ostkaka');
    for (const layer of Object.values(MinimapLayer)) expect(minimapSetting(layer).group.id).toBe('minimap');
  });

  it('saves a layer switched off, and reads it back on the next visit', () => {
    const saved = storage();
    new Settings(saved).set(minimapSetting(MinimapLayer.CARS), false);
    expect(JSON.parse(saved.saved.get(SETTINGS_KEY) ?? '{}').values['minimap-cars']).toBe(false);
    const next = new Settings(saved);
    expect(next.get(minimapSetting(MinimapLayer.CARS))).toBe(false);
    expect(next.get(minimapSetting(MinimapLayer.POLICE))).toBe(true);
  });

  it('takes a layer from the address for the visit, without saving it', () => {
    const saved = storage();
    const s = new Settings(saved, { search: () => '?minimap-route=off', replace: () => {} });
    expect(s.get(minimapSetting(MinimapLayer.ROUTE))).toBe(false);
    expect(saved.saved.size).toBe(0);
  });

  it('puts a police car on the police layer and every other car on the cars layer', () => {
    expect(carLayer(CarMode.POLICE)).toBe(MinimapLayer.POLICE.id);
    for (const mode of Object.values(CarMode))
      if (mode !== CarMode.POLICE) expect(carLayer(mode)).toBe(MinimapLayer.CARS.id);
  });

  it('hides a kind of mark while its layer is off, and only that kind', () => {
    const shown = allOn();
    expect(carShown(shown, CarMode.POLICE)).toBe(true);
    shown[MinimapLayer.POLICE.id] = false;
    expect(carShown(shown, CarMode.POLICE)).toBe(false);
    expect(carShown(shown, CarMode.PARKED)).toBe(true);
    shown[MinimapLayer.SAFEHOUSES.id] = false;
    expect(placeShown(shown, PlaceKind.SAFE)).toBe(false);
    expect(placeShown(shown, PlaceKind.KIOSK)).toBe(true);
    expect(placeShown(shown, PlaceKind.SKROT)).toBe(true);
  });

  it('always draws a name alone, which has no layer', () => {
    const shown = layersShown(() => false);
    expect(placeShown(shown, MapPlaceKind.NAME_ONLY)).toBe(true);
    expect(placeShown(shown, PlaceKind.KIOSK)).toBe(false);
  });
});
