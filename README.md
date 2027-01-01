# Mandala — Drawing Studio

An offline, dependency-free JavaScript learning application for browser architecture,
parametric curves, geared drawing tools, GPU rendering, animation, and transparent image export.

## Run

Unzip the project and open **index.html** in a modern browser. No installation, API
keys, build process, server or internet connection is necessary. Alternatively,
from this folder:

```sh
python3 -m http.server 8080
```

Then visit http://localhost:8080. Chromium, Firefox and Safari should support the
standard APIs. WebGL 2 is preferred, with Canvas 2D fallback. A Playwright
browser test is included for local validation.

## GitHub Pages

In the GitHub repository, open **Settings → Pages** and select **GitHub Actions**
as the publishing source. Changes to site files or the workflow on the default
branch deploy automatically. You can also deploy that branch from the Actions tab.

The workflow publishes only `index.html`, `styles.css`
and `js/*.js`. Relative asset paths work under a repository subdirectory and
when opening the same files directly offline.

## Use the studio

Choose **Drawing system** to switch between Spirograph, Pintograph, Rotary
pintograph, Harmonograph, Lissajous figures, Guilloché, Rose engine,
Rhodonea curves, Phyllotaxis, Fourier epicycles and Orbital Connections.
Each system remembers its drawing and playhead for this session. Nine systems
have six examples each. Orbital Connections adds 36 designs with independent
orbits, curved or straight chords and fading trails. Use **Fit** to
inspect construction guides, especially the pintograph arms.

See the [drawing guide](DRAWING-GUIDE.md) for worked gear ratios, pen layouts,
session behaviour, the workshop and related drawing machines.

- In Spirograph start with **Browse 288 designs**. Featured contains the original 36 guided
  drawings. Each of 11 shapes has 18 studies, split across shaped wheels,
  shaped tracks and matching profiles. Each of the three-, four- and five-tool
  collections adds 18 more. These studies open in Advanced mode.
  Use **More like this** on a guided design for a related variation.
  Lock geometry, symmetry, palette or holes to keep those settings during variations.
- In **Design mode & ratios**, choose ring and wheel teeth or select symmetry and
  complexity. For example, 96 and 40 give twelve sectors in five revolutions.
  Guided mode matches radii to tooth counts and draws one complete cycle.
  Petal depth and openness redistribute the pen offsets.
- Use **Hole placement** to assign holes to pens. Select a pen, then pick
  a numbered position on the drawing or in the list. Try Classic spiral,
  Radial, Concentric, Golden spiral, Sunflower, Geometric or Symmetric.
  Custom supports dragging and numeric entry under Pens & ink.
- Choosing an original preset (Classic, Orbital, Triangular, Stellar, Rounded
  or Five-tool) or editing individual tools or revolutions enters Advanced.
- Open Parameters. Its independently collapsible groups control the design,
  view, gear geometry, pens, animation/sampling, and exports. Hide the whole panel
  with × or the Parameters button. On narrow screens it stacks below the artwork.
- Pick **2–5 tools total** (one stationary base and 1–4 moving tools).
  Each tool supports circle, ellipse, stadium, superellipse, rounded rectangle, triangle, square, pentagon,
  pentagram/star outline, six-point star and hexagon. Adjust radius, phase,
  visible teeth, and (for moving tools) inside/outside rolling and turn multiplier.
- Select **1–6 pen holes** on the last tool. Each has an independent enable
  switch, angle, radial offset, width, opacity, primary/secondary ink, four line
  patterns, and four shading modes. Changing pen count preserves assigned holes.
- Select one of 18 palettes (5 complementary, 5 harmonious/analogous, 5 triadic
  and 3 under `<3` — Cherry Bonbon, Peach Sorbet and Violet Macaron).
  Palette selection overwrites ink colors; individual overrides are available.
- Play resumes or restarts from a finished drawing. Pause freezes; Final
  shows the entire selected curve. The timeline scrubs; Space toggles play/pause
  when focus is not in a control.
- Toggle geared stencils and choose whether to include their holes. For transparent preview, enable
  checkerboard. Artwork scale changes the saved composition. Use the wheel,
  pinch, drag, +/−, F (fit) and 0 (reset view) to inspect it. Fullscreen
  appears where supported. Image exports ignore inspection zoom and pan.
- **Export SVG** saves the current drawing as editable pen groups in a
  transparent 900-unit square. Shading uses short vector runs and approximate
  bevel colors. Include stencil overlay applies to PNG, SVG and GIF.
- Export PNG saves the **current drawing progress** at 900, 1800, 2700 or 3600
  square pixels. PNG always has alpha transparency, with the requested
  copyright watermark at lower right; the preview background is never baked in.
  Enable Include stencil overlay to include tools and optionally visible holes.
- **Export GIF** loops the full drawing at 480, 720 or 1080 pixels square.
  Playback length follows Duration up to 15 seconds. Longer drawings speed
  up to finish in 15 seconds. Each second contains 24 frames. GIF stores
  whole hundredths of a second, so the delays alternate between 40 and 50 ms.
  The display background is included. Cancel closes the dialog without saving.
- **Parameters → Drawing settings · JSON** saves the active drawing, pen
  layers, display and export settings, variation locks, playhead and camera.
  Import a Mandala JSON file to restore that drawing paused. Save the current
  design first if you wish to keep it. Workshop work, other drafts and panel
  visibility stay local to the session.
- In **Motion & precision**, set 0.25–100 revolutions. Use 100 samples per
  revolution for quick previews, start at 850 for a finished drawing and
  increase for rapid rotations or sharp corners. The sampler limits each
  pen to 60,000 segments plus the starting point. At 100 revolutions settings
  above 600 give the same result. The effective rate appears below the slider.
- Toggle **Learning Lab** in the header to show or hide workshop and hints.
  The [workshop](WORKSHOP.md) has 49 editable exercises in eight tracks.
  **Equations** appears below the workshop and shows formulas, substitutions and live coordinates.
  The 13 live experiments include DOM inspection, event tracing, functions,
  arrays, Canvas paths, sampling, timers, animation, hooks, WebGL, SVG
  and the geometry of a moving linkage.
  Run a chapter’s example, change its inputs and expand the source viewer
  to read the functions or shaders used by the studio. Leaving the chapter
  stops its listeners and animation. The main drawing remains independent.

## Learning notes

Circle–circle rolling is an exact idealized hypotrochoid/epitrochoid for the
first pair. The pen offset is a fraction of the moving tool's radius. Subsequent
tools inherit parent orientation and position; orbit multipliers and phases
make experimental compound curves. Non-circular stencils use polar profiles
and a **stylized contact-radius approximation**, not physically exact rolling,
collision or involute gear tooth mechanics. Tooth outlines are illustrative.
In Advanced, changing the stencil teeth alone leaves the radii unchanged.
The pentagram is a concave five-point outline rather than a self-crossing
pentagram ribbon. More revolutions may be required for some curves to close;
there is no forced closing segment.

The GPU processes sampled triangle strips, not analytic curves. CPU generates
the samples and uploads mesh data when parameters change. Fragment shaders
apply line patterns and shading. Canvas 2D fallback shading is approximate and
may differ slightly. Export uses the current active renderer.

## Project layout

```
index.html             browser structure, controls, canvases
styles.css             responsive visual design
js/geometry.js         pure math, defaults, themes, sample generation
js/orbits.js           observational strokes and guides
js/equations.js        formula descriptions and live coordinates
js/practice.js         exercises and isolated worker runner
js/renderer.js         WebGL 2 shader/mesh pipeline, Canvas 2D fallback
js/gif.js              palette, frame timing, delta frames and GIF compression
js/settings.js         versioned drawing settings and validation
js/lessons.js          educational content and illustrative code
js/app.js              state, control bindings, animation, stencils, export
tests/geometry.test.cjs pure Node.js math tests
tests/renderer.test.cjs mesh and optional Canvas 2D fallback tests
tests/files.test.cjs    settings round trips and animation timing
tests/browser.test.cjs optional Playwright smoke test
AGENTS.md              Codex and general agent instructions
CLAUDE.md              Claude Code entry point
ARCHITECTURE.md        state, math, GPU pipeline and extension points
```

## Tests

```sh
node tests/geometry.test.cjs
node tests/renderer.test.cjs
node tests/files.test.cjs
```

Optional browser smoke test (requires Playwright and Chromium; set
CHROMIUM_PATH if installed somewhere other than /usr/bin/chromium):

```sh
npm install --no-save playwright
node tests/browser.test.cjs
```

The renderer test uses an optional @napi-rs/canvas installation to verify actual
Canvas 2D pixels; the mesh test needs no dependency.

The browser test checks both rendering backends, all four PNG sizes and
partial SVG paths. It imports settings and decodes all three GIF sizes. It saves temporary preview screenshots and an export in the
parent folder. Do not commit those. WebGL tests use a software GPU backend in
headless Chromium; hardware GPU performance depends on the machine.

Mandalas, © Shaurya Agarwal, 2026
