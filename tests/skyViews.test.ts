/**
 * Geometry and labels of the shared sky views: pole names, the dome outline, the
 * equator–horizon angle, altitude arcs, star names and the first-person panel.
 */

import { BooleanProperty, EnumerationProperty, NumberProperty } from "scenerystack/axon";
import { Bounds2, Vector2 } from "scenerystack/dot";
import { Circle, type Node, type Path, Text } from "scenerystack/scenery";
import { describe, expect, it } from "vitest";
import { SkyModel } from "../src/common/model/SkyModel.js";
import { ViewDirection } from "../src/common/model/ViewDirection.js";
import {
  altAzToVector3,
  equatorialToHorizontal,
  horizontalToEquatorial,
  radToDeg,
} from "../src/common/SkyCoordinates.js";
import { HORIZON_FRAME_MATRIX, SkyProjection } from "../src/common/SkyProjection.js";
import { EquatorHorizonAngleNode } from "../src/common/view/EquatorHorizonAngleNode.js";
import { FirstPersonSkyViewNode } from "../src/common/view/FirstPersonSkyViewNode.js";
import { HorizonDomeNode } from "../src/common/view/HorizonDomeNode.js";
import { SelectedStarHorizonArcsNode } from "../src/common/view/SelectedStarHorizonArcsNode.js";
import { SkyStarsNode } from "../src/common/view/SkyStarsNode.js";
import { ExplorerModel } from "../src/explorer/model/ExplorerModel.js";
import { ExplorerScreenSummaryContent } from "../src/explorer/view/ExplorerScreenSummaryContent.js";
import { StringManager } from "../src/i18n/StringManager.js";

const controls = StringManager.getInstance().getControlStrings();

const makeOptions = (longitude = 0) => ({
  defaultLatitudeProperty: new NumberProperty(40),
  defaultLongitudeProperty: new NumberProperty(longitude),
});

/** Drops the directional marks scenerystack puts around filled-in values. */
const stripMarks = (text: string): string => text.replace(/[\u202a-\u202c]/g, "");

/** Camera east of the dome, so the due-east point faces the viewer. */
const makeEastProjection = (): SkyProjection =>
  new SkyProjection({ azimuth: Math.PI, elevation: -0.3, frameMatrix: HORIZON_FRAME_MATRIX });

const makeSkyView = (model: SkyModel, direction: ViewDirection) => {
  const viewDirectionProperty = new EnumerationProperty(direction);
  const node = new FirstPersonSkyViewNode(model, {
    bounds: new Bounds2(10, 20, 310, 320),
    viewDirectionProperty,
    directionLabelProperty: controls.viewDirectionNorthStringProperty,
    viewNameProperty: controls.viewModeSkyStringProperty,
  });
  return { node, viewDirectionProperty };
};

const visibleTexts = (node: Node): string[] =>
  node.children.filter((child): child is Text => child instanceof Text && child.visible).map((text) => text.string);

describe("first-person sky view", () => {
  it("labels the pole for each hemisphere without changing the shared strings", () => {
    const model = new SkyModel(makeOptions());
    model.horizonCelestialReferencesVisibleProperty.value = true;
    const ncp = controls.northCelestialPoleAbbreviationStringProperty.value;
    const scp = controls.southCelestialPoleAbbreviationStringProperty.value;
    expect(ncp).not.toBe(scp);
    const { node, viewDirectionProperty } = makeSkyView(model, ViewDirection.NORTH);
    expect(visibleTexts(node)).toContain(ncp);

    model.latitudeProperty.value = -40;
    viewDirectionProperty.value = ViewDirection.SOUTH;
    expect(visibleTexts(node)).toContain(scp);
    expect(visibleTexts(node)).not.toContain(ncp);
    expect(controls.northCelestialPoleAbbreviationStringProperty.value).toBe(ncp);
    expect(controls.southCelestialPoleAbbreviationStringProperty.value).toBe(scp);
  });

  it("clips the curves and stars to the panel, following a resize", () => {
    const { node } = makeSkyView(new SkyModel(makeOptions()), ViewDirection.SOUTH);
    const clipBounds = () => node.children.flatMap((child) => (child.clipArea ? [child.clipArea.bounds] : []));
    expect(clipBounds()).toEqual([new Bounds2(10, 20, 310, 320), new Bounds2(10, 20, 310, 320)]);
    node.setViewBounds(new Bounds2(0, 0, 100, 100));
    expect(clipBounds()).toEqual([new Bounds2(0, 0, 100, 100), new Bounds2(0, 0, 100, 100)]);
  });

  it("keeps a star dragged onto the ground at the horizon, still visible", () => {
    const model = new SkyModel(makeOptions());
    const { node } = makeSkyView(model, ViewDirection.SOUTH);
    // Reach the drag conversion the way SkyStarsNode does.
    const toEquatorial = (
      node as unknown as { screenToEquatorial: (point: Vector2) => { raHours: number; decDeg: number } }
    ).screenToEquatorial.bind(node);
    for (const x of [10, 100, 310]) {
      const { raHours, decDeg } = toEquatorial(new Vector2(x, 315));
      const { altDeg } = equatorialToHorizontal(raHours, decDeg, 40, model.siderealTimeProperty.value);
      expect(altDeg).toBeGreaterThanOrEqual(0);
      expect(altDeg).toBeLessThan(0.01);
    }
  });
});

describe("horizon dome", () => {
  it("resizes its outline with the projection", () => {
    const projection = makeEastProjection();
    const dome = new HorizonDomeNode(projection, new NumberProperty(40));
    projection.radius = 60;
    projection.center = new Vector2(80, 90);
    projection.azimuthProperty.value += 0.1;
    const outline = dome.children[0];
    if (!(outline instanceof Circle)) {
      throw new Error("expected the outline circle");
    }
    expect(outline.radius).toBe(60);
    expect(outline.center.distance(projection.center)).toBeCloseTo(0, 9);
  });

  it.each([40, -40, 10, -75])("draws an equator–horizon arc that spans its label (latitude %s)", (latitude) => {
    const projection = makeEastProjection();
    const node = new EquatorHorizonAngleNode(projection, new NumberProperty(latitude), new BooleanProperty(true));
    const [arc, label] = node.children as [Path, Text];
    expect(arc.visible).toBe(true);
    const subpath = arc.shape?.subpaths[0];
    if (!subpath) {
      throw new Error("expected an arc");
    }
    const vertex = altAzToVector3(0, 90);
    const directionTo = (point: Vector2) => {
      const v = projection.unproject(point);
      return v.minus(vertex.timesScalar(v.dot(vertex))).normalized();
    };
    const span = directionTo(subpath.getFirstPoint()).angleBetween(directionTo(subpath.getLastPoint()));
    expect(radToDeg(span)).toBeCloseTo(90 - Math.abs(latitude), 3);
    expect(label.string).toBe(`${90 - Math.abs(latitude)}°`);
  });

  it.each([2, 41.5, -3])("draws the altitude arc all the way to a star at altitude %s", (altitude) => {
    const model = new SkyModel(makeOptions());
    const projection = makeEastProjection();
    const node = new SelectedStarHorizonArcsNode(projection, model);
    const { raHours, decDeg } = horizontalToEquatorial(altitude, 90, 40, 0);
    model.addStar(raHours, decDeg);
    const altitudeFront = node.children[3] as Path;
    const end = altitudeFront.shape?.subpaths.at(-1)?.getLastPoint();
    expect(end?.distance(projection.project(altAzToVector3(altitude, 90)))).toBeCloseTo(0, 6);
  });
});

describe("accessible text", () => {
  it("names each star by number, view, live coordinates and selection", () => {
    const model = new SkyModel(makeOptions());
    const node = new SkyStarsNode(model, {
      starToPoint: () => ({ point: Vector2.ZERO, visible: true }),
      redrawProperties: [],
      viewNameProperty: controls.viewModeSkyStringProperty,
    });
    const first = model.addStar(6, 20);
    model.addStar(3, -10);
    const names = () => node.children.map((child) => stripMarks(String(child.accessibleName)));
    expect(names()[0]).toContain("Star 1 (Sky view) at right ascension 6.0 hours, declination 20 degrees");
    expect(names()[0]).not.toContain("selected");
    expect(names()[1]).toMatch(/Star 2 .*selected/);
    first?.setEquatorial(7, 25);
    expect(names()[0]).toContain("7.0 hours, declination 25 degrees");
    model.removeAllStars();
    expect(names()).toEqual([]);
  });

  it.each([
    [-105, "17.0"],
    [90, "6.0"],
  ])("reports Explorer's local sidereal time at longitude %s", (longitude, hours) => {
    const model = new ExplorerModel(makeOptions(longitude));
    expect(model.localSiderealTimeProperty.value).toBeCloseTo(Number(hours));
    const summary = new ExplorerScreenSummaryContent(model);
    const text = stripMarks(collectText(summary).join(" "));
    expect(text).toContain(`local sidereal time is ${hours} hours`);
  });
});

/** Every accessible string in a PDOM subtree. */
function collectText(node: Node): string[] {
  return [
    ...[node.innerContent, node.accessibleParagraph, node.labelContent, node.descriptionContent].filter(
      (value): value is string => typeof value === "string",
    ),
    ...node.children.flatMap(collectText),
  ];
}
