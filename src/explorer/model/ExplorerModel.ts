/**
 * ExplorerModel.ts
 *
 * Model for the Explorer screen — the combined, interactive rotating-sky
 * explorer. Owns its own {@link SkyModel}; the flat Earth map, celestial sphere,
 * and horizon diagram in the view are all linked through this single instance.
 */
import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import type { TModel } from "scenerystack/joist";
import { SkyModel, type SkyModelOptions } from "../../common/model/SkyModel.js";
import { HOURS_PER_DAY, normalizeHours } from "../../common/SkyCoordinates.js";

export class ExplorerModel implements TModel {
  /** Shared astronomy state (observer location, sidereal time, stars, toggles). */
  public readonly sky: SkyModel;

  /**
   * The observer's *local* sidereal time = reference sidereal time + longitude. Driving every
   * observer-relative diagram (horizon plane, globe dot, horizon-dome stars/trails/arcs, the
   * alt/az readout) from this is what wires the longitude control to both views: moving the
   * observer east/west rotates their local sky relative to the fixed celestial sphere.
   */
  public readonly localSiderealTimeProperty: TReadOnlyProperty<number>;

  public constructor(options: SkyModelOptions) {
    this.sky = new SkyModel(options);
    this.localSiderealTimeProperty = new DerivedProperty(
      [this.sky.siderealTimeProperty, this.sky.longitudeProperty],
      (siderealTime, longitude) => normalizeHours(siderealTime + (longitude / 360) * HOURS_PER_DAY),
    );
  }

  public reset(): void {
    this.sky.reset();
  }

  public step(dt: number): void {
    this.sky.step(dt);
  }
}
