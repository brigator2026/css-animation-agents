export class TimelineControls {
  constructor(engine, containerEl) {
    this.engine = engine;
    this.container = containerEl;
    this.scrubbing = false;
    this.elements = {};
    this.build();
    this.bindEvents();
  }

  build() {
    this.container.innerHTML = '';
    this.container.className = 'timeline-controls';

    const transport = document.createElement('div');
    transport.className = 'transport';

    const btnStop = this.makeBtn('stop-btn', '\u25A0', 'Stop');
    const btnPlay = this.makeBtn('play-btn', '\u25B6', 'Play');
    const btnPause = this.makeBtn('pause-btn', '\u2759\u2759', 'Pause');
    const btnStepBack = this.makeBtn('step-back-btn', '\u25C0\u2758', '-1 Frame');
    const btnStepFwd = this.makeBtn('step-fwd-btn', '\u2758\u25B6', '+1 Frame');

    transport.append(btnStop, btnStepBack, btnPlay, btnPause, btnStepFwd);

    const timeDisplay = document.createElement('div');
    timeDisplay.className = 'time-display';
    timeDisplay.innerHTML = `
      <span class="current-time">0:00.000</span>
      <span class="frame-counter">F: 0 / 600</span>
      <span class="fps-display">0 FPS</span>
    `;

    const scrubber = document.createElement('div');
    scrubber.className = 'scrubber';

    const track = document.createElement('div');
    track.className = 'scrub-track';

    const filled = document.createElement('div');
    filled.className = 'scrub-filled';

    const head = document.createElement('div');
    head.className = 'scrub-head';

    const markers = document.createElement('div');
    markers.className = 'scrub-markers';

    const ticks = document.createElement('div');
    ticks.className = 'scrub-ticks';
    const totalSec = this.engine.getAgent('timeline')?.totalDuration / 1000 || 10;
    for (let s = 0; s <= totalSec; s++) {
      const tick = document.createElement('div');
      tick.className = 'tick';
      tick.style.left = `${(s / totalSec) * 100}%`;
      tick.dataset.label = `${s}s`;
      ticks.appendChild(tick);
    }

    track.append(filled, head, markers, ticks);
    scrubber.appendChild(track);

    this.container.append(transport, timeDisplay, scrubber);

    this.elements = {
      playBtn: btnPlay,
      pauseBtn: btnPause,
      stopBtn: btnStop,
      stepBackBtn: btnStepBack,
      stepFwdBtn: btnStepFwd,
      currentTime: timeDisplay.querySelector('.current-time'),
      frameCounter: timeDisplay.querySelector('.frame-counter'),
      fpsDisplay: timeDisplay.querySelector('.fps-display'),
      scrubTrack: track,
      scrubFilled: filled,
      scrubHead: head,
      markers,
    };
  }

  makeBtn(cls, text, title) {
    const btn = document.createElement('button');
    btn.className = cls;
    btn.textContent = text;
    btn.title = title;
    return btn;
  }

  bindEvents() {
    const { playBtn, pauseBtn, stopBtn, stepBackBtn, stepFwdBtn, scrubTrack } = this.elements;

    playBtn.addEventListener('click', () => this.engine.play());
    pauseBtn.addEventListener('click', () => this.engine.pause());
    stopBtn.addEventListener('click', () => this.engine.stop());
    stepBackBtn.addEventListener('click', () => {
      this.engine.pause();
      const tl = this.engine.getAgent('timeline');
      tl.scrub(-1);
      this.engine.update();
    });
    stepFwdBtn.addEventListener('click', () => {
      this.engine.pause();
      const tl = this.engine.getAgent('timeline');
      tl.scrub(1);
      this.engine.update();
    });

    const startScrub = (e) => {
      this.scrubbing = true;
      this.engine.pause();
      this.handleScrub(e);
    };

    const moveScrub = (e) => {
      if (!this.scrubbing) return;
      this.handleScrub(e);
    };

    const endScrub = () => {
      this.scrubbing = false;
    };

    scrubTrack.addEventListener('mousedown', startScrub);
    scrubTrack.addEventListener('touchstart', (e) => { e.preventDefault(); startScrub(e.touches[0]); });
    window.addEventListener('mousemove', moveScrub);
    window.addEventListener('touchmove', (e) => moveScrub(e.touches[0]));
    window.addEventListener('mouseup', endScrub);
    window.addEventListener('touchend', endScrub);

    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      switch (e.key) {
        case ' ':
          e.preventDefault();
          this.engine.getAgent('timeline').playing ? this.engine.pause() : this.engine.play();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          this.engine.pause();
          this.engine.getAgent('timeline').scrub(-1, e.shiftKey ? 10 : 1);
          this.engine.update();
          break;
        case 'ArrowRight':
          e.preventDefault();
          this.engine.pause();
          this.engine.getAgent('timeline').scrub(1, e.shiftKey ? 10 : 1);
          this.engine.update();
          break;
        case 'Home':
          e.preventDefault();
          this.engine.seekFrame(0);
          break;
        case 'End':
          e.preventDefault();
          this.engine.seekFrame(this.engine.getAgent('timeline').totalFrames);
          break;
      }
    });

    this.engine.on('frame', () => this.updateDisplay());
    this.engine.on('seek', () => this.updateDisplay());
    this.engine.on('stop', () => this.updateDisplay());
    this.engine.on('play', () => this.updatePlayState(true));
    this.engine.on('pause', () => this.updatePlayState(false));
    this.engine.on('complete', () => this.updatePlayState(false));
  }

  handleScrub(e) {
    const rect = this.elements.scrubTrack.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const totalFrames = this.engine.getAgent('timeline').totalFrames;
    this.engine.seekFrame(Math.round(ratio * totalFrames));
  }

  updateDisplay() {
    const tl = this.engine.getAgent('timeline');
    const renderer = this.engine.getAgent('renderer');
    const info = tl.frameInfo;

    const mins = Math.floor(info.seconds / 60);
    const secs = Math.floor(info.seconds % 60);
    const ms = Math.floor((info.seconds % 1) * 1000);
    this.elements.currentTime.textContent = `${mins}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
    this.elements.frameCounter.textContent = `F: ${info.frame} / ${info.totalFrames}`;
    this.elements.fpsDisplay.textContent = `${renderer.currentFps} FPS`;

    const pct = info.progress * 100;
    this.elements.scrubFilled.style.width = `${pct}%`;
    this.elements.scrubHead.style.left = `${pct}%`;
  }

  updatePlayState(playing) {
    this.elements.playBtn.classList.toggle('active', playing);
    this.elements.pauseBtn.classList.toggle('active', !playing);
    this.updateDisplay();
  }

  addMarkerUI(frame, label, color = '#ff0') {
    const tl = this.engine.getAgent('timeline');
    const pct = (frame / tl.totalFrames) * 100;
    const m = document.createElement('div');
    m.className = 'marker';
    m.style.left = `${pct}%`;
    m.style.borderColor = color;
    m.title = `${label} (F${frame})`;
    this.elements.markers.appendChild(m);
  }
}
