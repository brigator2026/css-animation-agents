export class DebugPanel {
  constructor(engine, containerEl) {
    this.engine = engine;
    this.container = containerEl;
    this.visible = true;
    this.sections = {};
    this.build();
    this.bindEvents();
  }

  build() {
    this.container.innerHTML = '';
    this.container.className = 'debug-panel';

    const header = document.createElement('div');
    header.className = 'debug-header';
    header.innerHTML = `<span>Agent Debug</span><button class="debug-toggle">\u2212</button>`;
    this.container.appendChild(header);

    const body = document.createElement('div');
    body.className = 'debug-body';

    const sectionDefs = [
      { id: 'timeline', label: 'Timeline Agent' },
      { id: 'state', label: 'State Manager' },
      { id: 'motion', label: 'Motion Agent' },
      { id: 'transition', label: 'Transition Agent' },
      { id: 'effects', label: 'Effects Agent' },
      { id: 'scene', label: 'Scene Agent' },
      { id: 'renderer', label: 'Renderer' },
      { id: 'guides', label: 'Guides Agent', controls: true },
    ];

    for (const def of sectionDefs) {
      const section = document.createElement('div');
      section.className = 'debug-section';

      if (def.controls) {
        // Guides section gets interactive checkboxes instead of a pre
        section.innerHTML = `<div class="debug-section-title">${def.label}</div>`;
        const panel = document.createElement('div');
        panel.className = 'guides-controls';

        const toggles = [
          { key: 'center',   label: 'Center Crosshair', method: 'setShowCenter',   default: true  },
          { key: 'thirds',   label: 'Rule of Thirds',   method: 'setShowThirds',   default: true  },
          { key: 'safeArea', label: 'Safe Area',         method: 'setShowSafeArea', default: true  },
          { key: 'grid',     label: 'Dense Grid',        method: 'setShowGrid',     default: false },
        ];

        for (const t of toggles) {
          const row = document.createElement('label');
          row.className = 'guides-toggle-row';

          const cb = document.createElement('input');
          cb.type    = 'checkbox';
          cb.checked = t.default;
          cb.dataset.guideKey = t.key;

          cb.addEventListener('change', () => {
            const agent = this.engine.getAgent('guides');
            if (agent) agent[t.method](cb.checked);
          });

          row.append(cb, document.createTextNode(' ' + t.label));
          panel.appendChild(row);
        }

        section.appendChild(panel);
        this.sections[def.id] = null; // no pre to update
      } else {
        section.innerHTML = `<div class="debug-section-title">${def.label}</div><pre class="debug-data"></pre>`;
        this.sections[def.id] = section.querySelector('.debug-data');
      }

      body.appendChild(section);
    }

    this.container.appendChild(body);
    this.bodyEl = body;
    this.toggleBtn = header.querySelector('.debug-toggle');
  }

  bindEvents() {
    this.toggleBtn.addEventListener('click', () => {
      this.visible = !this.visible;
      this.bodyEl.style.display = this.visible ? 'block' : 'none';
      this.toggleBtn.textContent = this.visible ? '\u2212' : '+';
    });

    this.engine.on('frame', (data) => this.update(data));
    this.engine.on('seek', (data) => this.update(data));
    this.engine.on('stop', () => this.update({ frame: 0, time: 0, state: { name: 'idle' } }));
  }

  update(data) {
    if (!this.visible) return;
    // sections with controls (e.g. guides) have null pre elements — skip them

    const tl = this.engine.getAgent('timeline');
    const sm = this.engine.getAgent('stateManager');
    const motion = this.engine.getAgent('motion');
    const transition = this.engine.getAgent('transition');
    const effects = this.engine.getAgent('effects');
    const scene = this.engine.getAgent('scene');
    const renderer = this.engine.getAgent('renderer');

    this.sections.timeline.textContent = JSON.stringify(tl.frameInfo, null, 1);

    this.sections.state.textContent = JSON.stringify({
      current: sm.getState(),
      defined: sm.listStates(),
      historyLen: sm.getHistory().length,
    }, null, 1);

    this.sections.motion.textContent = JSON.stringify({
      tracks: motion.tracks.size,
      primitives: motion.listPrimitives(),
    }, null, 1);

    this.sections.transition.textContent = JSON.stringify({
      count: transition.transitions.length,
      presets: transition.listPresets(),
    }, null, 1);

    this.sections.effects.textContent = JSON.stringify({
      active: effects.activeEffects.length,
      registered: effects.listEffects(),
    }, null, 1);

    this.sections.scene.textContent = JSON.stringify({
      elements: scene.getLayout().elements.length,
      layers: scene.getLayout().layers,
    }, null, 1);

    this.sections.renderer.textContent = JSON.stringify({
      fps: renderer.currentFps,
      framesRendered: renderer.frameCount,
    }, null, 1);

    // guides section has no pre — state is reflected by the checkboxes themselves
  }

  toggle() {
    this.container.style.display = this.container.style.display === 'none' ? 'block' : 'block';
  }
}
