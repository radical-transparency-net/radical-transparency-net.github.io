import type { HexMapSpec } from '../../cartography/types';
import { linkRegistry, type LinkRefId } from './linkRegistry';
import { overviewMapSpec } from './maps/overview';
import { profileSubjectsMapSpec } from './maps/profileSubjects';
import { patternMapSpecs } from './maps/patterns';

export { linkRegistry, type LinkRefId };
export { overviewMapSpec, profileSubjectsMapSpec, patternMapSpecs };

export const ALL_HEX_MAP_IDS = [
  overviewMapSpec.id,
  profileSubjectsMapSpec.id,
  patternMapSpecs['rt-p01'].id,
  patternMapSpecs['rt-p02'].id,
  patternMapSpecs['rt-p03'].id,
  patternMapSpecs['rt-p04'].id,
  patternMapSpecs['rt-p05'].id,
  patternMapSpecs['rt-p06'].id,
  patternMapSpecs['rt-p07'].id,
  patternMapSpecs['rt-p08'].id,
  patternMapSpecs['rt-p09'].id,
] as const;

export const hexMapsById: Record<string, HexMapSpec<LinkRefId>> = {
  [overviewMapSpec.id]: overviewMapSpec,
  [profileSubjectsMapSpec.id]: profileSubjectsMapSpec,
  ...Object.fromEntries(Object.values(patternMapSpecs).map((spec) => [spec.id, spec])),
};

const hasOwn = (obj: object, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(obj, key);

/** Resolve a declarative hex-lace map spec by canonical map ID or pattern slug (e.g. 'rt-p01'). */
export function getHexMapById(id: string): HexMapSpec<LinkRefId> | undefined {
  const normalized = id.trim().toLowerCase();
  if (hasOwn(hexMapsById, normalized)) {
    return hexMapsById[normalized];
  }
  if (hasOwn(patternMapSpecs, normalized)) {
    return patternMapSpecs[normalized];
  }
  return undefined;
}
