export class SceneAgent {
  constructor(config, stageEl) {
    this.config = config;
    this.stageEl = stageEl;
    this.layers = new Map();
    this.elements = new Map();
  }

  buildStage() {
    const { width, height } = this.config.stage;
    this.stageEl.style.width = `${width}px`;
    this.stageEl.style.height = `${height}px`;
    this.stageEl.style.position = 'relative';
    this.stageEl.style.overflow = 'hidden';
    this.stageEl.style.background = '#0a0a0f';

    this.config.layers.forEach((layerName, i) => {
      const layer = document.createElement('div');
      layer.className = `layer layer-${layerName}`;
      layer.dataset.layer = layerName;
      layer.style.cssText = `
        position: absolute; inset: 0;
        z-index: ${(i + 1) * 10};
        pointer-events: none;
      `;
      this.stageEl.appendChild(layer);
      this.layers.set(layerName, layer);
    });

    this.buildFocalGuide();
  }

  buildFocalGuide() {
    const { focalArea } = this.config.stage;
    const guide = document.createElement('div');
    guide.className = 'focal-guide';
    guide.style.cssText = `
      position: absolute;
      left: ${focalArea.x}px; top: ${focalArea.y}px;
      width: ${focalArea.width}px; height: ${focalArea.height}px;
      border: 1px dashed rgba(255,255,255,0.1);
      z-index: 999; pointer-events: none;
      display: none;
    `;
    this.stageEl.appendChild(guide);
    this.focalGuide = guide;
  }

  toggleFocalGuide(show) {
    this.focalGuide.style.display = show ? 'block' : 'none';
  }

  getLayer(name) {
    return this.layers.get(name);
  }

  addElement(id, layerName, el) {
    const layer = this.layers.get(layerName);
    if (!layer) return null;
    el.dataset.elementId = id;
    el.style.position = 'absolute';
    el.style.willChange = 'transform, opacity';
    layer.appendChild(el);
    this.elements.set(id, { el, layer: layerName });
    return el;
  }

  removeElement(id) {
    const entry = this.elements.get(id);
    if (entry) {
      entry.el.remove();
      this.elements.delete(id);
    }
  }

  getElement(id) {
    return this.elements.get(id)?.el || null;
  }

  getLayout() {
    return {
      stage: { width: this.config.stage.width, height: this.config.stage.height },
      focalArea: this.config.stage.focalArea,
      layers: [...this.layers.keys()],
      elements: [...this.elements.entries()].map(([id, v]) => ({
        id,
        layer: v.layer,
      })),
    };
  }
}
