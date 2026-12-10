# Millennium Bridge Lateral Sway Explainer

A 9:16 vertical (1080x1920, 30 fps) cel-shaded Three.js engineering explainer detailing why London's Millennium Bridge wobbled on opening day (June 10, 2000) and how viscous and tuned-mass dampers solved the pedestrian feedback loop.

## Project Structure

- `src/config/shots.js` — Single source of truth for the 60-second storyboard, word-by-word captions, spec callouts, and camera keyframes.
- `src/scene/palette.js` — Functional color-coding system (slate housing, yellow active forces, red resonance warnings, green damper pass states).
- `src/scene/bridgeScene.js` — Three.js r186 cel-shaded 3D bridge, River Thames, stylized London skyline, phase-locking crowd, and under-deck dampers.
- `src/scene/cameraRig.js` — Continuous 3D camera choreography driven by `shots.js`.
- `src/ui/overlay.js` — Lower-third word-by-word captions, dual-unit spec callouts, and interactive scrubber (auto-hidden in `?render=1` mode).
- `scripts/render-video.mjs` — Headless Playwright + FFmpeg renderer outputting 1080x1920 30 fps MP4.
- `scripts/qa_check.py` — Contact sheet generator and frame-delta flash detector.

## Assets

The scene uses the shared `video-assets` library (HDRI light, water and surface textures, animated people,
city buildings, trees). The GitHub workflow copies it into `public/assets/` automatically.
For a local preview, copy the library folder into this project as `public/assets` first.

## Quick Start

```bash
npm install
npm run dev
```

## Render to MP4 (1080x1920 @ 30fps)

Requires `ffmpeg` on `PATH` and Playwright Chromium (`npx playwright install chromium`).

```bash
npm run build
npm run render
```

## Quality Assurance

```bash
npm run qa
```
