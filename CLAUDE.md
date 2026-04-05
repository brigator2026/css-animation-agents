# CSS Animation Multi-Agent System

## Architecture

7 specialized agents coordinated by a central Engine (`core/engine.js`):

| Agent | File | Responsibility |
|-------|------|----------------|
| Timeline | `agents/timelineAgent.js` | Frame/time tracking, playback, scrubbing |
| Scene | `agents/sceneAgent.js` | Stage layout, layers, element management |
| Motion | `agents/motionAgent.js` | CSS transforms, animation primitives |
| Transition | `agents/transitionAgent.js` | State-to-state visual transitions |
| Effects | `agents/effectsAgent.js` | Overlays, particles, post-processing |
| StateManager | `agents/stateManager.js` | State coordination, rule evaluation |
| Renderer | `agents/renderer.js` | DOM application, FPS tracking |

## Running

Open `index.html` in a browser (use a local server for ES modules):
```
npx serve .
```

## Key Design Decisions

- Frame-based logic (60 FPS target) using `requestAnimationFrame`
- Only `transform` and `opacity` for GPU-accelerated animations
- Agents are pure computation; only Renderer touches the DOM
- Reusable motion primitives (enter/exit/idle/distortion categories)
- Central stage with layered composition (background/subject/overlay/effects)

## Keyboard Shortcuts

- Space: Play/Pause
- Arrow Left/Right: Step frames (Shift = 10 frames)
- Home/End: Jump to start/end
