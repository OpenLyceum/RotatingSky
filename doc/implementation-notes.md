# Rotating Sky — Implementation Notes

The [model](model.md) describes the coordinate frames, clocks and observable motion.

## Architecture

Each screen constructs its own `SkyModel`. The `latitude` and `longitude`
query parameters seed the preference defaults. Construction and reset copy
those defaults into independent location properties. `HorizonSystemModel`
adds the diagram/sky/both choice and cardinal direction. `CelestialSphereModel`
owns the blend, four guided prompts and a separate guide star. It enables
labels on construction and reset. `ExplorerModel` delegates the sky state,
while `ExplorerScreenView` derives local sidereal time from longitude.

## Key design decisions

- `SkyCoordinates.ts` works in hours for RA and degrees for declination.
  Horizon vectors have axes north, east, up. This left-handed basis needs
  the Y reflection in `HORIZON_FRAME_MATRIX` for the Horizon System and
  Explorer dome projections. A camera rotation alone would mirror the compass.
- `skyMorph.ts` moves the up direction along the great circle between the
  celestial pole and the observer's zenith. Blending the projection frame
  keeps the guide star's equatorial coordinates fixed.
- Use Explorer's `localSiderealTimeProperty` for horizon positions, readouts,
  inverse picking and the horizon plane on the sphere. Trail samples arrive
  in reference hours, so shift each sample by longitude once. Keep declination
  shading in `DeclinationRegionsNode` tied to the appropriate frame.
- The model supports a 4× fast multiplier. The two discrete controls use
  the default Normal/Slow choices. Explorer exposes the continuous rate
  instead. Duration-limited playback clips the final increment to the
  remaining hours measured from play start.

## Trail and pattern lifetime

`SkyTrailsNode` ends each arc at the current wrapped time and limits its span
using `trailElapsedHoursProperty`. This unwrapped count survives complete
turns and shrinks toward zero on rewind. Observe coordinate edits even while
paused. Trail reset clears the span without moving the sky.

`addPattern` inserts stars up to the cap and registers edges only for a
complete group. Removing a member clears its group before disposing the
star. When editing `StarPatterns.ts`, keep edge indices aligned with each
ordered coordinate list.

## Observer map

`?earthMapResolution=low` selects the coarse outlines. Regenerate the default
high layer with `npm run earth-shore` from the checked-in Natural Earth
1:110 million land GeoJSON in `scripts/data/natural-earth/`. The generator
also accepts `50m` for a finer source.

## Accessibility

`attachSkyCameraInteraction` separates camera arrows from Ctrl+Left/Right
to change time. Only Explorer supplies `onAddStarAt`. Shift+Enter places a
star at the projection center and Shift-click uses the pointer. Both routes
must use the inverse for the chosen sphere or dome.

## Testing

- `tests/HorizonHandedness.test.ts` checks clockwise compass order from above.
  `tests/SkyCoordinates.test.ts` includes polar and zenith cases.
- `tests/SkyModel.test.ts` covers the cap, resets, duration wrap and rewind.
  `tests/SkyTrailsNode.test.ts` checks paused edits and full-day arcs.
- `tests/browser/coordinate-fields.spec.ts` exercises pointer and keyboard
  edits on Explorer and disabled fields without a selected star.
