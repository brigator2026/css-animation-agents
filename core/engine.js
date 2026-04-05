import { Config } from './config.js';
import { TimelineAgent } from '../agents/timelineAgent.js';
import { SceneAgent } from '../agents/sceneAgent.js';
import { MotionAgent } from '../agents/motionAgent.js';
import { TransitionAgent } from '../agents/transitionAgent.js';
import { EffectsAgent } from '../agents/effectsAgent.js';
import { StateManager } from '../agents/stateManager.js';
import { Renderer } from '../agents/renderer.js';
import { GuidesAgent } from '../agents/guidesAgent.js';

export class Engine {
  constructor() {
    this.agents = {};
    this.running = false;
    this.lastFrameTime = 0;
    this.rafId = null;
    this.listeners = {};
  }

  init(stageEl) {
    const timeline = new TimelineAgent(Config);
    const scene = new SceneAgent(Config, stageEl);
    const motion = new MotionAgent(Config);
    const transition = new TransitionAgent(Config);
    const effects = new EffectsAgent(Config);
    const stateManager = new StateManager(Config);
    const renderer = new Renderer(Config, stageEl);

    // GuidesAgent must be created after buildStage so the stageEl is ready
    scene.buildStage();

    const guides = new GuidesAgent(Config, stageEl);

    this.agents = { timeline, scene, motion, transition, effects, stateManager, renderer, guides };

    stateManager.registerAgents(this.agents);

    this.emit('init', { agents: this.agents });
    return this;
  }

  play() {
    if (this.running) return;
    this.running = true;
    this.lastFrameTime = performance.now();
    this.agents.timeline.play();
    this.tick(this.lastFrameTime);
    this.emit('play');
  }

  pause() {
    this.running = false;
    this.agents.timeline.pause();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.emit('pause');
  }

  stop() {
    this.pause();
    this.agents.timeline.seek(0);
    this.update();
    this.emit('stop');
  }

  seekFrame(frame) {
    this.agents.timeline.seekFrame(frame);
    this.update();
    this.emit('seek', { frame });
  }

  seekTime(ms) {
    this.agents.timeline.seek(ms);
    this.update();
  }

  tick(now) {
    if (!this.running) return;

    const delta = now - this.lastFrameTime;
    const timeline = this.agents.timeline;

    if (delta >= Config.frameDuration) {
      this.lastFrameTime = now - (delta % Config.frameDuration);
      timeline.advance(delta);
      this.update();

      if (timeline.currentFrame >= Config.timeline.totalFrames) {
        this.pause();
        this.emit('complete');
        return;
      }
    }

    this.rafId = requestAnimationFrame((t) => this.tick(t));
  }

  update() {
    const { timeline, stateManager, motion, transition, effects, scene, renderer } = this.agents;
    const frame = timeline.currentFrame;
    const time = timeline.currentTime;

    const activeState = stateManager.evaluate(frame, time);
    const motionData = motion.compute(frame, time, activeState);
    const transitionData = transition.compute(frame, time, activeState);
    const effectsData = effects.compute(frame, time, activeState);
    const sceneData = scene.getLayout();

    renderer.render({
      frame,
      time,
      state: activeState,
      motion: motionData,
      transitions: transitionData,
      effects: effectsData,
      scene: sceneData,
    });

    this.emit('frame', { frame, time, state: activeState });
  }

  on(event, fn) {
    (this.listeners[event] ||= []).push(fn);
  }

  off(event, fn) {
    const arr = this.listeners[event];
    if (arr) this.listeners[event] = arr.filter((f) => f !== fn);
  }

  emit(event, data) {
    (this.listeners[event] || []).forEach((fn) => fn(data));
  }

  getAgent(name) {
    return this.agents[name];
  }
}
