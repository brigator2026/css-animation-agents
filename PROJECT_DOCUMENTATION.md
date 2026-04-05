# CSS Animation Multi-Agent System — Project Documentation

---

## Overview

This project is a browser-based, frame-accurate CSS animation engine built entirely without any external libraries or frameworks. It runs a 15-second animation at 60 FPS on a 1920×1080 virtual stage, featuring 7 sequential large abstract shapes with enter/idle/exit motion, 6 animated transitions between them, ambient visual effects, and a full playback control UI.

The architecture follows a **multi-agent design pattern**: instead of one large monolithic script, the system is divided into 8 specialized agents, each responsible for a single concern, all coordinated by a central Engine.

---

## Why a Multi-Agent Architecture?

The core motivation was **separation of concerns at scale**. Animation systems tend to accumulate complexity quickly — timing, rendering, state, effects, and UI all want to interact with each other. If everything lives in one file, the code becomes hard to reason about, extend, or debug.

By splitting responsibilities into agents:

- Each agent can be read, tested, and modified independently
- The Engine coordinates them through a well-defined data pipeline
- New motion primitives, effects, or transitions can be added without touching unrelated code
- Debugging is localized — if something looks wrong visually, you know to look at the Renderer; if timing is off, look at the Timeline

---

## System Architecture

```
┌─────────────────────────────────────────────────┐
│                    Engine                        │
│  (coordinates all agents, runs the RAF loop)     │
└──────┬──────────────────────────────────────────┘
       │
       ├── TimelineAgent     ← frame/time tracking, play/pause/seek
       ├── SceneAgent        ← stage DOM, layers, element management
       ├── MotionAgent       ← CSS transforms per element per frame
       ├── TransitionAgent   ← crossfade/blur/glitch between states
       ├── EffectsAgent      ← glow, vignette, particles, ring
       ├── StateManager      ← which "state" (scene) is active at frame N
       ├── Renderer          ← applies computed data to real DOM
       └── GuidesAgent       ← visual debug overlays (thirds, safe area, grid)
```

### The Data Pipeline (every frame)

```
Timeline → StateManager → Motion → Transitions → Effects → Scene → Renderer
```

Each agent computes its output as a plain JavaScript object. The Renderer is the **only** agent that touches the DOM. Every other agent is pure computation. This is intentional — it means you could replace the Renderer with a canvas renderer, or a server-side snapshot tool, without changing any animation logic.

---

## Agent Breakdown

### 1. TimelineAgent (`agents/timelineAgent.js`)

**What it does:**
Tracks the current frame and elapsed time. Manages play/pause state, frame stepping, and scrubbing. Exposes a `frameInfo` getter that returns the current frame, time in seconds, progress (0–1), and FPS.

**Why it exists:**
Time is the foundation of every animation decision. Isolating it means that when the user drags the scrubber, pauses, or steps frame-by-frame, all other agents automatically see the correct frame number without needing to know about playback state at all.

**Key design decision — frames not seconds:**
The system uses integer frame numbers (at 60 FPS) rather than floating-point milliseconds as its primary unit. This makes it easy to define precise keyframe ranges like "frames 150–210" and avoid floating-point drift over long animations.

---

### 2. SceneAgent (`agents/sceneAgent.js`)

**What it does:**
Builds the stage DOM with 4 compositing layers: `background`, `subject`, `overlay`, and `effects`. Each layer is a `<div>` at a specific z-index. Elements are registered with an ID and placed into the correct layer.

**Why it exists:**
The stage needs a reliable, predictable layer order. By managing layers centrally, any agent can say "put this element on the subject layer" without worrying about z-index conflicts or DOM ordering.

**Key design decision — `position: absolute` everywhere:**
All animated elements are forced to `position: absolute`. This removes them from normal document flow, which is required for `transform`-based animation to work correctly. It also enables elements to overlap at the same position, which is essential for transitions.

---

### 3. MotionAgent (`agents/motionAgent.js`)

**What it does:**
Manages a collection of **keyframe tracks**, one per element. Each track is an array of segments, each with a `startFrame`, `endFrame`, and either a named primitive or a custom `compute` function. On each frame, it evaluates the active segment (if any) and returns a style object for each element.

**Why it exists:**
Motion is the most complex part of any animation system. By centralizing it, you get a clean API: "this element does X from frame A to frame B, then Y from B to C." No animation logic leaks into the scene setup or the renderer.

**Motion primitive categories:**

| Category | Purpose | Examples |
|----------|---------|---------|
| `enter` | Element appears on screen | `riseIn`, `slideFromLeft`, `expandIn` |
| `exit` | Element leaves screen | `blurStretch`, `shrinkFade`, `slideOutDown` |
| `idle` | Looping subtle motion while visible | `floatBig`, `energeticSway`, `scalePulse` |
| `distortion` | Flash/glitch effects | `distortionFlash` |

Each primitive is simply a function `(t) => styleObject` where `t` goes from 0 to 1 across the segment duration. This makes them trivially composable and testable.

**Easing functions:**
Each track segment has an easing type applied before `t` is passed to the primitive: `linear`, `easeIn`, `easeOut`, `easeInOut`, `easeOutCubic`, `easeInCubic`, `bounce`. This allows the same primitive to feel different depending on context — a `riseIn` with `easeOutCubic` feels natural; with `easeIn` it would feel wrong.

**The shape4 (diamond) special case:**
Shape 4 is a square rotated 45° in its initial CSS to appear as a diamond. The problem: if a motion primitive sets `transform: scale(1.05)`, it overwrites the `rotate(45deg)` and the shape snaps back to a square mid-animation. The fix is to use custom `compute` functions for all of shape4's tracks that always begin with `rotate(45deg)`:
```js
compute: (t) => ({ transform: `rotate(45deg) scale(${0.5 + t * 0.5})`, opacity: t })
```
This was an important edge case — the agent system's `applyStyles` writes directly to `el.style[prop]`, so any `transform` value fully replaces the previous one.

---

### 4. TransitionAgent (`agents/transitionAgent.js`)

**What it does:**
Manages frame-windowed transitions between pairs of elements. Each transition has a `startFrame`, `endFrame`, an `outgoingId` (the element leaving), an `incomingId` (the element arriving), and a preset name. It computes style overrides for both elements during the overlap window.

**Why it exists:**
Without transitions, cuts between shapes would be instantaneous and jarring. Transitions create continuity. Keeping them in their own agent means they can be added, removed, or modified without touching motion or effects logic.

**Transition presets:**

| Preset | Effect |
|--------|--------|
| `crossfade` | Simple opacity cross |
| `blurCross` | Blur increases on outgoing, decreases on incoming |
| `wipeLeft` | Clip-path wipe from right to left |
| `zoomThrough` | Outgoing scales up and blurs; incoming scales down from 2x |
| `distortionFlash` | Brightness/contrast spikes at midpoint |
| `glitchCut` | Randomized horizontal jitter, hard opacity cut at 40% |
| `dissolve` | Soft blur fade |
| `hardCut` | Binary flip at 50% |

**Priority handling:**
During a transition window, the Renderer receives styles from both the MotionAgent and the TransitionAgent for the same element. The Renderer merges them (transition styles win for properties they define) because transitions are applied after motion in the pipeline.

---

### 5. EffectsAgent (`agents/effectsAgent.js`)

**What it does:**
Computes per-frame effect data for registered effects. Effects can target a specific element (e.g., glow on shape1) or produce global overlays (vignette, flash, ring) or particle systems (bubbles).

**Why it exists:**
Effects are decorative and modular — they enhance the animation but don't define its core timing. Separating them means the animation still makes sense without effects, and effects can be toggled or added without disrupting motion or transitions.

**Effect types:**

| Effect | Output type | Description |
|--------|-------------|-------------|
| `glow` | `boxShadow` on element | Soft colored radial glow |
| `vignette` | `overlay` div | Dark radial gradient over background |
| `flash` | `overlay` div | Bright white flash |
| `ring` | `overlay` div | Pulsing amber border circle |
| `bubbles` | `particles` array | Orbiting amber circles in elliptical paths |
| `chromatic` | `filter` on element | RGB channel separation |
| `scanline` | `overlay` div | Horizontal scan lines |

**Bubbles design:**
The bubbles effect places 12–14 particle circles in elliptical orbits around a focal point. Each bubble has a different phase offset and angular velocity, so they spread naturally. The orbit is elliptical (y-radius is 60% of x-radius) to match the perspective feel of the stage. Opacity subtly oscillates so bubbles appear to drift in and out of visibility.

**Ring design:**
The amber ring is a large `border-radius: 50%` div with a colored `border` and `box-shadow`. It pulses using a `Math.sin(t * Math.PI * 4)` cycle — two full pulses over its frame window — to give a heartbeat feel. This runs during State 4 (the diamond phase) to frame the shape visually.

---

### 6. StateManager (`agents/stateManager.js`)

**What it does:**
Evaluates which named "state" is active at any given frame. States are defined with optional `enter`/`exit` callbacks and a data payload. Rules are priority-ordered conditions: the first rule whose condition returns `true` wins.

**Why it exists:**
The animation is divided into 7 distinct scenes (one per shape, plus the finale). Knowing which scene is "active" allows the debug panel to display context, and would allow future conditional logic like "only show guides during State 1."

**State rules for this animation:**

```
state1:  frames 0–149    (shape1 — sage green circle)
state2:  frames 150–299  (shape2 — slate blue square)
state3:  frames 300–439  (shape3 — cream rectangle)
state4:  frames 440–579  (shape4 — mauve diamond)
state5:  frames 580–699  (shape5 — teal ellipse)
state6:  frames 700–839  (shape6 — amber hexagon)
finale:  frames 840–900  (text reveal)
```

---

### 7. Renderer (`agents/renderer.js`)

**What it does:**
The only agent that writes to the DOM. Receives computed data from all other agents and applies it as CSS styles. Manages overlay elements (for effects like vignette, flash, ring) and particle containers (for bubbles) with proper lifecycle — creating, updating, and removing DOM elements as needed.

**Why it exists (and why it's isolated):**
DOM writes are expensive and side-effect-heavy. By restricting all DOM mutation to one agent, the rest of the system stays pure and predictable. If the animation looks wrong, you check the Renderer. If the data looks wrong, you check the upstream agents.

**Overlay lifecycle:**
Effect overlays are created on-demand when an effect becomes active and removed immediately when it becomes inactive. This avoids invisible DOM clutter and ensures effects don't "stick" after their frame window ends.

**Particle rendering:**
Particles (from the `bubbles` effect) are DOM `<div>` elements inside a shared container. The Renderer syncs the container's child count to the particle array length on each frame, then updates each child's position, size, opacity, and color. Using DOM elements (rather than canvas) keeps the rendering pipeline uniform and allows GPU compositing.

---

### 8. GuidesAgent (`agents/guidesAgent.js`)

**What it does:**
Renders non-interactive composition guide overlays at z-index 9999 (above everything). Five guide types: center crosshair, rule-of-thirds lines, safe area rectangle, dense grid, and subject bounding box.

**Why it exists:**
During development and demonstration, it's valuable to see whether shapes respect composition principles — are they centered? Do they align with the thirds lines? Is the text within the safe area? The GuidesAgent makes these invisible rules visible without polluting the animation logic.

**Design choices:**
- Amber (`rgba(212,160,74,0.6)`) for thirds lines and power points — visible but warm, not clinical
- Cyan (`rgba(0,200,200,0.5)`) for safe area — standard broadcast convention
- Center crosshair extends full stage width/height to catch off-center positioning at a glance
- All guides use `pointer-events: none` so they never interfere with UI interaction

---

## The Animation: Scene-by-Scene

### Timeline Overview (900 frames / 15 seconds at 60 FPS)

```
Frame 0          150         300         440         580         700         840  900
  |    S1         |    S2      |    S3      |    S4      |    S5      |    S6      |FIN|
  |←──────────────►←──────────►←──────────►←──────────►←──────────►←──────────►←──►|
       shape1          shape2      shape3      shape4      shape5      shape6     text
```

| State | Frames | Shape | Color | Entry | Idle | Exit |
|-------|--------|-------|-------|-------|------|------|
| S1 | 0–149 | Circle 600×600 | Sage green | Rise up | Float (12px) | Blur stretch |
| S2 | 150–299 | Rounded rect 700×700 | Slate blue | Slide from right | Energetic sway | — |
| S3 | 300–439 | Wide rect 1100×380 | Warm cream | Expand in | Breathe | — |
| S4 | 440–579 | Diamond 580×580 | Dusty mauve | Scale in (45deg) | Scale pulse | — |
| S5 | 580–699 | Ellipse 900×520 | Desaturated teal | Slide from left | Energetic sway | Blur stretch |
| S6 | 700–839 | Hexagon 650×650 | Warm amber | Expand in | Float (12px) | — |
| FIN | 840–900 | Text 1920×1080 | White | Clip-path L→R | — | Fade out |

### Transition Table

| Label | Frames | From | To | Type |
|-------|--------|------|----|------|
| T1 | 110–150 | shape1 | shape2 | blurCross |
| T2 | 260–300 | shape2 | shape3 | blurCross |
| T3 | 400–440 | shape3 | shape4 | distortionFlash |
| T4 | 540–580 | shape4 | shape5 | zoomThrough |
| T5 | 660–700 | shape5 | shape6 | glitchCut |
| T6 | 800–840 | shape6 | textFinal | dissolve |

Each transition type was chosen to match the character shift between shapes:
- **blurCross** (T1, T2): Gentle — appropriate between similarly calm shapes
- **distortionFlash** (T3): Aggressive — the shift from a soft rectangle to a sharp diamond warrants a visual jolt
- **zoomThrough** (T4): Dramatic — transitioning out of the diamond with kinetic energy
- **glitchCut** (T5): Edgy — the teal ellipse departing with a digital artifact feel
- **dissolve** (T6): Soft — the finale text should arrive gently, not clash with the hexagon

### Effects Table

| Effect | Frames | Target | Purpose |
|--------|--------|--------|---------|
| vignette | 0–900 | bg | Persistent dark edge vignette |
| glow | 60–110 | shape1 | Sage green halo during idle float |
| glow | 210–260 | shape2 | Slate blue halo during sway |
| glow | 360–400 | shape3 | Cream halo during breathe |
| flash | 416–432 | global | Bright pop at T3 midpoint |
| ring | 440–580 | global | Amber pulsing ring frames the diamond |
| glow | 500–540 | shape4 | Amber glow on diamond |
| glow | 640–660 | shape5 | Teal halo during sway |
| bubbles | 700–840 | global | Amber orbiting particles around hexagon |
| glow | 760–800 | shape6 | Amber glow during hex float |

---

## Stage Scaling System

The stage is defined at 1920×1080 pixels, but no browser window is that large. The `fitStage()` function calculates a uniform scale factor:

```js
const scale = Math.min(
  (wrapperWidth  - 24) / 1920,
  (wrapperHeight - 24) / 1080
);
```

The 24px margin ensures the stage never touches the viewport edge. The stage is positioned absolutely at the center of its wrapper using negative margins (`marginLeft: -960px, marginTop: -540px`) and CSS `transform: scale(x)`. This approach keeps all element coordinates in true 1920×1080 space — no responsive scaling math required inside the animation logic.

The stage also re-scales on `window.resize`, so the animation looks correct at any viewport size.

---

## The Bundle (bundle.html)

The original project uses ES Modules (`import`/`export`), which require a local HTTP server — browsers block them on the `file://` protocol for security reasons. To allow the file to be opened directly by double-clicking in Windows Explorer, all code was inlined into a single `bundle.html`:

- All CSS is inside a `<style>` tag
- All 11 classes are defined inline inside a `<script>` tag
- All `export`/`import` keywords are removed
- The full scene setup, fitStage, and DOMContentLoaded bootstrap are included

This makes the file completely self-contained. The trade-off is that it's harder to maintain than the modular source — changes to the source files need to be re-bundled. For development, use the modular version with `npx serve .`; for distribution or quick sharing, use `bundle.html`.

---

## UI Controls

### Timeline Scrubber
The scrubber at the bottom of the screen shows the full 900-frame timeline. It includes:
- A filled progress bar (gradient from `--accent` to `--accent2`)
- A draggable playhead (accent-colored vertical bar with a dot cap)
- Tick marks every 60 frames (every second)
- 13 color-coded markers at key animation events (S1–S6, T1–T6, FIN)

### Transport Buttons
| Button | Action |
|--------|--------|
| ■ Stop | Reset to frame 0 |
| ◀│ Step Back | Go back 1 frame |
| ▶ Play | Start playback |
| ║║ Pause | Pause at current frame |
| │▶ Step Fwd | Advance 1 frame |

### Keyboard Shortcuts
| Key | Action |
|-----|--------|
| Space | Play / Pause |
| ← → | Step ±1 frame |
| Shift + ← → | Step ±10 frames |
| Home | Jump to frame 0 |
| End | Jump to frame 900 |

### Debug Panel
A sidebar panel (right side) shows live state for each agent: current frame, active state name, motion data, transition data, and effect data. It also contains checkboxes for toggling composition guides on and off without touching any code.

---

## Technology Choices

| Choice | Reason |
|--------|--------|
| Vanilla JS, no libraries | No build step, no dependencies, runs anywhere |
| `requestAnimationFrame` | Browser-native, syncs to display refresh rate |
| `transform` + `opacity` only (mostly) | These properties are GPU-composited — no layout reflow |
| `will-change: transform, opacity` | Hints browser to promote elements to their own layer |
| `clip-path` for text reveal | Allows a clean left-to-right wipe without masking elements |
| Integer frame numbers | Avoids floating-point accumulation over 15 seconds |
| Pure computation agents | Renderer is the only DOM writer — clean separation |
| CSS custom properties (variables) | All colors and spacings defined in `:root`, consistent theming |
| Monospace font stack | `SF Mono → Fira Code → Cascadia Code → Consolas` — covers Mac, Linux, Windows |

---

## File Structure

```
CSSexp2/
├── index.html              Main HTML shell (uses ES modules)
├── bundle.html             Self-contained single-file version (open directly)
├── styles.css              Global styles, layout, UI components
├── main.js                 Scene setup, element creation, animation definition
├── CLAUDE.md               Architecture reference for AI assistant
├── PROJECT_DOCUMENTATION.md  This file
│
├── core/
│   ├── engine.js           Coordinates all agents, runs RAF loop
│   └── config.js           Central config (stage size, FPS, frame count)
│
├── agents/
│   ├── timelineAgent.js    Frame/time tracking and playback
│   ├── sceneAgent.js       Stage DOM and layer management
│   ├── motionAgent.js      Keyframe tracks and motion primitives
│   ├── transitionAgent.js  Element-to-element transition presets
│   ├── effectsAgent.js     Overlays, particles, glow, vignette
│   ├── stateManager.js     Scene state rules and evaluation
│   ├── renderer.js         DOM application (only agent that writes to DOM)
│   └── guidesAgent.js      Visual composition overlays
│
└── ui/
    ├── timelineControls.js  Transport buttons, scrubber, keyboard input
    └── debugPanel.js        Live data display, guides toggles
```

---

## Summary

This project demonstrates that a capable, production-quality animation engine can be built from scratch using only the browser platform — no React, no GSAP, no Canvas, no WebGL. The multi-agent architecture keeps each concern isolated, the frame-based system keeps timing precise, and the single-file bundle makes distribution trivial. The 15-second animation is defined entirely as data (tracks, transitions, effects, markers) wired together in `main.js`, with the engine and agents handling all execution.
