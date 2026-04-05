import { Engine } from './core/engine.js';
import { Config } from './core/config.js';
import { TimelineControls } from './ui/timelineControls.js';
import { DebugPanel } from './ui/debugPanel.js';

const engine = new Engine();

// ─── Stage viewport scaling ──────────────────────────────────────────────────

function fitStage(stageEl) {
  const wrapper = stageEl.parentElement;
  const scale = Math.min(
    (wrapper.clientWidth  - 24) / Config.stage.width,
    (wrapper.clientHeight - 24) / Config.stage.height
  );
  stageEl.style.position    = 'absolute';
  stageEl.style.left        = '50%';
  stageEl.style.top         = '50%';
  stageEl.style.marginLeft  = `${-Config.stage.width  / 2}px`;
  stageEl.style.marginTop   = `${-Config.stage.height / 2}px`;
  stageEl.style.transform   = `scale(${scale})`;
  stageEl.style.transformOrigin = 'center center';
}

// ─── Bootstrap ───────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  const stageEl    = document.getElementById('stage');
  const controlsEl = document.getElementById('timeline-controls');
  const debugEl    = document.getElementById('debug-panel');

  engine.init(stageEl);

  fitStage(stageEl);
  window.addEventListener('resize', () => fitStage(stageEl));

  const controls = new TimelineControls(engine, controlsEl);
  const debug    = new DebugPanel(engine, debugEl);

  setupScene(engine, controls);

  // Show composition guides by default
  const guides = engine.getAgent('guides');
  guides.setShowCenter(true);
  guides.setShowThirds(true);
  guides.setShowSafeArea(true);
  guides.setShowGrid(false);

  window.__engine   = engine;
  window.__controls = controls;
  window.__debug    = debug;
});

// ─── Scene setup ─────────────────────────────────────────────────────────────

function setupScene(engine, controls) {
  const scene        = engine.getAgent('scene');
  const motion       = engine.getAgent('motion');
  const transition   = engine.getAgent('transition');
  const effects      = engine.getAgent('effects');
  const stateManager = engine.getAgent('stateManager');
  const timeline     = engine.getAgent('timeline');

  const W  = Config.stage.width;   // 1920
  const H  = Config.stage.height;  // 1080

  // ── Helper: center a WxH element in pixels ──────────────────────────────
  const cx = (w) => Math.round((W - w) / 2);
  const cy = (h) => Math.round((H - h) / 2);

  // ── 1. Create DOM elements ───────────────────────────────────────────────

  // Background
  const bgEl = document.createElement('div');
  bgEl.style.cssText = `
    position: absolute; inset: 0;
    background: radial-gradient(ellipse at 55% 45%, #171728 0%, #0a0a12 100%);
  `;
  scene.addElement('bg', 'background', bgEl);

  // Shape 1 — large circle, sage green
  const s1W = 600, s1H = 600;
  const sh1 = document.createElement('div');
  sh1.style.cssText = `
    width: ${s1W}px; height: ${s1H}px;
    left: ${cx(s1W)}px; top: ${cy(s1H)}px;
    border-radius: 50%;
    background: radial-gradient(circle at 38% 35%, #c8dfc8 0%, #8fbc8f 45%, #5a9b5a 100%);
    opacity: 0;
  `;
  scene.addElement('shape1', 'subject', sh1);

  // Shape 2 — large rounded square, slate blue
  const s2W = 700, s2H = 700;
  const sh2 = document.createElement('div');
  sh2.style.cssText = `
    width: ${s2W}px; height: ${s2H}px;
    left: ${cx(s2W)}px; top: ${cy(s2H)}px;
    border-radius: 28px;
    background: linear-gradient(140deg, #5a7fbf 0%, #3d5c8a 60%, #2c4268 100%);
    opacity: 0;
  `;
  scene.addElement('shape2', 'subject', sh2);

  // Shape 3 — wide rectangle, warm cream
  const s3W = 1100, s3H = 380;
  const sh3 = document.createElement('div');
  sh3.style.cssText = `
    width: ${s3W}px; height: ${s3H}px;
    left: ${cx(s3W)}px; top: ${cy(s3H)}px;
    border-radius: 16px;
    background: linear-gradient(120deg, #f0e6d2 0%, #e8dcc8 50%, #d8c8a8 100%);
    opacity: 0;
  `;
  scene.addElement('shape3', 'subject', sh3);

  // Shape 4 — square rotated 45° = diamond, dusty mauve
  const s4W = 580, s4H = 580;
  const sh4 = document.createElement('div');
  sh4.style.cssText = `
    width: ${s4W}px; height: ${s4H}px;
    left: ${cx(s4W)}px; top: ${cy(s4H)}px;
    border-radius: 12px;
    background: linear-gradient(135deg, #d4b0b8 0%, #c89fa3 50%, #a87880 100%);
    transform: rotate(45deg);
    opacity: 0;
  `;
  scene.addElement('shape4', 'subject', sh4);

  // Shape 5 — wide ellipse, desaturated teal
  const s5W = 900, s5H = 520;
  const sh5 = document.createElement('div');
  sh5.style.cssText = `
    width: ${s5W}px; height: ${s5H}px;
    left: ${cx(s5W)}px; top: ${cy(s5H)}px;
    border-radius: 50%;
    background: linear-gradient(145deg, #6fb3b8 0%, #5f9ea0 50%, #3d7f82 100%);
    opacity: 0;
  `;
  scene.addElement('shape5', 'subject', sh5);

  // Shape 6 — hexagonal via clip-path, warm amber
  const s6W = 650, s6H = 650;
  const sh6 = document.createElement('div');
  sh6.style.cssText = `
    width: ${s6W}px; height: ${s6H}px;
    left: ${cx(s6W)}px; top: ${cy(s6H)}px;
    clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
    background: linear-gradient(135deg, #e8b864 0%, #d4a04a 50%, #b88030 100%);
    opacity: 0;
  `;
  scene.addElement('shape6', 'subject', sh6);

  // Text final — full stage div, flex-centered
  const txtEl = document.createElement('div');
  txtEl.className = 'text-reveal';
  txtEl.textContent = 'MOTION & COMPOSITION';
  txtEl.style.cssText = `
    width: ${W}px; height: ${H}px;
    left: 0; top: 0;
    opacity: 0;
    clip-path: inset(0 100% 0 0);
  `;
  scene.addElement('textFinal', 'overlay', txtEl);

  // ── 2. Define states ─────────────────────────────────────────────────────

  const states = ['state1','state2','state3','state4','state5','state6','finale'];
  states.forEach((name, i) => {
    stateManager.defineState(name, { data: { index: i, label: name } });
  });

  const stateFrames = [
    [0, 150],
    [150, 300],
    [300, 440],
    [440, 580],
    [580, 700],
    [700, 840],
    [840, 900],
  ];

  stateFrames.forEach(([start, end], i) => {
    stateManager.addRule({
      fromState: '*',
      toState: states[i],
      condition: (f) => f >= start && f < end,
      priority: 1,
    });
  });

  // ── 3. Motion tracks ─────────────────────────────────────────────────────

  // shape1: riseIn (0-60) → floatBig (60-110) → blurStretch (110-140)
  motion.addTrack('shape1', [
    { startFrame: 0,   endFrame: 60,  primitive: { category: 'enter', name: 'riseIn' },       easing: 'easeOutCubic' },
    { startFrame: 60,  endFrame: 110, primitive: { category: 'idle',  name: 'floatBig' },      easing: 'linear' },
    { startFrame: 110, endFrame: 140, primitive: { category: 'exit',  name: 'blurStretch' },   easing: 'easeIn' },
  ]);

  // shape2: slideFromRight (150-210) → energeticSway (210-260)
  motion.addTrack('shape2', [
    { startFrame: 150, endFrame: 210, primitive: { category: 'enter', name: 'slideFromRight' }, easing: 'easeOutCubic' },
    { startFrame: 210, endFrame: 260, primitive: { category: 'idle',  name: 'energeticSway' },  easing: 'linear' },
  ]);

  // shape3: expandIn (300-360) → breathe (360-400)
  motion.addTrack('shape3', [
    { startFrame: 300, endFrame: 360, primitive: { category: 'enter', name: 'expandIn' }, easing: 'easeOutCubic' },
    { startFrame: 360, endFrame: 400, primitive: { category: 'idle',  name: 'breathe' },  easing: 'linear' },
  ]);

  // shape4: custom tracks baking in rotate(45deg) to preserve diamond orientation
  motion.addTrack('shape4', [
    {
      startFrame: 440, endFrame: 500, easing: 'easeOutCubic',
      compute: (t) => ({
        transform: `rotate(45deg) scale(${0.5 + t * 0.5})`,
        opacity: t,
      }),
    },
    {
      startFrame: 500, endFrame: 540, easing: 'linear',
      compute: (t) => ({
        transform: `rotate(45deg) scale(${1 + Math.sin(t * Math.PI * 2) * 0.05})`,
      }),
    },
  ]);

  // shape5: slideFromLeft (580-640) → energeticSway (640-660) → blurStretch (660-690)
  motion.addTrack('shape5', [
    { startFrame: 580, endFrame: 640, primitive: { category: 'enter', name: 'slideFromLeft' }, easing: 'easeOutCubic' },
    { startFrame: 640, endFrame: 660, primitive: { category: 'idle',  name: 'energeticSway' }, easing: 'linear' },
    { startFrame: 660, endFrame: 690, primitive: { category: 'exit',  name: 'blurStretch' },   easing: 'easeIn' },
  ]);

  // shape6: expandIn (700-760) → floatBig (760-800)
  motion.addTrack('shape6', [
    { startFrame: 700, endFrame: 760, primitive: { category: 'enter', name: 'expandIn' }, easing: 'easeOutCubic' },
    { startFrame: 760, endFrame: 800, primitive: { category: 'idle',  name: 'floatBig' }, easing: 'linear' },
  ]);

  // textFinal: clip-path reveal (840-880) → hold at full opacity → fadeOut (885-900)
  motion.addTrack('textFinal', [
    {
      startFrame: 840, endFrame: 882, easing: 'easeOut',
      compute: (t) => ({
        clipPath: `inset(0 ${((1 - t) * 100).toFixed(2)}% 0 0)`,
        opacity: t < 0.15 ? t / 0.15 : 1,
      }),
    },
    {
      startFrame: 882, endFrame: 900, easing: 'easeIn',
      compute: (t) => ({
        clipPath: 'inset(0 0% 0 0)',
        opacity: 1 - t,
      }),
    },
  ]);

  // ── 4. Transitions ───────────────────────────────────────────────────────

  transition.addTransition({ startFrame: 110, endFrame: 150, outgoingId: 'shape1', incomingId: 'shape2', preset: 'blurCross',        easing: 'easeInOut' });
  transition.addTransition({ startFrame: 260, endFrame: 300, outgoingId: 'shape2', incomingId: 'shape3', preset: 'blurCross',        easing: 'easeInOut' });
  transition.addTransition({ startFrame: 400, endFrame: 440, outgoingId: 'shape3', incomingId: 'shape4', preset: 'distortionFlash',  easing: 'easeInOut' });
  transition.addTransition({ startFrame: 540, endFrame: 580, outgoingId: 'shape4', incomingId: 'shape5', preset: 'zoomThrough',      easing: 'easeInOut' });
  transition.addTransition({ startFrame: 660, endFrame: 700, outgoingId: 'shape5', incomingId: 'shape6', preset: 'glitchCut',        easing: 'easeInOut' });
  transition.addTransition({ startFrame: 800, endFrame: 840, outgoingId: 'shape6', incomingId: 'textFinal', preset: 'dissolve',      easing: 'easeInOut' });

  // ── 5. Effects ───────────────────────────────────────────────────────────

  // Persistent vignette on background
  effects.addEffect({ name: 'vignette', startFrame: 0,   endFrame: 2100, targetId: 'bg', params: { intensity: 0.45 } });

  // Per-shape glow during idle windows
  effects.addEffect({ name: 'glow', startFrame: 60,  endFrame: 110, targetId: 'shape1', params: { color: 'rgba(143,188,143,0.55)', size: 50 } });
  effects.addEffect({ name: 'glow', startFrame: 210, endFrame: 260, targetId: 'shape2', params: { color: 'rgba(74,111,165,0.5)',   size: 50 } });
  effects.addEffect({ name: 'glow', startFrame: 360, endFrame: 400, targetId: 'shape3', params: { color: 'rgba(232,220,200,0.4)', size: 60 } });
  effects.addEffect({ name: 'glow', startFrame: 500, endFrame: 540, targetId: 'shape4', params: { color: 'rgba(212,160,74,0.55)', size: 50 } });
  effects.addEffect({ name: 'glow', startFrame: 640, endFrame: 660, targetId: 'shape5', params: { color: 'rgba(95,158,160,0.5)',  size: 60 } });
  effects.addEffect({ name: 'glow', startFrame: 760, endFrame: 800, targetId: 'shape6', params: { color: 'rgba(212,160,74,0.65)', size: 60 } });

  // Amber pulsing ring — state4 (diamond phase)
  effects.addEffect({ name: 'ring', startFrame: 440, endFrame: 580, params: { size: 750 } });

  // Distortion flash pop at T3 midpoint
  effects.addEffect({ name: 'flash', startFrame: 416, endFrame: 432, params: { color: 'rgba(255,245,220,0.55)' } });

  // Ambient bubbles orbiting focal center — state6
  effects.addEffect({ name: 'bubbles', startFrame: 700, endFrame: 840, params: { count: 14, spread: 390, cx: W / 2, cy: H / 2 } });

  // ── 6. Timeline markers ──────────────────────────────────────────────────

  const markerDefs = [
    [0,   'S1',  '#8fbc8f'],
    [110, 'T1',  '#aaaacc'],
    [150, 'S2',  '#4a6fa5'],
    [260, 'T2',  '#aaaacc'],
    [300, 'S3',  '#e8dcc8'],
    [400, 'T3',  '#aaaacc'],
    [440, 'S4',  '#c89fa3'],
    [540, 'T4',  '#aaaacc'],
    [580, 'S5',  '#5f9ea0'],
    [660, 'T5',  '#aaaacc'],
    [700, 'S6',  '#d4a04a'],
    [800, 'T6',  '#aaaacc'],
    [840, 'FIN', '#ff4466'],
  ];

  markerDefs.forEach(([frame, label, color]) => {
    timeline.addMarker(label, frame);
    controls.addMarkerUI(frame, label, color);
  });

  // ═══════════════════════════════════════════════════════════════════════
  // ── ACT 2: Extended animation (frames 900–2100, seconds 15–35) ─────────
  // ═══════════════════════════════════════════════════════════════════════

  // ── DOM: second text element ─────────────────────────────────────────
  const txt2El = document.createElement('div');
  txt2El.className = 'text-reveal';
  txt2El.textContent = 'CSS · AGENTS';
  txt2El.style.cssText = `
    width: ${W}px; height: ${H}px;
    left: 0; top: 0;
    font-size: 88px;
    color: #667eea;
    text-shadow: 0 0 60px rgba(102,126,234,0.7), 0 0 120px rgba(118,75,162,0.4);
    opacity: 0;
    clip-path: inset(0 100% 0 0);
  `;
  scene.addElement('textFinal2', 'overlay', txt2El);

  // Black fade overlay for outro
  const blackEl = document.createElement('div');
  blackEl.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;';
  scene.addElement('blackFade', 'effects', blackEl);

  // ── New states ────────────────────────────────────────────────────────
  ['scatter','orbit','converge','burst','retrio','finale2','outro'].forEach((name, i) => {
    stateManager.defineState(name, { data: { index: 7 + i, label: name } });
  });

  [
    ['scatter',   900, 1080],
    ['orbit',    1080, 1380],
    ['converge', 1380, 1560],
    ['burst',    1560, 1680],
    ['retrio',   1680, 1860],
    ['finale2',  1860, 2040],
    ['outro',    2040, 2100],
  ].forEach(([name, start, end]) => {
    stateManager.addRule({
      fromState: '*', toState: name,
      condition: (f) => f >= start && f < end,
      priority: 1,
    });
  });

  // ── SCATTER PHASE (900–1080): all 6 shapes enter to gallery positions ──
  // Gallery positions — translate offsets from the centered stage origin
  const scatter = {
    shape1: { tx: -540, ty: -240 },
    shape2: { tx:  540, ty: -220 },
    shape3: { tx:    0, ty:  290 },
    shape4: { tx: -480, ty:  200 },
    shape5: { tx:  420, ty:  160 },
    shape6: { tx:    0, ty: -250 },
  };
  const SS = 0.5; // scatter scale

  [
    ['shape1', 900],
    ['shape2', 910],
    ['shape3', 920],
    ['shape4', 905],
    ['shape5', 915],
    ['shape6', 925],
  ].forEach(([id, sf]) => {
    const ef = sf + 60;
    const { tx, ty } = scatter[id];
    const r4 = id === 'shape4' ? ' rotate(45deg)' : '';

    motion.addTrack(id, [
      // enter from black
      {
        startFrame: sf, endFrame: ef, easing: 'easeOutCubic',
        compute: (t) => ({
          transform: `translate(${tx * t}px, ${ty * t}px) scale(${SS * t})${r4}`,
          opacity: t,
        }),
      },
      // idle at gallery position
      {
        startFrame: ef, endFrame: 1080, easing: 'linear',
        compute: (t) => ({
          transform: `translate(${tx}px, ${ty + Math.sin(t * Math.PI * 2 + (tx / 180)) * 10}px) scale(${SS})${r4}`,
          opacity: 1,
        }),
      },
    ]);
  });

  // ── ORBIT PHASE (1080–1380): shapes orbit center in ellipses ──────────
  const oc = [
    { id: 'shape1', a0: 0,               rX: 380, rY: 230, spd:  1.5, sc: 0.42 },
    { id: 'shape2', a0: Math.PI / 3,     rX: 320, rY: 195, spd: -1.2, sc: 0.40 },
    { id: 'shape3', a0: 2*Math.PI / 3,   rX: 260, rY: 155, spd:  1.0, sc: 0.35 },
    { id: 'shape4', a0: Math.PI,         rX: 420, rY: 250, spd: -1.8, sc: 0.38 },
    { id: 'shape5', a0: 4*Math.PI / 3,   rX: 355, rY: 210, spd:  1.3, sc: 0.38 },
    { id: 'shape6', a0: 5*Math.PI / 3,   rX: 335, rY: 200, spd: -1.0, sc: 0.44 },
  ];

  oc.forEach(({ id, a0, rX, rY, spd, sc }) => {
    const r4 = id === 'shape4' ? ' rotate(45deg)' : '';
    const { tx: fromX, ty: fromY } = scatter[id];

    motion.addTrack(id, [{
      startFrame: 1080, endFrame: 1380, easing: 'linear',
      compute: (t) => {
        const angle = a0 + t * Math.PI * 2 * spd;
        const orbitX = Math.cos(angle) * rX;
        const orbitY = Math.sin(angle) * rY;
        // ease from scatter position into orbit over first 20% of phase
        const b = Math.min(1, t / 0.2);
        const eb = b < 0.5 ? 2*b*b : -1 + (4 - 2*b)*b;
        const x = fromX + (orbitX - fromX) * eb;
        const y = fromY + (orbitY - fromY) * eb;
        const s = SS + (sc - SS) * eb;
        const pulse = 1 + Math.sin(t * Math.PI * 8) * 0.04;
        return {
          transform: `translate(${x}px, ${y}px) scale(${s * pulse})${r4}`,
          opacity: 1,
        };
      },
    }]);
  });

  // ── CONVERGE PHASE (1380–1560): shapes rush to center, vanish ─────────
  oc.forEach(({ id, a0, rX, rY, spd, sc }) => {
    const r4 = id === 'shape4' ? ' rotate(45deg)' : '';
    const endAngle = a0 + Math.PI * 2 * spd; // angle at t=1 of orbit
    const endX = Math.cos(endAngle) * rX;
    const endY = Math.sin(endAngle) * rY;

    motion.addTrack(id, [
      {
        startFrame: 1380, endFrame: 1500, easing: 'easeInCubic',
        compute: (t) => ({
          transform: `translate(${endX * (1-t)}px, ${endY * (1-t)}px) scale(${sc * (1-t)})${r4}`,
          opacity: 1 - t,
        }),
      },
      // stay hidden through burst phase until retrio picks them up
      {
        startFrame: 1500, endFrame: 1680, easing: 'linear',
        compute: () => ({ transform: 'scale(0)', opacity: 0 }),
      },
    ]);
  });

  // ── RETRIO PHASE (1680–1860): shape1 / shape2 / shape6 re-enter large ──

  // shape1: slides in from the left
  motion.addTrack('shape1', [
    {
      startFrame: 1680, endFrame: 1740, easing: 'easeOutCubic',
      compute: (t) => ({
        transform: `translate(${-370 * t}px, 0px) scale(${0.85 * t})`,
        opacity: t,
      }),
    },
    {
      startFrame: 1740, endFrame: 1860, easing: 'linear',
      compute: (t) => ({
        transform: `translate(-370px, ${Math.sin(t * Math.PI * 2) * 15}px) scale(0.85)`,
        opacity: 1,
      }),
    },
  ]);

  // shape2: slides in from the right
  motion.addTrack('shape2', [
    {
      startFrame: 1690, endFrame: 1750, easing: 'easeOutCubic',
      compute: (t) => ({
        transform: `translate(${370 * t}px, 0px) scale(${0.8 * t})`,
        opacity: t,
      }),
    },
    {
      startFrame: 1750, endFrame: 1860, easing: 'linear',
      compute: (t) => ({
        transform: `translate(370px, ${Math.sin(t * Math.PI * 2 + 1) * 12}px) scale(0.8)`,
        opacity: 1,
      }),
    },
  ]);

  // shape6 (hexagon): expands from center, semi-transparent backdrop
  motion.addTrack('shape6', [
    {
      startFrame: 1700, endFrame: 1760, easing: 'easeOutCubic',
      compute: (t) => ({
        transform: `scale(${1.1 * t})`,
        opacity: t * 0.65,
      }),
    },
    {
      startFrame: 1760, endFrame: 1860, easing: 'linear',
      compute: (t) => ({
        transform: `scale(${1.05 + Math.sin(t * Math.PI * 3) * 0.05})`,
        opacity: 0.6 + Math.sin(t * Math.PI * 2) * 0.1,
      }),
    },
  ]);

  // ── FINALE 2 (1860–2040): retrio shapes dissolve, textFinal2 wipes in ──

  // Exit shape1
  motion.addTrack('shape1', [
    {
      startFrame: 1860, endFrame: 1920, easing: 'easeIn',
      compute: (t) => ({
        transform: `translate(-370px, 0) scale(${0.85 * (1-t)})`,
        opacity: 1 - t,
        filter: `blur(${t * 10}px)`,
      }),
    },
    { startFrame: 1920, endFrame: 2100, easing: 'linear', compute: () => ({ opacity: 0 }) },
  ]);

  // Exit shape2
  motion.addTrack('shape2', [
    {
      startFrame: 1870, endFrame: 1930, easing: 'easeIn',
      compute: (t) => ({
        transform: `translate(370px, 0) scale(${0.8 * (1-t)})`,
        opacity: 1 - t,
        filter: `blur(${t * 10}px)`,
      }),
    },
    { startFrame: 1930, endFrame: 2100, easing: 'linear', compute: () => ({ opacity: 0 }) },
  ]);

  // Exit shape6
  motion.addTrack('shape6', [
    {
      startFrame: 1865, endFrame: 1925, easing: 'easeIn',
      compute: (t) => ({
        transform: `scale(${1.05 * (1 - t * 0.5)})`,
        opacity: (1 - t) * 0.65,
        filter: `blur(${t * 8}px)`,
      }),
    },
    { startFrame: 1925, endFrame: 2100, easing: 'linear', compute: () => ({ opacity: 0 }) },
  ]);

  // textFinal2: wipe reveal, hold, then fade out
  motion.addTrack('textFinal2', [
    {
      startFrame: 1920, endFrame: 1980, easing: 'easeOut',
      compute: (t) => ({
        clipPath: `inset(0 ${((1-t) * 100).toFixed(2)}% 0 0)`,
        opacity: t < 0.15 ? t / 0.15 : 1,
      }),
    },
    {
      startFrame: 1980, endFrame: 2040, easing: 'linear',
      compute: () => ({ clipPath: 'inset(0 0% 0 0)', opacity: 1 }),
    },
    {
      startFrame: 2040, endFrame: 2100, easing: 'easeIn',
      compute: (t) => ({ clipPath: 'inset(0 0% 0 0)', opacity: 1 - t }),
    },
  ]);

  // Fade to black at outro
  motion.addTrack('blackFade', [
    {
      startFrame: 2050, endFrame: 2100, easing: 'easeIn',
      compute: (t) => ({ opacity: `${t}` }),
    },
  ]);

  // ── ACT 2 EFFECTS ──────────────────────────────────────────────────────

  // Glow on all shapes during scatter idle
  const glowColors2 = [
    'rgba(143,188,143,0.5)',
    'rgba(74,111,165,0.45)',
    'rgba(232,220,200,0.4)',
    'rgba(212,160,74,0.5)',
    'rgba(95,158,160,0.45)',
    'rgba(232,180,80,0.55)',
  ];
  ['shape1','shape2','shape3','shape4','shape5','shape6'].forEach((id, i) => {
    effects.addEffect({ name: 'glow', startFrame: 970, endFrame: 1080, targetId: id, params: { color: glowColors2[i], size: 40 } });
  });

  // Color shift on all shapes during orbit
  ['shape1','shape2','shape3','shape4','shape5','shape6'].forEach((id) => {
    effects.addEffect({ name: 'colorShift', startFrame: 1200, endFrame: 1380, targetId: id, params: { amount: 25 } });
  });

  // Pulsing ring during converge
  effects.addEffect({ name: 'ring', startFrame: 1380, endFrame: 1560, params: { size: 650 } });

  // Double flash at burst point
  effects.addEffect({ name: 'flash', startFrame: 1555, endFrame: 1582, params: { color: 'rgba(255,240,200,0.65)' } });
  effects.addEffect({ name: 'flash', startFrame: 1560, endFrame: 1592, params: { color: 'rgba(102,126,234,0.45)' } });

  // Glow on retrio shapes
  effects.addEffect({ name: 'glow', startFrame: 1740, endFrame: 1860, targetId: 'shape1', params: { color: 'rgba(143,188,143,0.6)',  size: 60 } });
  effects.addEffect({ name: 'glow', startFrame: 1750, endFrame: 1860, targetId: 'shape2', params: { color: 'rgba(74,111,165,0.55)',  size: 60 } });
  effects.addEffect({ name: 'glow', startFrame: 1760, endFrame: 1860, targetId: 'shape6', params: { color: 'rgba(232,180,80,0.65)',  size: 80 } });

  // Ambient bubbles during retrio + finale2
  effects.addEffect({ name: 'bubbles', startFrame: 1700, endFrame: 2040, params: { count: 16, spread: 440, cx: W/2, cy: H/2 } });

  // Large ring + chromatic during finale2 text
  effects.addEffect({ name: 'ring',      startFrame: 1920, endFrame: 2040, params: { size: 1100 } });
  effects.addEffect({ name: 'chromatic', startFrame: 1980, endFrame: 2040, targetId: 'textFinal2', params: { offset: 5 } });

  // ── ACT 2 TIMELINE MARKERS ─────────────────────────────────────────────
  [
    [ 900, 'S7·ALL',  '#8fbc8f'],
    [1080, 'S8·ORB',  '#667eea'],
    [1380, 'S9·CVG',  '#aaaacc'],
    [1560, 'S10·BST', '#ff4466'],
    [1680, 'S11·TRI', '#d4a04a'],
    [1860, 'S12·FIN', '#764ba2'],
    [2040, 'OUTRO',   '#ff4466'],
  ].forEach(([frame, label, color]) => {
    timeline.addMarker(label, frame);
    controls.addMarkerUI(frame, label, color);
  });

  // Initial render at frame 0
  engine.update();
}
