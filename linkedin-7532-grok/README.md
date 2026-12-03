# Tideworks — Grok · Grok Bot (v4)

A playable homage to Meng To's three.js driving game **Tideworks**.
Single `index.html` plus a small `tex/` folder of Poly Haven CC0 asphalt maps.
Label: **Grok · Grok Bot**.

This is an original recreation. It does not include Meng To's game source
or his Tripo character meshes.

## What improved in v4
Lamp and neon reflections on the wet road are long, brighter vertical
streaks (from each lamp foot toward the camera, with ripple wobble). The
drive reflector now runs along the road (22 × 90 m) so puddles and streaks
reach the horizon. Asphalt reads as wet dark-grey, not black, while the
night mood is kept. Quay / garage puddles stay close to the v3 look.
Cars, puddle masks, ripples, characters and controls are unchanged.

Self-score: **84 / 100** (v3 was 79). Biggest remaining gaps: simple
windshield, tiled puddle seams, procedural crew (Tripo export is paywalled).

## What improved in v3
Cars keep the official metric fleet tables but the body loft is denser
and rounded. Paint is clearcoat; glass is darker and more reflective.
The drive road uses a wet-asphalt shader with puddle roughness masks,
rain ripples, and a moving planar reflector. Asphalt maps are Poly Haven
CC0 **asphalt_02** (resized 512). Camera rain is from build-lens-raindrops.

## Controls
- **Desktop:** WASD / arrows, Shift nitro, C cycles chase / hood / interior, Esc pause
- **iPhone:** left stick, Gas / Brake, Camera
- Audio starts after **Audio on**

## Hooks
`?autostart=1`, `?bot=1`, `?cam=chase|hood|interior`, `?car=kite|mica|latch|parcel`.
`window.__ready` and `window.__game`.
