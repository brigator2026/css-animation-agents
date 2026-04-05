export class Renderer {
  constructor(config, stageEl) {
    this.config = config;
    this.stageEl = stageEl;
    this.frameCount = 0;
    this.fpsHistory = [];
    this.lastFpsTime = performance.now();
    this.effectOverlays = new Map();
    this.particleContainers = new Map();
  }

  render(frameData) {
    const { motion, transitions, effects, frame } = frameData;

    this.applyMotion(motion);
    this.applyTransitions(transitions);
    this.applyEffects(effects);
    this.trackFps();
    this.frameCount++;
  }

  applyMotion(motionData) {
    if (!motionData) return;

    for (const [elementId, styles] of Object.entries(motionData)) {
      const el = this.stageEl.querySelector(`[data-element-id="${elementId}"]`);
      if (!el) continue;
      this.applyStyles(el, styles);
    }
  }

  applyTransitions(transitionData) {
    if (!transitionData) return;

    for (const [elementId, data] of Object.entries(transitionData)) {
      const el = this.stageEl.querySelector(`[data-element-id="${elementId}"]`);
      if (!el) continue;
      const { transitioning, ...styles } = data;
      this.applyStyles(el, styles);
    }
  }

  applyEffects(effectsData) {
    if (!effectsData) return;

    const activeIds = new Set();
    const activeParticleKeys = new Set();

    for (const [key, data] of Object.entries(effectsData)) {
      if (data.styles) {
        const el = this.stageEl.querySelector(`[data-element-id="${key}"]`);
        if (el) this.applyStyles(el, data.styles);
      }

      if (data.overlay || data.pseudo) {
        activeIds.add(key);
        let overlay = this.effectOverlays.get(key);
        if (!overlay) {
          overlay = document.createElement('div');
          overlay.className = 'effect-overlay';
          overlay.dataset.effectId = key;
          const effectsLayer = this.stageEl.querySelector('.layer-effects');
          if (effectsLayer) effectsLayer.appendChild(overlay);
          this.effectOverlays.set(key, overlay);
        }
        overlay.style.cssText = data.cssText || '';
      }

      if (data.boxShadow) {
        const el = this.stageEl.querySelector(`[data-element-id="${key}"]`);
        if (el) el.style.boxShadow = data.boxShadow;
      }

      if (data.particles) {
        this.updateParticles(key, data.particles);
        activeParticleKeys.add(key);
      }
    }

    for (const [key, overlay] of this.effectOverlays) {
      if (!activeIds.has(key)) {
        overlay.remove();
        this.effectOverlays.delete(key);
      }
    }

    for (const [key, container] of this.particleContainers) {
      if (!activeParticleKeys.has(key)) {
        container.remove();
        this.particleContainers.delete(key);
      }
    }
  }

  updateParticles(key, particles) {
    let container = this.particleContainers.get(key);
    if (!container) {
      container = document.createElement('div');
      container.style.cssText = 'position: absolute; inset: 0; pointer-events: none;';
      const effectsLayer = this.stageEl.querySelector('.layer-effects');
      if (effectsLayer) effectsLayer.appendChild(container);
      this.particleContainers.set(key, container);
    }

    while (container.children.length < particles.length) {
      const p = document.createElement('div');
      p.style.cssText = 'position: absolute; border-radius: 50%; pointer-events: none; will-change: transform, opacity;';
      container.appendChild(p);
    }
    while (container.children.length > particles.length) {
      container.removeChild(container.lastChild);
    }

    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const el = container.children[i];
      el.style.left = `${pt.x}px`;
      el.style.top = `${pt.y}px`;
      el.style.width = `${pt.size}px`;
      el.style.height = `${pt.size}px`;
      el.style.opacity = pt.opacity;
      el.style.transform = 'translate(-50%, -50%)';
      el.style.background = pt.color || 'rgba(255,255,255,0.3)';
    }
  }

  applyStyles(el, styles) {
    for (const [prop, value] of Object.entries(styles)) {
      if (prop === 'transform' || prop === 'opacity' || prop === 'filter' ||
          prop === 'clipPath' || prop === 'boxShadow' || prop === 'textShadow') {
        el.style[prop] = value;
      } else {
        el.style[prop] = value;
      }
    }
  }

  trackFps() {
    const now = performance.now();
    this.fpsHistory.push(now);
    while (this.fpsHistory.length > 0 && this.fpsHistory[0] < now - 1000) {
      this.fpsHistory.shift();
    }
  }

  get currentFps() {
    return this.fpsHistory.length;
  }

  clear() {
    for (const [, overlay] of this.effectOverlays) {
      overlay.remove();
    }
    this.effectOverlays.clear();
    for (const [, container] of this.particleContainers) {
      container.remove();
    }
    this.particleContainers.clear();
  }
}
