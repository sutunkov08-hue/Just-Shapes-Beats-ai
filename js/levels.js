'use strict';
// Chapters. Each has a synthesized track, a boss and a hazard script that
// fires on every integer beat of the song.

const LEVELS = [
  {
    name: 'CHAPTER 1',
    sub: 'FIRST CONTACT',
    bossClass: BossCircle,
    track: {
      name: 'NEON PULSE',
      bpm: 120,
      lengthBeats: 96,
      intensity: function (b) { return b < 16 ? 0.35 : (b < 48 ? 0.7 : 1); }
    },
    script: function (g, b) {
      if (b < 12) return;
      const m = b % 16;
      if (m === 4) g.spawn(new Wall(Math.random() < 0.5 ? 'left' : 'right', 0.32, 0.8, 0.9));
      if (m === 9) g.spawn(new Spike('top', g.player.x, 220, 0.55, 0.4));
      if (m === 12) {
        for (let i = 0; i < 5; i++) g.spawn(new Projectile(W + 20, 80 + i * 140, -300, 0, 10));
      }
      if (m === 0 && b % 32 === 0) g.spawn(new TextHazard('RUN', W / 2, H / 2, 0, 190, 2.2));
    }
  },
  {
    name: 'CHAPTER 2',
    sub: 'THE GRASP',
    bossClass: BossHand,
    track: {
      name: 'IRON GRIP',
      bpm: 128,
      lengthBeats: 112,
      intensity: function (b) { return b < 16 ? 0.4 : (b < 64 ? 0.75 : 1); }
    },
    script: function (g, b) {
      if (b < 12) return;
      const m = b % 16;
      if (m === 2) {
        const fromLeft = Math.random() < 0.5;
        g.spawn(new Saw(fromLeft ? -30 : W + 30, Math.random() * H,
          fromLeft ? 260 : -260, (Math.random() - 0.5) * 200, 26, 12));
      }
      if (m === 7) {
        const fromLeft = Math.random() < 0.5;
        g.spawn(new TextHazard('DODGE', fromLeft ? -320 : W + 320,
          130 + Math.random() * (H - 260), fromLeft ? 260 : -260, 150, 7));
      }
      if (m === 13) g.spawn(new Spike('bottom', Math.random() * W, 220, 0.55, 0.4));
    }
  },
  {
    name: 'FINAL CHAPTER',
    sub: 'THE SOURCE',
    bossClass: BossSource,
    track: {
      name: 'PURGE',
      bpm: 140,
      lengthBeats: 128,
      intensity: function (b) { return b < 16 ? 0.45 : (b < 32 ? 0.7 : (b < 64 ? 0.85 : 1)); }
    },
    script: function (g, b) {
      if (b < 12) return;
      if (b === 32) g.spawn(new TextHazard('THE END BEGINS', W / 2, H / 2, 0, 110, 3));
      const m = b % 16;
      if (m === 6) g.spawn(new Wall('top', 0.3, 0.8, 0.8));
      if (m === 14) g.spawn(new Saw(-30, Math.random() * H, 300, (Math.random() - 0.5) * 260, 26, 12));
    }
  }
];

// Story pages, shown one line at a time between chapters.
const STORY = {
  before1: [
    'In a world of pure shapes, everything was calm.',
    'Until the PINK CORRUPTION came.',
    'It twisted every form it touched.',
    'One small square stands up.'
  ],
  before2: [
    'The corruption grows stronger...',
    'Our friend has been taken by THE GRASP.',
    'Chase it. Free them.'
  ],
  before3: [
    'At the heart of the pink storm,',
    'the SOURCE awaits.',
    'End this. Bring the color back.'
  ]
};
function storyFor(levelIdx) {
  if (levelIdx <= 0) return STORY.before1;
  if (levelIdx === 1) return STORY.before2;
  return STORY.before3;
}
