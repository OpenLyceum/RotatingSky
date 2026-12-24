/**
 * skyMorph.ts
 *
 * Builds the reference-frame rotation that morphs the Celestial Sphere view
 * between the equatorial orientation (blend 0, NCP up) and the horizon
 * orientation (blend 1, zenith up). At blend 1 the frame is the full
 * equatorial → horizon rotation, so north stays put and the stars turn around
 * the pole as sidereal time advances.
 */

import { Matrix3 } from "scenerystack/dot";
import { degToRad, HOURS_PER_DAY, hoursToRadians, normalizeHours } from "./SkyCoordinates.js";

/**
 * Frame matrix for the morph. Blend 0 is the identity (+Z = NCP, +X = RA 0h);
 * blend 1 puts the zenith on +Z, south on +X and east on +Y (right-handed).
 *
 * The rotation is a spin about the NCP by the sidereal time, then a tilt by the
 * co-latitude, each scaled by `blend`. The spin takes the short way round, so a
 * partial blend jumps as sidereal time passes 12h; both end points are continuous.
 */
export const frameMatrixForBlend = (blend: number, latitudeDeg: number, lstHours: number): Matrix3 => {
  const lst = normalizeHours(lstHours);
  const signedLst = lst > HOURS_PER_DAY / 2 ? lst - HOURS_PER_DAY : lst;
  const spin = Matrix3.rotationZ(-blend * hoursToRadians(signedLst));
  const tilt = Matrix3.rotationY(-blend * degToRad(90 - latitudeDeg));
  return tilt.timesMatrix(spin);
};
