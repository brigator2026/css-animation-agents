export class MotionAgent {
  constructor(config) {
    this.config = config;
    this.tracks = new Map();
    this.primitives = this.buildPrimitives();
  }

  buildPrimitives() {
    return {
      enter: {
        fadeIn: (t) => ({ opacity: t }),
        slideUp: (t) => ({ transform: `translateY(${(1 - t) * 60}px)`, opacity: t }),
        slideLeft: (t) => ({ transform: `translateX(${(1 - t) * 80}px)`, opacity: t }),
        scaleIn: (t) => ({ transform: `scale(${0.5 + t * 0.5})`, opacity: t }),
        zoomBurst: (t) => ({ transform: `scale(${0.3 + t * 0.7}) rotate(${(1 - t) * 15}deg)`, opacity: t }),
        riseIn: (t) => ({ transform: `translateY(${(1 - t) * 200}px)`, opacity: t }),
        slideFromLeft: (t) => ({ transform: `translateX(${(1 - t) * -400}px)`, opacity: t }),
        slideFromRight: (t) => ({ transform: `translateX(${(1 - t) * 400}px)`, opacity: t }),
        expandIn: (t) => ({ transform: `scale(${0.6 + t * 0.4}) translateY(${(1 - t) * 60}px)`, opacity: t }),
      },
      exit: {
        fadeOut: (t) => ({ opacity: 1 - t }),
        slideDown: (t) => ({ transform: `translateY(${t * 60}px)`, opacity: 1 - t }),
        slideRight: (t) => ({ transform: `translateX(${t * 80}px)`, opacity: 1 - t }),
        scaleOut: (t) => ({ transform: `scale(${1 - t * 0.5})`, opacity: 1 - t }),
        dissolve: (t) => ({ opacity: 1 - t, filter: `blur(${t * 8}px)` }),
        blurStretch: (t) => ({ transform: `scaleY(${1 + t * 0.4})`, filter: `blur(${t * 16}px)`, opacity: 1 - t }),
        shrinkFade: (t) => ({ transform: `scale(${1 - t * 0.5})`, filter: `blur(${t * 10}px)`, opacity: 1 - t }),
        slideOutDown: (t) => ({ transform: `translateY(${t * 200}px)`, opacity: 1 - t }),
      },
      idle: {
        breathe: (t) => ({ transform: `scale(${1 + Math.sin(t * Math.PI * 2) * 0.02})` }),
        float: (t) => ({ transform: `translateY(${Math.sin(t * Math.PI * 2) * 4}px)` }),
        pulse: (t) => ({ opacity: 0.8 + Math.sin(t * Math.PI * 2) * 0.2 }),
        sway: (t) => ({ transform: `rotate(${Math.sin(t * Math.PI * 2) * 2}deg)` }),
        floatBig: (t) => ({ transform: `translateY(${Math.sin(t * Math.PI * 2) * 12}px)` }),
        energeticSway: (t) => ({ transform: `rotate(${Math.sin(t * Math.PI * 2) * 4}deg) translateY(${Math.sin(t * Math.PI * 2) * 8}px)` }),
        scalePulse: (t) => ({ transform: `scale(${1 + Math.sin(t * Math.PI * 2) * 0.05})` }),
      },
      distortion: {
        glitch: (t) => ({
          transform: `translate(${(Math.random() - 0.5) * 4 * t}px, ${(Math.random() - 0.5) * 4 * t}px)`,
          filter: `hue-rotate(${t * 90}deg)`,
        }),
        warp: (t) => ({ transform: `skewX(${Math.sin(t * Math.PI * 4) * 5}deg) scaleY(${1 + Math.sin(t * Math.PI * 6) * 0.05})` }),
        shake: (t) => ({ transform: `translateX(${Math.sin(t * Math.PI * 20) * 3 * (1 - t)}px)` }),
      },
    };
  }

  addTrack(elementId, keyframes) {
    if (!this.tracks.has(elementId)) {
      this.tracks.set(elementId, []);
    }
    this.tracks.get(elementId).push(...keyframes);
    this.tracks.get(elementId).sort((a, b) => a.startFrame - b.startFrame);
  }

  removeTrack(elementId) {
    this.tracks.delete(elementId);
  }

  getPrimitive(category, name) {
    return this.primitives[category]?.[name] || null;
  }

  compute(frame, time, state) {
    const results = {};

    for (const [elementId, keyframes] of this.tracks) {
      for (const kf of keyframes) {
        if (frame >= kf.startFrame && frame <= kf.endFrame) {
          const localProgress = (frame - kf.startFrame) / (kf.endFrame - kf.startFrame || 1);
          const easedProgress = this.applyEasing(localProgress, kf.easing || 'easeInOut');

          let styles;
          if (kf.primitive) {
            const fn = this.getPrimitive(kf.primitive.category, kf.primitive.name);
            styles = fn ? fn(easedProgress) : {};
          } else if (kf.compute) {
            styles = kf.compute(easedProgress, frame, time);
          } else {
            styles = this.interpolateProps(kf.from || {}, kf.to || {}, easedProgress);
          }

          results[elementId] = { ...(results[elementId] || {}), ...styles };
        }
      }
    }

    return results;
  }

  interpolateProps(from, to, t) {
    const result = {};
    for (const key of Object.keys(to)) {
      const a = parseFloat(from[key]) || 0;
      const b = parseFloat(to[key]) || 0;
      const unit = String(to[key]).replace(/[\d.-]/g, '') || '';
      result[key] = `${a + (b - a) * t}${unit}`;
    }
    return result;
  }

  applyEasing(t, type) {
    switch (type) {
      case 'linear': return t;
      case 'easeIn': return t * t;
      case 'easeOut': return t * (2 - t);
      case 'easeInOut': return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
      case 'easeInCubic': return t * t * t;
      case 'easeOutCubic': return (--t) * t * t + 1;
      case 'bounce': {
        if (t < 1 / 2.75) return 7.5625 * t * t;
        if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
        if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
        return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
      }
      default: return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    }
  }

  listPrimitives() {
    const list = {};
    for (const [cat, prims] of Object.entries(this.primitives)) {
      list[cat] = Object.keys(prims);
    }
    return list;
  }
}
