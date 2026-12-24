import { Matrix3, Vector3 } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { equatorialToHorizonVector, raDecToVector3 } from "../src/common/SkyCoordinates.js";
import { SkyProjection } from "../src/common/SkyProjection.js";
import { frameMatrixForBlend } from "../src/common/skyMorph.js";

const NCP = new Vector3(0, 0, 1);
const LST_HOURS = [0, 6, 11.9, 12.1, 18];

describe("frameMatrixForBlend", () => {
  it("is the identity at blend 0", () => {
    for (const lst of LST_HOURS) {
      expect(frameMatrixForBlend(0, 40, lst).equalsEpsilon(Matrix3.identity(), 1e-9)).toBe(true);
    }
  });

  it.each([40, -40, 0])("keeps the pole fixed on screen as time runs at blend 1 (latitude %s)", (latitude) => {
    const projection = new SkyProjection({ elevation: -0.35 });
    const poleAt = (lst: number) => {
      projection.frameMatrixProperty.value = frameMatrixForBlend(1, latitude, lst);
      return projection.project(NCP);
    };
    const reference = poleAt(0);
    for (const lst of LST_HOURS) {
      expect(poleAt(lst).distance(reference)).toBeCloseTo(0, 6);
    }
  });

  it.each([40, -40, 90, -90])(
    "is the full horizon frame (south, east, zenith) at blend 1 (latitude %s)",
    (latitude) => {
      for (const lst of LST_HOURS) {
        const drawn = frameMatrixForBlend(1, latitude, lst).timesVector3(raDecToVector3(7, 25));
        const { x: north, y: east, z: up } = equatorialToHorizonVector(7, 25, latitude, lst);
        expect(drawn.distance(new Vector3(-north, east, up))).toBeCloseTo(0, 9);
      }
    },
  );
});
