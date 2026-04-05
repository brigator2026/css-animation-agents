export class EffectsAgent {
  constructor(config) {
    this.config = config;
    this.activeEffects = [];
    this.effectRegistry = new Map();
    this.registerBuiltins();
  }

  registerBuiltins() {
    this.registerEffect('glow', (t, params = {}) => {
      const color = params.color || 'rgba(255,255,255,0.6)';
      const size = params.size || 20;
      const pulse = Math.sin(t * Math.PI * 2) * 0.5 + 0.5;
      return { boxShadow: `0 0 ${size * pulse}px ${color}`, styles: {} };
    });

    this.registerEffect('scanline', (t, params = {}) => {
      const speed = params.speed || 1;
      const y = ((t * speed * 100) % 120) - 10;
      return {
        pseudo: true,
        cssText: `
          position: absolute; left: 0; right: 0;
          top: ${y}%; height: 2px;
          background: rgba(255,255,255,0.08);
          pointer-events: none;
        `,
      };
    });

    this.registerEffect('vignette', (t, params = {}) => {
      const intensity = params.intensity || 0.5;
      return {
        styles: {
          boxShadow: `inset 0 0 ${80 * intensity}px ${40 * intensity}px rgba(0,0,0,${intensity})`,
        },
      };
    });

    this.registerEffect('colorShift', (t, params = {}) => {
      const amount = params.amount || 30;
      return {
        styles: {
          filter: `hue-rotate(${Math.sin(t * Math.PI * 2) * amount}deg)`,
        },
      };
    });

    this.registerEffect('flash', (t, params = {}) => {
      const color = params.color || 'rgba(255,255,255,0.8)';
      const decay = Math.max(0, 1 - t * 3);
      return {
        overlay: true,
        cssText: `
          position: absolute; inset: 0;
          background: ${color};
          opacity: ${decay};
          pointer-events: none;
          mix-blend-mode: screen;
        `,
      };
    });

    this.registerEffect('particles', (t, params = {}) => {
      const count = params.count || 8;
      const spread = params.spread || 100;
      const particleData = [];
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + t * 2;
        const radius = spread * t;
        particleData.push({
          x: Math.cos(angle) * radius,
          y: Math.sin(angle) * radius - t * 40,
          opacity: Math.max(0, 1 - t),
          scale: 1 - t * 0.5,
        });
      }
      return { particles: particleData };
    });

    this.registerEffect('chromatic', (t, params = {}) => {
      const offset = (params.offset || 3) * (Math.sin(t * Math.PI * 4) * 0.5 + 0.5);
      return {
        styles: {
          textShadow: `${offset}px 0 rgba(255,0,0,0.5), ${-offset}px 0 rgba(0,0,255,0.5)`,
          filter: `drop-shadow(${offset}px 0 rgba(255,0,0,0.3)) drop-shadow(${-offset}px 0 rgba(0,0,255,0.3))`,
        },
      };
    });

    this.registerEffect('bubbles', (t, params = {}) => {
      const count = params.count || 12;
      const spread = params.spread || 380;
      const cx = params.cx || 960;
      const cy = params.cy || 540;
      const particles = [];
      for (let i = 0; i < count; i++) {
        const phase = (i / count) * Math.PI * 2;
        const angle = phase + t * Math.PI * 2 * (0.5 + (i % 3) * 0.2);
        const r = spread * (0.4 + 0.6 * Math.sin(phase + t * Math.PI));
        const size = 20 + (i % 5) * 18;
        particles.push({
          x: cx + Math.cos(angle) * r,
          y: cy + Math.sin(angle) * r * 0.6,
          opacity: Math.max(0, 0.15 + Math.sin(phase + t * Math.PI * 2) * 0.1),
          size,
          color: `rgba(212,160,74,${0.12 + (i % 3) * 0.06})`,
        });
      }
      return { particles };
    });

    this.registerEffect('ring', (t, params = {}) => {
      const size = params.size || 700;
      const pulse = Math.sin(t * Math.PI * 4) * 0.5 + 0.5;
      const scale = 1 + pulse * 0.08;
      const opacity = 0.4 + pulse * 0.3;
      return {
        overlay: true,
        cssText: `
          position: absolute; left: 50%; top: 50%;
          width: ${size}px; height: ${size}px;
          margin-left: ${-size / 2}px; margin-top: ${-size / 2}px;
          border-radius: 50%;
          border: 3px solid rgba(212,160,74,${opacity.toFixed(3)});
          box-shadow: 0 0 40px rgba(212,160,74,0.3), inset 0 0 40px rgba(212,160,74,0.15);
          transform: scale(${scale.toFixed(4)}); pointer-events: none;
        `,
      };
    });
  }

  registerEffect(name, fn) {
    this.effectRegistry.set(name, fn);
  }

  addEffect(def) {
    const effect = {
      id: def.id || `fx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: def.name,
      targetId: def.targetId || null,
      startFrame: def.startFrame,
      endFrame: def.endFrame,
      params: def.params || {},
      layer: def.layer || 'effects',
    };
    this.activeEffects.push(effect);
    this.activeEffects.sort((a, b) => a.startFrame - b.startFrame);
    return effect.id;
  }

  removeEffect(id) {
    this.activeEffects = this.activeEffects.filter((e) => e.id !== id);
  }

  compute(frame, time, state) {
    const results = {};

    for (const fx of this.activeEffects) {
      if (frame >= fx.startFrame && frame <= fx.endFrame) {
        const t = (frame - fx.startFrame) / (fx.endFrame - fx.startFrame || 1);
        const fn = this.effectRegistry.get(fx.name);
        if (fn) {
          const data = fn(t, fx.params);
          const key = fx.targetId || `__stage_${fx.id}`;
          results[key] = { ...(results[key] || {}), effect: fx.name, ...data };
        }
      }
    }

    return results;
  }

  listEffects() {
    return [...this.effectRegistry.keys()];
  }
}
