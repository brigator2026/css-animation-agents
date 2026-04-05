export class TransitionAgent {
  constructor(config) {
    this.config = config;
    this.transitions = [];
    this.presets = this.buildPresets();
  }

  buildPresets() {
    return {
      crossfade: (t) => ({
        outgoing: { opacity: 1 - t },
        incoming: { opacity: t },
      }),
      blurCross: (t) => ({
        outgoing: { opacity: 1 - t, filter: `blur(${t * 12}px)` },
        incoming: { opacity: t, filter: `blur(${(1 - t) * 12}px)` },
      }),
      wipeLeft: (t) => ({
        outgoing: { clipPath: `inset(0 0 0 ${t * 100}%)` },
        incoming: { clipPath: `inset(0 ${(1 - t) * 100}% 0 0)` },
      }),
      wipeDown: (t) => ({
        outgoing: { clipPath: `inset(0 0 ${t * 100}% 0)` },
        incoming: { clipPath: `inset(${(1 - t) * 100}% 0 0 0)` },
      }),
      zoomThrough: (t) => ({
        outgoing: { transform: `scale(${1 + t * 2})`, opacity: 1 - t, filter: `blur(${t * 6}px)` },
        incoming: { transform: `scale(${2 - t})`, opacity: t },
      }),
      distortionFlash: (t) => {
        const mid = t < 0.5 ? t * 2 : (1 - t) * 2;
        return {
          outgoing: { opacity: t < 0.5 ? 1 : 1 - (t - 0.5) * 2, filter: `brightness(${1 + mid * 3}) contrast(${1 + mid})` },
          incoming: { opacity: t > 0.5 ? (t - 0.5) * 2 : 0, filter: `brightness(${1 + mid * 2})` },
        };
      },
      glitchCut: (t) => {
        const jitter = Math.random() * 4 - 2;
        return {
          outgoing: {
            opacity: t < 0.4 ? 1 : 0,
            transform: t > 0.2 && t < 0.5 ? `translateX(${jitter}px)` : 'none',
          },
          incoming: {
            opacity: t > 0.4 ? 1 : 0,
            transform: t > 0.4 && t < 0.7 ? `translateX(${jitter}px)` : 'none',
          },
        };
      },
      hardCut: (t) => ({
        outgoing: { opacity: t < 0.5 ? 1 : 0 },
        incoming: { opacity: t >= 0.5 ? 1 : 0 },
      }),
      dissolve: (t) => ({
        outgoing: { opacity: 1 - t, filter: `blur(${t * 8}px)` },
        incoming: { opacity: t },
      }),
    };
  }

  addTransition(def) {
    this.transitions.push({
      startFrame: def.startFrame,
      endFrame: def.endFrame,
      outgoingId: def.outgoingId || null,
      incomingId: def.incomingId || null,
      preset: def.preset || 'crossfade',
      custom: def.custom || null,
      easing: def.easing || 'easeInOut',
    });
    this.transitions.sort((a, b) => a.startFrame - b.startFrame);
  }

  removeTransition(index) {
    this.transitions.splice(index, 1);
  }

  compute(frame, time, state) {
    const results = {};

    for (const tr of this.transitions) {
      if (frame >= tr.startFrame && frame <= tr.endFrame) {
        const raw = (frame - tr.startFrame) / (tr.endFrame - tr.startFrame || 1);
        const t = this.ease(raw, tr.easing);
        const fn = tr.custom || this.presets[tr.preset] || this.presets.crossfade;
        const data = fn(t);

        if (tr.outgoingId && data.outgoing) {
          results[tr.outgoingId] = { ...(results[tr.outgoingId] || {}), ...data.outgoing, transitioning: true };
        }
        if (tr.incomingId && data.incoming) {
          results[tr.incomingId] = { ...(results[tr.incomingId] || {}), ...data.incoming, transitioning: true };
        }
      }
    }

    return results;
  }

  ease(t, type) {
    switch (type) {
      case 'linear': return t;
      case 'easeIn': return t * t;
      case 'easeOut': return t * (2 - t);
      case 'easeInOut': return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
      default: return t;
    }
  }

  listPresets() {
    return Object.keys(this.presets);
  }
}
