/**
 * SkyModel.test.ts
 *
 * Unit tests for the shared astronomy model: star add/remove/clear/select,
 * the star cap, sidereal-time stepping (only while playing, wrapping at 24h),
 * trail bookkeeping, and reset-to-preference-default behaviour.
 */

import { BooleanProperty, NumberProperty } from "scenerystack/axon";
import { TimeSpeed } from "scenerystack/scenery-phet";
import { beforeEach, describe, expect, it } from "vitest";
import { CelestialSphereModel } from "../src/celestial-sphere/model/CelestialSphereModel.js";
import { AnimationDuration } from "../src/common/model/AnimationDuration.js";
import { SkyModel } from "../src/common/model/SkyModel.js";
import {
  BIG_DIPPER,
  BIG_DIPPER_EDGES,
  LITTLE_DIPPER_EDGES,
  ORIONS_BELT,
  ORIONS_BELT_EDGES,
} from "../src/common/model/StarPatterns.js";
import { StarTrailMode } from "../src/common/model/StarTrailMode.js";
import { ViewDirection } from "../src/common/model/ViewDirection.js";
import { HorizonSystemModel } from "../src/horizon-system/model/HorizonSystemModel.js";
import { HorizonViewMode } from "../src/horizon-system/model/HorizonViewMode.js";
import { MAX_STARS } from "../src/RotatingSkyConstants.js";

const makeModel = (latitude = 40, longitude = -105): SkyModel =>
  new SkyModel({
    defaultLatitudeProperty: new NumberProperty(latitude),
    defaultLongitudeProperty: new NumberProperty(longitude),
  });

describe("SkyModel location", () => {
  it("seeds latitude/longitude from the provided defaults", () => {
    const model = makeModel(-33.9, 151.2);
    expect(model.latitudeProperty.value).toBeCloseTo(-33.9);
    expect(model.longitudeProperty.value).toBeCloseTo(151.2);
  });

  it("restores the preference defaults on reset", () => {
    const model = makeModel(40, -105);
    model.latitudeProperty.value = 10;
    model.longitudeProperty.value = 20;
    model.reset();
    expect(model.latitudeProperty.value).toBe(40);
    expect(model.longitudeProperty.value).toBe(-105);
  });
});

describe("SkyModel stars", () => {
  let model: SkyModel;
  beforeEach(() => {
    model = makeModel();
  });

  it("adds a star and selects it", () => {
    const star = model.addStar(6, 20);
    expect(star).not.toBeNull();
    expect(model.stars.length).toBe(1);
    expect(model.selectedStarProperty.value).toBe(star);
  });

  it("enforces the maximum star count", () => {
    for (let i = 0; i < MAX_STARS; i++) {
      expect(model.addStar(i % 24, 0)).not.toBeNull();
    }
    expect(model.stars.length).toBe(MAX_STARS);
    expect(model.addStar(1, 1)).toBeNull();
    expect(model.stars.length).toBe(MAX_STARS);
  });

  it("removes a star and clears the selection when it was selected", () => {
    const star = model.addStar(3, 10);
    if (star === null) {
      throw new Error("expected addStar to return a star");
    }
    model.removeStar(star);
    expect(model.stars.length).toBe(0);
    expect(model.selectedStarProperty.value).toBeNull();
  });

  it("removes all stars and clears the selection", () => {
    model.addStar(1, 1);
    model.addStar(2, 2);
    model.removeAllStars();
    expect(model.stars.length).toBe(0);
    expect(model.selectedStarProperty.value).toBeNull();
  });
});

describe("SkyModel star limit", () => {
  it("numbers stars uniquely and restarts after removing all", () => {
    const model = makeModel();
    const first = model.addStar(1, 1);
    model.addStar(2, 2);
    if (first === null) {
      throw new Error("expected a star");
    }
    model.removeStar(first);
    expect(model.addStar(3, 3)?.number).toBe(3);
    model.removeAllStars();
    expect(model.addStar(4, 4)?.number).toBe(1);
  });

  it("reports when no more stars fit", () => {
    const model = makeModel();
    expect(model.canAddStarProperty.value).toBe(true);
    for (let i = 0; i < MAX_STARS; i++) {
      model.addRandomStar();
    }
    expect(model.canAddStarProperty.value).toBe(false);
    model.removeAllStars();
    expect(model.canAddStarProperty.value).toBe(true);
  });

  it("adds a whole pattern or nothing", () => {
    const model = makeModel();
    for (let i = 0; i < MAX_STARS - ORIONS_BELT.length; i++) {
      model.addRandomStar();
    }
    expect(model.addPattern(BIG_DIPPER, BIG_DIPPER_EDGES)).toBe(false);
    expect(model.stars.length).toBe(MAX_STARS - ORIONS_BELT.length);
    expect(model.starPatternGroups.length).toBe(0);
    expect(model.addPattern(ORIONS_BELT, ORIONS_BELT_EDGES)).toBe(true);
    expect(model.stars.length).toBe(MAX_STARS);
    expect(model.starPatternGroups.length).toBe(1);
  });

  it("closes the Little Dipper's bowl from Kochab (6) to Zeta (3)", () => {
    const bowl = LITTLE_DIPPER_EDGES.filter((edge) => edge.every((index) => index >= 3));
    for (const star of [3, 4, 5, 6]) {
      expect(bowl.filter((edge) => edge.includes(star)).length).toBe(2);
    }
  });
});

describe("SkyModel reset", () => {
  it("restores every display toggle, the duration, rate, speed and trail mode", () => {
    const model = makeModel();
    const toggles = Object.entries(model).filter(
      (entry): entry is [string, BooleanProperty] => entry[1] instanceof BooleanProperty,
    );
    expect(toggles.length).toBeGreaterThan(10);
    const initial = toggles.map(([, property]) => property.value);
    for (const [, property] of toggles) {
      property.toggle();
    }
    model.animationDurationProperty.value = AnimationDuration.SIX_HOURS;
    model.animationRateProperty.value = 2;
    model.timeSpeedProperty.value = TimeSpeed.SLOW;
    model.starTrailModeProperty.value = StarTrailMode.LONG;
    model.reset();
    expect(toggles.map(([, property]) => property.value)).toEqual(initial);
    expect(model.animationDurationProperty.value).toBe(AnimationDuration.CONTINUOUS);
    expect(model.animationRateProperty.value).toBe(1);
    expect(model.timeSpeedProperty.value).toBe(TimeSpeed.NORMAL);
    expect(model.starTrailModeProperty.value).toBe(StarTrailMode.NONE);
  });

  it("restores each screen's own state", () => {
    const options = {
      defaultLatitudeProperty: new NumberProperty(40),
      defaultLongitudeProperty: new NumberProperty(-105),
    };
    const horizon = new HorizonSystemModel(options);
    horizon.viewModeProperty.value = HorizonViewMode.BOTH;
    horizon.viewDirectionProperty.value = ViewDirection.SOUTH;
    horizon.reset();
    expect(horizon.viewModeProperty.value).toBe(HorizonViewMode.DIAGRAM);
    expect(horizon.viewDirectionProperty.value).toBe(ViewDirection.EAST);

    const celestial = new CelestialSphereModel(options);
    celestial.systemBlendProperty.value = 1;
    celestial.guidedPromptIndexProperty.value = 2;
    celestial.guideRaProperty.value = 1;
    celestial.guideDecProperty.value = -70;
    celestial.guideStarVisibleProperty.value = true;
    celestial.sky.labelsVisibleProperty.value = false;
    celestial.reset();
    expect(celestial.systemBlendProperty.value).toBe(0);
    expect(celestial.guidedPromptIndexProperty.value).toBe(0);
    expect(celestial.guideRaProperty.value).toBe(6);
    expect(celestial.guideDecProperty.value).toBe(30);
    expect(celestial.guideStarVisibleProperty.value).toBe(false);
    expect(celestial.sky.labelsVisibleProperty.value).toBe(true);
  });
});

describe("SkyModel time", () => {
  it("does not advance sidereal time while paused", () => {
    const model = makeModel();
    model.step(1);
    expect(model.siderealTimeProperty.value).toBe(0);
  });

  it("advances sidereal time while playing and wraps at 24h", () => {
    const model = makeModel();
    model.timer.isPlayingProperty.value = true;
    model.step(2); // 2 s × 1 sidereal-hour/s at NORMAL speed
    expect(model.siderealTimeProperty.value).toBeCloseTo(2);
    model.advanceSiderealTime(23);
    expect(model.siderealTimeProperty.value).toBeCloseTo(1); // 25 mod 24
  });

  it("resetStarTrails anchors the trail start to the current sidereal time", () => {
    const model = makeModel();
    model.advanceSiderealTime(5);
    model.resetStarTrails();
    expect(model.trailStartTimeProperty.value).toBeCloseTo(5);
    expect(model.trailElapsedHoursProperty.value).toBe(0);
  });

  it("retains unwrapped trail history across complete and multiple rotations", () => {
    const model = makeModel();
    model.advanceSiderealTime(24);
    expect(model.siderealTimeProperty.value).toBe(0);
    expect(model.trailElapsedHoursProperty.value).toBe(24);
    model.advanceSiderealTime(49);
    expect(model.siderealTimeProperty.value).toBe(1);
    expect(model.trailElapsedHoursProperty.value).toBe(73);
    model.resetStarTrails();
    model.advanceSiderealTime(24);
    expect(model.trailElapsedHoursProperty.value).toBe(24);
    model.reset();
    expect(model.trailElapsedHoursProperty.value).toBe(0);
  });

  it("shortens trail history when rewinding, without creating a nearly full-day trail", () => {
    const model = makeModel();
    model.advanceSiderealTime(3);
    model.advanceSiderealTime(-1);
    expect(model.trailElapsedHoursProperty.value).toBe(2);
    model.resetStarTrails();
    model.advanceSiderealTime(-1);
    expect(model.trailElapsedHoursProperty.value).toBe(0);
  });

  it("auto-pauses after the selected animation duration elapses", () => {
    const model = makeModel();
    model.animationDurationProperty.value = AnimationDuration.THREE_HOURS;
    model.timer.isPlayingProperty.value = true;
    model.step(1);
    expect(model.siderealTimeProperty.value).toBeCloseTo(1);
    expect(model.timer.isPlayingProperty.value).toBe(true);
    model.step(1);
    expect(model.siderealTimeProperty.value).toBeCloseTo(2);
    expect(model.timer.isPlayingProperty.value).toBe(true);
    model.step(1);
    expect(model.siderealTimeProperty.value).toBeCloseTo(3);
    expect(model.timer.isPlayingProperty.value).toBe(false);
  });

  it("runs without a duration limit when set to continuous", () => {
    const model = makeModel();
    model.animationDurationProperty.value = AnimationDuration.CONTINUOUS;
    model.timer.isPlayingProperty.value = true;
    model.step(3);
    expect(model.siderealTimeProperty.value).toBeCloseTo(3);
    expect(model.timer.isPlayingProperty.value).toBe(true);
  });

  it("counts the duration from the moment it is chosen, not from Play", () => {
    const model = makeModel();
    model.timer.isPlayingProperty.value = true;
    model.step(5);
    model.animationDurationProperty.value = AnimationDuration.THREE_HOURS;
    model.step(2);
    expect(model.timer.isPlayingProperty.value).toBe(true);
    model.step(2);
    expect(model.siderealTimeProperty.value).toBeCloseTo(8);
    expect(model.timer.isPlayingProperty.value).toBe(false);
  });

  it("does not stop a limited play segment when time is rewound", () => {
    const model = makeModel();
    model.animationDurationProperty.value = AnimationDuration.THREE_HOURS;
    model.timer.isPlayingProperty.value = true;
    model.advanceSiderealTime(-1);
    model.step(1);
    expect(model.timer.isPlayingProperty.value).toBe(true);
    model.step(5);
    expect(model.siderealTimeProperty.value).toBeCloseTo(2);
    expect(model.timer.isPlayingProperty.value).toBe(false);
  });

  it("plays the full 24-hour duration", () => {
    const model = makeModel();
    model.animationDurationProperty.value = AnimationDuration.TWENTY_FOUR_HOURS;
    model.timer.isPlayingProperty.value = true;
    model.step(23.5);
    expect(model.timer.isPlayingProperty.value).toBe(true);
    model.step(1);
    expect(model.trailElapsedHoursProperty.value).toBeCloseTo(24);
    expect(model.timer.isPlayingProperty.value).toBe(false);
  });

  it("wraps duration accounting across midnight", () => {
    const model = makeModel();
    model.siderealTimeProperty.value = 23;
    model.animationDurationProperty.value = AnimationDuration.THREE_HOURS;
    model.timer.isPlayingProperty.value = true;
    model.step(3);
    expect(model.siderealTimeProperty.value).toBeCloseTo(2);
    expect(model.timer.isPlayingProperty.value).toBe(false);
  });
});
