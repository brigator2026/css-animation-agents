export class GuidesAgent {
  constructor(config, stageEl) {
    this.config = config;
    this.stageEl = stageEl;

    // Toggles — center and thirds on by default, others off
    this.showCenter   = true;
    this.showThirds   = true;
    this.showSafeArea = true;
    this.showGrid     = false;

    this.overlayEl    = null;
    this.guideEls     = {};
    this.resizeObserver = null;

    this._build();
    this._watchResize();
  }

  // ─── Private: DOM construction ──────────────────────────────────────────────

  _build() {
    const overlay = document.createElement('div');
    overlay.className = 'guides-overlay';
    overlay.style.cssText = `
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 9999;
      overflow: hidden;
    `;
    this.stageEl.appendChild(overlay);
    this.overlayEl = overlay;

    this.guideEls = {
      center:   this._buildCenter(),
      thirds:   this._buildThirds(),
      safeArea: this._buildSafeArea(),
      grid:     this._buildGrid(),
      subject:  this._buildSubjectBox(),
    };

    for (const [key, el] of Object.entries(this.guideEls)) {
      overlay.appendChild(el);
    }

    this._applyVisibility();
  }

  _line(axis, pct, opts = {}) {
    const el = document.createElement('div');
    const color = opts.color || 'rgba(255,255,255,0.18)';
    const thickness = opts.thickness || 1;
    if (axis === 'v') {
      el.style.cssText = `
        position: absolute;
        top: 0; bottom: 0;
        left: ${pct}%;
        width: ${thickness}px;
        background: ${color};
        transform: translateX(-50%);
      `;
    } else {
      el.style.cssText = `
        position: absolute;
        left: 0; right: 0;
        top: ${pct}%;
        height: ${thickness}px;
        background: ${color};
        transform: translateY(-50%);
      `;
    }
    return el;
  }

  _buildCenter() {
    const group = document.createElement('div');
    group.className = 'guide-center';
    group.style.cssText = 'position: absolute; inset: 0; pointer-events: none;';

    const vLine = this._line('v', 50, { color: 'rgba(255,255,255,0.25)', thickness: 1 });
    const hLine = this._line('h', 50, { color: 'rgba(255,255,255,0.25)', thickness: 1 });

    // Small crosshair dot at exact center
    const dot = document.createElement('div');
    dot.style.cssText = `
      position: absolute;
      left: 50%; top: 50%;
      width: 6px; height: 6px;
      transform: translate(-50%, -50%);
      border: 1px solid rgba(255,255,255,0.5);
      border-radius: 50%;
    `;

    group.append(vLine, hLine, dot);
    return group;
  }

  _buildThirds() {
    const group = document.createElement('div');
    group.className = 'guide-thirds';
    group.style.cssText = 'position: absolute; inset: 0; pointer-events: none;';

    const thirds = [33.333, 66.666];
    for (const pct of thirds) {
      group.appendChild(this._line('v', pct, { color: 'rgba(255,220,100,0.15)' }));
      group.appendChild(this._line('h', pct, { color: 'rgba(255,220,100,0.15)' }));
    }

    // Accent the four power points
    for (const x of thirds) {
      for (const y of thirds) {
        const pt = document.createElement('div');
        pt.style.cssText = `
          position: absolute;
          left: ${x}%; top: ${y}%;
          width: 7px; height: 7px;
          transform: translate(-50%, -50%);
          border: 1px solid rgba(255,220,100,0.45);
          border-radius: 50%;
        `;
        group.appendChild(pt);
      }
    }

    return group;
  }

  _buildSafeArea() {
    const group = document.createElement('div');
    group.className = 'guide-safe-area';
    group.style.cssText = 'position: absolute; inset: 0; pointer-events: none;';

    const { focalArea } = this.config.stage;
    const { width, height } = this.config.stage;

    const left   = (focalArea.x / width)  * 100;
    const top    = (focalArea.y / height) * 100;
    const right  = ((width  - focalArea.x - focalArea.width)  / width)  * 100;
    const bottom = ((height - focalArea.y - focalArea.height) / height) * 100;

    const rect = document.createElement('div');
    rect.style.cssText = `
      position: absolute;
      left: ${left}%; top: ${top}%;
      right: ${right}%; bottom: ${bottom}%;
      border: 1px dashed rgba(80,200,255,0.3);
      border-radius: 2px;
    `;

    const label = document.createElement('div');
    label.textContent = 'SAFE AREA';
    label.style.cssText = `
      position: absolute;
      top: 3px; left: 6px;
      font: 500 8px/1 'SF Mono', 'Consolas', monospace;
      letter-spacing: 1px;
      color: rgba(80,200,255,0.4);
      text-transform: uppercase;
      pointer-events: none;
    `;
    rect.appendChild(label);

    group.appendChild(rect);
    return group;
  }

  _buildGrid() {
    const group = document.createElement('div');
    group.className = 'guide-grid';
    group.style.cssText = 'position: absolute; inset: 0; pointer-events: none;';

    const cols = 12;
    const rows = 8;

    for (let c = 1; c < cols; c++) {
      group.appendChild(this._line('v', (c / cols) * 100, { color: 'rgba(255,255,255,0.05)' }));
    }
    for (let r = 1; r < rows; r++) {
      group.appendChild(this._line('h', (r / rows) * 100, { color: 'rgba(255,255,255,0.05)' }));
    }

    return group;
  }

  _buildSubjectBox() {
    const group = document.createElement('div');
    group.className = 'guide-subject-box';
    group.style.cssText = 'position: absolute; inset: 0; pointer-events: none; display: none;';

    const box = document.createElement('div');
    box.className = 'guide-subject-inner';
    box.style.cssText = `
      position: absolute;
      border: 1px solid rgba(255,100,180,0.5);
      border-radius: 2px;
    `;

    const label = document.createElement('div');
    label.className = 'guide-subject-label';
    label.style.cssText = `
      position: absolute;
      top: -16px; left: 0;
      font: 500 8px/1 'SF Mono', 'Consolas', monospace;
      letter-spacing: 0.5px;
      color: rgba(255,100,180,0.6);
      white-space: nowrap;
    `;
    box.appendChild(label);
    group.appendChild(box);

    this._subjectBox = box;
    this._subjectLabel = label;
    return group;
  }

  // ─── Private: visibility sync ───────────────────────────────────────────────

  _applyVisibility() {
    this.guideEls.center.style.display   = this.showCenter   ? 'block' : 'none';
    this.guideEls.thirds.style.display   = this.showThirds   ? 'block' : 'none';
    this.guideEls.safeArea.style.display = this.showSafeArea ? 'block' : 'none';
    this.guideEls.grid.style.display     = this.showGrid     ? 'block' : 'none';
  }

  // ─── Private: resize watcher ────────────────────────────────────────────────

  _watchResize() {
    if (typeof ResizeObserver === 'undefined') return;

    this.resizeObserver = new ResizeObserver(() => {
      // Safe-area rect is percentage-based so it auto-adjusts.
      // Nothing to recalculate unless we store pixel bounds externally.
    });
    this.resizeObserver.observe(this.stageEl);
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  /**
   * Toggle the center crosshair.
   * @param {boolean} value
   */
  setShowCenter(value) {
    this.showCenter = Boolean(value);
    this.guideEls.center.style.display = this.showCenter ? 'block' : 'none';
  }

  /**
   * Toggle the rule-of-thirds grid.
   * @param {boolean} value
   */
  setShowThirds(value) {
    this.showThirds = Boolean(value);
    this.guideEls.thirds.style.display = this.showThirds ? 'block' : 'none';
  }

  /**
   * Toggle the safe-area rectangle.
   * @param {boolean} value
   */
  setShowSafeArea(value) {
    this.showSafeArea = Boolean(value);
    this.guideEls.safeArea.style.display = this.showSafeArea ? 'block' : 'none';
  }

  /**
   * Toggle the dense 12-column / 8-row grid.
   * @param {boolean} value
   */
  setShowGrid(value) {
    this.showGrid = Boolean(value);
    this.guideEls.grid.style.display = this.showGrid ? 'block' : 'none';
  }

  /**
   * Show a labelled bounding box around a specific element on the stage.
   * Call with null to hide.
   * @param {string|null} elementId  — data-element-id value on the target DOM element
   * @param {string} [label]
   */
  setSubjectElement(elementId, label = '') {
    if (!elementId) {
      this.guideEls.subject.style.display = 'none';
      return;
    }

    const target = this.stageEl.querySelector(`[data-element-id="${elementId}"]`);
    if (!target) return;

    const stageRect  = this.stageEl.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();

    const x = targetRect.left - stageRect.left;
    const y = targetRect.top  - stageRect.top;
    const w = targetRect.width;
    const h = targetRect.height;

    this._subjectBox.style.left   = `${x}px`;
    this._subjectBox.style.top    = `${y}px`;
    this._subjectBox.style.width  = `${w}px`;
    this._subjectBox.style.height = `${h}px`;
    this._subjectLabel.textContent = label || elementId;

    this.guideEls.subject.style.display = 'block';
  }

  /**
   * Show a bounding box using explicit pixel coordinates on the stage.
   * @param {{ x, y, width, height }} bounds
   * @param {string} [label]
   */
  setSubjectBounds(bounds, label = '') {
    if (!bounds) { this.guideEls.subject.style.display = 'none'; return; }

    this._subjectBox.style.left   = `${bounds.x}px`;
    this._subjectBox.style.top    = `${bounds.y}px`;
    this._subjectBox.style.width  = `${bounds.width}px`;
    this._subjectBox.style.height = `${bounds.height}px`;
    this._subjectLabel.textContent = label;

    this.guideEls.subject.style.display = 'block';
  }

  /**
   * Show or hide all guides at once.
   * @param {boolean} value
   */
  setVisible(value) {
    this.overlayEl.style.display = value ? 'block' : 'none';
  }

  /**
   * Snapshot of current toggle state (used by DebugPanel).
   */
  get state() {
    return {
      center:   this.showCenter,
      thirds:   this.showThirds,
      safeArea: this.showSafeArea,
      grid:     this.showGrid,
    };
  }

  destroy() {
    if (this.resizeObserver) this.resizeObserver.disconnect();
    this.overlayEl?.remove();
  }
}
