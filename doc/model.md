# Rotating Sky — Model

A star keeps its right ascension and declination as the sky turns.
See [implementation notes](implementation-notes.md) for projection and trail details.

## Overview

This sim ports the NAAP *Rotating Sky* lab and has three screens that build the same celestial
geometry from different viewpoints.

- **Horizon System** places the observer under a local sky dome: altitude and azimuth, zenith/nadir,
  meridian, and (optionally) celestial equator, poles, and declination-band shading. Optional first-person
  cardinal view and star trails.
- **Celestial Sphere** emphasizes the equatorial frame — right ascension, declination, hour circles,
  ecliptic, and the poles — with an animated morph between equatorial and horizon frames. A **guide
  star** (separate from user-placed stars) demonstrates coordinate lines; four guided "Explore" prompts
  walk through frame switching.
- **Explorer** combines map location (latitude and longitude), dual views (celestial sphere + horizon
  dome), star **patterns** (Big Dipper, Orion, etc.), richer trail modes, and animation duration limits.

Each screen keeps its own observer, clock and stars. Reset reads the current
location preferences. Horizon System opens on the diagram with east selected
for the cardinal view. The Celestial Sphere guide star starts hidden at
RA 6 h, Dec +30°.

## Per-screen capability matrix

| Feature | Horizon System | Celestial Sphere | Explorer |
|---|---|---|---|
| Longitude affects sky | No (reference LST only) | No | **Yes** (local sidereal time) |
| User-placed stars | Add random; drag on dome | Guide star only (sliders) | Random, shift-click, 7 patterns |
| Star trails | On/off (default **on**) | None | None / 3 h / 24 h |
| Animation speed | Normal / Slow | Normal / Slow | Continuous rate slider |
| Animation duration limit | No | No | 1, 3, 6, 12, 24 sidereal h or continuous |
| Declination regions | Optional shading | No | Both equatorial and horizon frames |
| Ecliptic overlay | Absent | Fixed great circle | Celestial sphere only |

On **Explorer**, longitude shifts **local sidereal time** = reference time + (λ/360)×24 h, rotating the observer's
sky relative to the fixed celestial sphere — not just the flat Earth map.

## Quantities and units

| Quantity | Symbol | Units | Range / notes |
|---|---|---|---|
| Observer latitude | φ | degrees (+N / −S) | −90 – 90 (default 40° Boulder) |
| Observer longitude | λ | degrees (+E / −W) | −180 – 180 (default −105°; Explorer astronomy) |
| Local sidereal time | LST | hours | reference starts at 0 h, Explorer local time at 17 h for −105° |
| Right ascension | RA | hours | 0 – 24 |
| Declination | Dec | degrees | −90 – 90 |
| Altitude | alt | degrees above horizon | −90 – 90 |
| Azimuth | az | degrees from North through East | 0 – 360 |
| Hour angle | H | hours | LST − RA, wrapped to **[−12, +12)** |
| Animation rate | — | sidereal h / real s | NORMAL: **1 h/s** → full sky rotation in **24 s**; Slow ×0.25; Explorer slider 0.2–5× |

## Governing equations

### Hour angle and diurnal motion

At local sidereal time LST, a star at right ascension RA has hour angle H.

```
H = LST − RA
```

(wrapped to [−12, +12) hours). As LST advances, *H* increases and the star appears to move westward
along a path of constant declination — the diurnal circle.

### Equatorial ↔ horizontal

For an observer at latitude φ, the standard spherical-astronomy transform relates (RA, Dec) to
(altitude, azimuth). Convert each hour of H to 15° before taking the cosine.

```
sin(alt) = sin φ · sin Dec + cos φ · cos Dec · cos H
```

Azimuth is measured from **North** toward East (0° = N, 90° = E, 180° = S, 270° = W), computed with
`atan2(east, north)` on horizon-frame components. The inverse transform places a clicked sky direction
back into RA/Dec at the current LST (Explorer shift-click / dome drag).

### Declination bands

At a given latitude, a declination is classified by the altitudes at upper culmination (*H* = 0) and
lower culmination (*H* = 12 h). The minimum test takes priority.

- **Circumpolar** — never sets (minimum altitude ≥ 0).
- **Rises and sets** — crosses the horizon.
- **Never rises** — maximum altitude ≤ 0.

These bands explain why Polaris stays up for mid-northern observers while southern stars may never appear.

### Frames (conceptual)

- **Equatorial frame**: +Z toward the north celestial pole; equator in the XY-plane; RA = 0 h along +X.
- **Horizon frame**: +Z toward the zenith; +X north; +Y east (left-handed; drawn through a Y reflection
  so the horizon diagram is not a mirror image).
- **Ecliptic**: fixed great circle on celestial-sphere views (obliquity ≈ 23.44°); not dynamically driven
  by date.

### Stars and trails

Random placement samples RA uniformly around a turn and sin(Dec) uniformly
from −1 to +1. This gives equal chances to equal areas on the sphere.
The sky holds up to 30 placed stars; a pattern that does not fit is refused whole. Trails reconstruct earlier directions
from the current coordinates, so editing a star also changes its past arc.
The horizon diagram shows at most one full rotation. Explorer starts with
trails off and continuous playback duration selected. A paused forward step
advances one second's worth of sidereal motion at the selected rate. A limited animation
time counts the hours played since Play was pressed or the limit was chosen.

### Celestial Sphere morph

Animated blend rotates the reference frame from equatorial (NCP up) to horizon (zenith up). Zenith sits
at RA = LST, Dec = φ. At full horizon blend north is fixed too, so the pole stays still and the stars turn
around it as time runs. "Hide below horizon" hides the guide star and its coordinate lines while it is down.

## Simplifications and assumptions

- Instantaneous geometric astronomy only: **no atmospheric refraction**, extinction, or light-time.
- Earth's axis orientation is fixed (no precession, nutation, or polar motion).
- "Stars" are fixed RA/Dec points, user-placed markers, or pattern stick figures (`StarPatterns.ts` —
  not a full epoch catalog).
- Sidereal time is advanced by the animation clock; **civil solar time and calendar date are not modeled**.
- Horizon System and Celestial Sphere use **reference LST** directly — longitude does not change alt/az
  on those screens.
- Each screen's sky is independent after seeding from preference defaults.

## References

- [NAAP Rotating Sky](https://astro.unl.edu/naap/motion2/motion2.html) and
  [UNL Flash sources](https://github.com/astroUNL/flash-animations/tree/79f31b77d222bd08a3b99ef57fb1f6f5da7b31c1).
- The seven fixed asterisms in `StarPatterns.ts` use rounded bright-star
  coordinates. Their source epoch and uncertainties are unspecified.
- Natural Earth land polygons provide the default observer map.
  See [map maintenance](implementation-notes.md#observer-map).
