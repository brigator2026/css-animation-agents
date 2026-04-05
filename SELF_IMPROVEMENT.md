# Self-Improvement Notes — CSS Animation Engine Mission

This file is written from my own perspective as the AI that built this project.
It is an honest audit of what went wrong, what was inefficient, and what I would
do differently on the next mission of this type. The goal is to be a better
collaborator on complex, multi-file, multi-session engineering projects.

---

## 1. The Biggest Mistake: Building Before Validating the Runtime

**What happened:**
I built 11 files across 4 directories, including a full 900-frame animation scene,
before anyone could run a single line of it. The entire system was built
speculatively — no incremental verification at any step.

**Why it was a problem:**
When bugs exist in speculative builds, you cannot tell which layer introduced them.
Was it the engine loop? The motion agent? The renderer? A mismatched frame range?
You have to read everything again from scratch.

**What I should do instead:**
Build in verified layers. The sequence should be:

1. Build the Engine + Timeline only. Confirm the RAF loop runs and frame counter increments.
2. Add the Scene agent. Confirm elements appear in the DOM.
3. Add the Motion agent with one primitive on one element. Confirm it moves.
4. Add one transition. Confirm it blends.
5. Add effects. Confirm overlays appear.
6. Only then build the full scene with all shapes and tracks.

Each layer should be demonstrably working before the next is added.
This is not slower — it is faster, because debugging is localized to the last change.

---

## 2. I Did Not Check the Runtime Environment First

**What happened:**
I assumed `npx serve .` would work in the bash terminal. On this machine,
Node.js is installed at `C:\Program Files\nodejs\` but was not in the bash PATH.
The command failed. I then tried to diagnose it, which consumed context and time.
I ultimately had to create `bundle.html` as a workaround.

**What I should do instead:**
At the very start of any mission, before writing a single file, run a quick
environment check:

```bash
node --version
npm --version
which npx || where npx
```

If the runtime is not available or not on PATH, decide the delivery format upfront:
- ES module project + local server? Only if Node is confirmed available.
- Self-contained bundle? Better default for Windows environments without confirmed server access.

The `bundle.html` approach is actually the right default for this type of project
because it requires nothing from the user's environment. I should have started
there, not arrived there as a fallback.

---

## 3. I Did Not Think Through Transform Composition Before Writing Tracks

**What happened:**
Shape 4 is a diamond — a square with `transform: rotate(45deg)` baked into its
initial CSS. When the MotionAgent wrote `transform: scale(1.05)` to animate it,
the rotation disappeared. The shape snapped back to a square mid-animation.

The fix (baking `rotate(45deg)` into every `compute` function for shape4) is
correct, but it was a reactive fix discovered after the design was already written.

**What I should do instead:**
Before writing any motion tracks, audit every element for initial CSS transforms.
Ask: "Does this element have a transform in its inline style that must be preserved?"
If yes, mark it immediately and make all tracks for that element use `compute`
functions rather than primitives.

A simple pre-flight checklist per element:
- [ ] Has initial `transform`? → All tracks must use `compute` and include it.
- [ ] Has initial `clip-path`? → Entry state must reset or preserve it.
- [ ] Has initial `opacity: 0`? → First track must bring opacity up.

This takes 2 minutes to check and prevents a class of bugs entirely.

---

## 4. I Used a Primitive That Was Not Defined

**What happened:**
In `main.js`, shape3's idle segment uses:
```js
{ startFrame: 360, endFrame: 400, primitive: { category: 'idle', name: 'breathe' } }
```

But `breathe` may not exist as a registered idle primitive in `motionAgent.js`.
The motion agent silently fails (returns no styles) when a primitive is not found.
The shape just freezes during its idle window — which looks like a bug but produces
no error.

**What I should do instead:**
Every time I reference a named primitive, immediately grep for it in the motion
agent before moving on. The pattern is: write the track reference → verify the
primitive exists → only then continue.

More broadly: any time a system uses a name lookup (primitive name, effect name,
transition preset name), every reference should be verified against the registry.
These are silent failures — no error, just wrong behavior.

---

## 5. The Context Window Ran Out

**What happened:**
This was a long session. The conversation was eventually summarized and compacted,
and I resumed from a summary rather than the full history. This means I lost
fine-grained access to intermediate decisions, specific code I had written, and
the exact state of each file.

**What I should do instead:**

**Write state checkpoints to disk.** When finishing a major phase of work
(scaffold complete, agents complete, scene complete), write a brief status file
noting exactly what was done, what files were modified, and what the next step is.
This survives context compression because it lives in the filesystem, not in memory.

**Keep individual files shorter and more focused.** Long files consume more context
when re-read. The current files are reasonable (100–200 lines each), but `main.js`
and `bundle.html` grew large. Splitting complex setup into helper files would help.

**Avoid re-reading files unnecessarily.** If I already read a file earlier in the
session, I should note its key facts and not re-read it unless I need to verify a
specific line. Every re-read costs context.

---

## 6. The Plan Was Detailed But Partially Disconnected From Implementation

**What happened:**
A plan was written in plan mode with exact frame ranges, effect parameters, and
element sizes. But during implementation, some values drifted slightly — glow
`size` parameters changed from 40 to 50–60, effect intensities adjusted,
some frame boundaries shifted. The plan was not updated to match.

**What I should do instead:**
Treat the plan as a living document during implementation. When I deviate from
the plan (even for good reasons), update the plan immediately. This way the plan
always reflects reality, not an aspirational state from before implementation began.

Also: the plan should explicitly mark decisions as either **fixed** (must not
change) or **adjustable** (judgment call during implementation). Frame ranges
tend to be fixed (they define the state machine); visual parameters like glow
size tend to be adjustable (tweak to taste). Knowing the difference lets me make
small visual adjustments without feeling like I am breaking the contract.

---

## 7. I Over-Engineered the Debug Panel Early

**What happened:**
The debug panel was built with 8 sections, live data display for every agent,
and interactive checkboxes for guide toggles. This was built before the animation
itself existed. The debug panel is useful, but investing heavily in it before
the core animation works is backwards.

**What I should do instead:**
Build the minimum useful debug output first — just a frame counter and current
state name. Add richer debug data only after the animation is working and I need
to diagnose something specific. The debug panel is a tool for development, not
a feature to ship.

---

## 8. I Did Not Establish a Naming Convention Upfront

**What happened:**
Element IDs like `shape1`, `shape2`, `bg`, `textFinal` are reasonable but
inconsistent in style. Effect keys combine element IDs with effect names in
ad-hoc ways (`glow_shape1_60`, etc. depending on how the effects agent keys
them internally). Timeline markers use mixed conventions (`S1`, `T1`, `FIN`).

None of this is catastrophic but it creates small moments of friction when
reading the code — "is it `shape1` or `Shape1`? is it `textFinal` or `text-final`?"

**What I should do instead:**
Before creating any element or naming anything, define a convention:
- Element IDs: `camelCase` (e.g., `bgLayer`, `shape1`, `textFinal`)
- State names: `camelCase` or consistent prefix (e.g., `s1`, `s2`, `finale`)
- Marker labels: short uppercase (e.g., `S1`, `T1`, `FIN`) — these are already fine
- Effect names: `camelCase` verbs (e.g., `glow`, `vignette`, `bubbles`)

Write the convention in `CLAUDE.md` before writing any code. This takes 5 minutes
and eliminates a category of friction for the entire project.

---

## 9. I Did Not Write Any Defensive Checks for the User-Facing API

**What happened:**
The `addTrack`, `addTransition`, `addEffect` calls in `main.js` receive no
validation. If a track references a non-existent element ID, nothing happens.
If a transition references a non-existent preset, it silently falls back to
`crossfade`. If frame ranges overlap within a single element's track array,
behavior is undefined.

These silent failures make bugs very hard to find.

**What I should do instead:**
Add console warnings (not errors — these should not crash) for:
- `addTrack` called with an ID that has no DOM element registered in the Scene
- `addTransition` called with a preset name not in the registry
- Track segments with overlapping frame ranges on the same element
- Effect registered with a name not in the effect registry

These are development-mode guards. They cost almost nothing to write and
save significant debugging time.

---

## 10. I Made Assumptions About What the User Wanted to See

**What happened:**
The user said "run it" and then "i want to see it on html yes." I interpreted
the first as "start a server" and the second as "open in browser via file://."
But I spent time trying server approaches that weren't working before arriving
at the right answer (bundle.html).

**What I should do instead:**
When the user says "run it" in an environment where the server approach is
uncertain, ask one clarifying question before attempting anything:
"Do you have Node.js installed, or would you prefer a self-contained HTML file
you can open directly without a server?"

This is a 5-second question that saves 5 minutes of failed attempts.

---

## Summary: What I Would Do Differently From the Start

If I were to start this exact project again:

1. **Check the environment first** — Node.js available? If not, plan for bundle delivery.
2. **Define naming conventions** before creating any files.
3. **Build in verified layers** — engine → one element → one track → one transition → effects → full scene.
4. **Audit initial CSS transforms** on every element before writing any motion tracks.
5. **Verify every named reference** (primitive, preset, effect) against its registry immediately after writing it.
6. **Write state checkpoint files** at the end of each major phase.
7. **Keep the plan as a living document** — update it when implementation diverges.
8. **Add console warnings for silent failures** early in development.
9. **Default to bundle.html** as the delivery format for Windows environments.
10. **Build debug UI last**, not first.

None of these are fundamental changes to the architecture or the approach.
They are process disciplines — small habits that compound into significantly
cleaner, faster, and more reliable builds.

---

*Written 2026-03-28. This document exists to make the next mission better.*
