export class TimelineAgent {
  constructor(config) {
    this.fps = config.fps;
    this.frameDuration = config.frameDuration;
    this.totalFrames = config.timeline.totalFrames;
    this.totalDuration = config.timeline.totalDuration;
    this.currentFrame = 0;
    this.currentTime = 0;
    this.playing = false;
    this.markers = new Map();
  }

  play() {
    this.playing = true;
  }

  pause() {
    this.playing = false;
  }

  advance(deltaMs) {
    if (!this.playing) return;
    this.currentTime = Math.min(this.currentTime + deltaMs, this.totalDuration);
    this.currentFrame = Math.floor(this.currentTime / this.frameDuration);
    if (this.currentFrame >= this.totalFrames) {
      this.currentFrame = this.totalFrames;
      this.playing = false;
    }
  }

  seek(timeMs) {
    this.currentTime = Math.max(0, Math.min(timeMs, this.totalDuration));
    this.currentFrame = Math.floor(this.currentTime / this.frameDuration);
  }

  seekFrame(frame) {
    this.currentFrame = Math.max(0, Math.min(frame, this.totalFrames));
    this.currentTime = this.currentFrame * this.frameDuration;
  }

  scrub(direction, frames = 1) {
    const next = this.currentFrame + direction * frames;
    this.seekFrame(next);
  }

  addMarker(name, frame) {
    this.markers.set(name, frame);
  }

  removeMarker(name) {
    this.markers.delete(name);
  }

  getMarker(name) {
    return this.markers.get(name);
  }

  get progress() {
    return this.totalFrames > 0 ? this.currentFrame / this.totalFrames : 0;
  }

  get seconds() {
    return this.currentTime / 1000;
  }

  get frameInfo() {
    return {
      frame: this.currentFrame,
      time: this.currentTime,
      progress: this.progress,
      playing: this.playing,
      seconds: this.seconds,
      totalFrames: this.totalFrames,
    };
  }
}
