export const Config = {
  fps: 60,
  frameDuration: 1000 / 60,
  stage: {
    width: 1920,
    height: 1080,
    focalArea: { x: 480, y: 270, width: 960, height: 540 },
  },
  layers: ['background', 'subject', 'overlay', 'effects'],
  timeline: {
    totalFrames: 2100, // 35 seconds at 60fps
    totalDuration: 35000,
  },
  debug: true,
};
