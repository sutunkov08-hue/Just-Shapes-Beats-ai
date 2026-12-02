'use strict';
// Game loop, scenes, input, collisions, checkpoints, progress.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const Game = {
  scene: 'menu',
  levelIdx: 0,
  level: null,
  player: null,
  hazards: [],
  boss: null,
  beat: 0,
  lastBeatInt: -1,
  checkpoint: 0,
  deadTimer: 0,
  levelTime: 0,
  endTimer: 0,
  keys: {},
  mouse: { x: -100, y: -100 },
  menuBtns: [],
  storyPages: null,
  storyPage: 0,
  storyLevelIdx: 0,
  winFade: 0,
  progress: parseInt(localStorage.getItem('sns_progress') || '0', 10),
  spawn: function (h) { this.hazards.push(h); return h; }
};

// --- background ---
const BG_SHAPES = [];
for (let i = 0; i < 14; i++) {
  BG_SHAPES.push({
    x: Math.random() * W, y: Math.random() * H,
    r: 40 + Math.random() * 120,
    rot: Math.random() * TAU,
    vr: (Math.random() - 0.5) * 0.2,
    vx: (Math.random() - 0.5) * 12,
    sides: 3 + Math.floor(Math.random() * 3)
  });
}
function updateBG(dt) {
  for (const s of BG_SHAPES) {
    s.rot += s.vr * dt;
    s.x += s.vx * dt;
    if (s.x < -200) s.x = W + 200;
    if (s.x > W + 200) s.x = -200;
  }
}
function drawBG(c) {
  const grd = c.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#0a0a1e');
  grd.addColorStop(1, '#141433');
  c.fillStyle = grd;
  c.fillRect(0, 0, W, H);
  c.save();
  for (const s of BG_SHAPES) {
    c.save();
    c.translate(s.x, s.y);
    c.rotate(s.rot);
    c.globalAlpha = 0.07;
    c.fillStyle = '#8fa2ff';
    c.beginPath();
    for (let i = 0; i < s.sides; i++) {
      const a = i / s.sides * TAU;
      c.lineTo(Math.cos(a) * s.r, Math.sin(a) * s.r);
    }
    c.closePath();
    c.fill();
    c.restore();
  }
  c.restore();
  if (Music.track) {
    const b = Music.beat();
    const f = Math.max(0, 1 - (b - Math.floor(b)));
    const inten = Music.track.intensity ? Music.track.intensity(Math.max(0, Math.floor(b))) : 1;
    c.fillStyle = 'rgba(255,42,109,' + (0.035 * f * inten) + ')';
    c.fillRect(0, 0, W, H);
  }
}

// --- scenes ---
function inputState() {
  const k = Game.keys;
  return {
    left: k['ArrowLeft'] || k['a'] || k['A'],
    right: k['ArrowRight'] || k['d'] || k['D'],
    up: k['ArrowUp'] || k['w'] || k['W'],
    down: k['ArrowDown'] || k['s'] || k['S'],
    dash: k[' '] || k['Shift']
  };
}

function startLevel(i) {
  Game.levelIdx = i;
  Game.level = LEVELS[i];
  Game.player = new Player(W / 2, H / 2);
  Game.hazards = [];
  Game.checkpoint = 0;
  Game.deadTimer = 0;
  Game.levelTime = 0;
  Game.endTimer = 0;
  Game.lastBeatInt = -1;
  Game.boss = new Game.level.bossClass(0);
  Music.start(Game.level.track, 0);
  Game.scene = 'play';
  Game.paused = false;
}

function respawn() {
  const cp = Game.checkpoint;
  Game.player = new Player(W / 2, H / 2);
  Game.hazards = [];
  Game.boss = new Game.level.bossClass(cp);
  Game.lastBeatInt = cp - 1;
  Music.start(Game.level.track, cp);
}

function startStoryFor(idx) {
  Game.storyLevelIdx = idx;
  Game.storyPages = storyFor(idx);
  Game.storyPage = 0;
  Game.scene = 'story';
}

function togglePause() {
  Game.paused = !Game.paused;
  if (Game.paused) Music.suspend(); else Music.resume();
}

// --- play update ---
function updatePlay(dt) {
  Music.update();
  Game.levelTime += dt;
  const beat = Music.beat();
  Game.beat = beat;
  const len = Game.level.track.lengthBeats;

  const bi = Math.floor(beat);
  if (bi > Game.lastBeatInt) {
    const from = Math.max(Game.lastBeatInt + 1, bi - 6);
    for (let i = from; i <= bi; i++) {
      if (i >= 0 && i < len + 4) {
        Game.level.script(Game, i);
        if (Game.boss) Game.boss.onBeat(Game, i - Game.boss.startBeat);
      }
    }
    Game.lastBeatInt = bi;
  }

  if (Game.checkpoint < Math.floor(len / 3) && beat >= Math.floor(len / 3)) {
    Game.checkpoint = Math.floor(len / 3);
  }
  if (Game.checkpoint < Math.floor(2 * len / 3) && beat >= Math.floor(2 * len / 3)) {
    Game.checkpoint = Math.floor(2 * len / 3);
  }

  if (Game.boss) Game.boss.update(dt, Game);
  for (const h of Game.hazards) h.update(dt, Game);

  if (!Game.player.dead) {
    Game.player.update(dt, inputState());
    let hit = false;
    for (const h of Game.hazards) {
      if (h.hits(Game.player)) { hit = true; break; }
    }
    if (!hit && Game.boss && Game.boss.hits(Game.player)) hit = true;
    if (hit) Game.player.hit();
  }

  Game.hazards = Game.hazards.filter(function (h) { return !h.dead; });

  if (Game.player.dead) {
    Game.deadTimer += dt;
    if (Game.deadTimer > 1.0) respawn();
  }

  if (beat > len + 6) {
    Game.endTimer += dt;
    if (Game.endTimer > 1.2) {
      Music.stop();
      if (Game.levelIdx >= LEVELS.length - 1) {
        Game.progress = LEVELS.length;
        localStorage.setItem('sns_progress', String(Game.progress));
        Game.scene = 'win';
        Game.winFade = 0;
      } else {
        Game.progress = Math.max(Game.progress, Game.levelIdx + 1);
        localStorage.setItem('sns_progress', String(Game.progress));
        startStoryFor(Game.levelIdx + 1);
      }
    }
  }

  Particles.update(dt);
  updateBG(dt);
}

// --- draw ---
function drawPlay() {
  drawBG(ctx);
  for (const h of Game.hazards) if (!h.overlay) h.draw(ctx);
  if (Game.boss) Game.boss.draw(ctx, Game);
  Game.player.draw(ctx);
  for (const h of Game.hazards) if (h.overlay) h.draw(ctx);
  Particles.draw(ctx);
  UI.drawHUD(ctx, Game);
  UI.drawChapterCard(ctx, Game);
  if (Game.player.dead) {
    ctx.fillStyle = 'rgba(5,5,18,' + Math.min(0.7, Game.deadTimer) + ')';
    ctx.fillRect(0, 0, W, H);
  }
  Particles.drawFlash(ctx);
  if (Game.paused) UI.drawPause(ctx);
}

function render() {
  ctx.save();
  if (Particles.shakeAmt > 0) {
    ctx.translate((Math.random() - 0.5) * Particles.shakeAmt, (Math.random() - 0.5) * Particles.shakeAmt);
  }
  if (Game.scene === 'menu') UI.drawMenu(ctx, Game);
  else if (Game.scene === 'story') UI.drawStory(ctx, Game);
  else if (Game.scene === 'play') drawPlay();
  else if (Game.scene === 'win') UI.drawWin(ctx, Game);
  ctx.restore();
  Particles.drawFlash(ctx);
}

// --- input ---
window.addEventListener('keydown', function (e) {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(e.key) >= 0) e.preventDefault();
  Game.keys[e.key] = true;
  Music.init();
  handlePress(e.key);
});
window.addEventListener('keyup', function (e) { Game.keys[e.key] = false; });
canvas.addEventListener('mousemove', function (e) {
  const r = canvas.getBoundingClientRect();
  Game.mouse.x = (e.clientX - r.left) * W / r.width;
  Game.mouse.y = (e.clientY - r.top) * H / r.height;
});
canvas.addEventListener('mousedown', function (e) {
  Music.init();
  if (Game.scene === 'menu') {
    for (const b of Game.menuBtns) {
      if (!b.locked && Game.mouse.x > b.x && Game.mouse.x < b.x + b.w &&
          Game.mouse.y > b.y && Game.mouse.y < b.y + b.h) {
        startStoryFor(b.idx);
        return;
      }
    }
  }
});

function handlePress(key) {
  if (Game.scene === 'story') {
    Game.storyPage++;
    if (Game.storyPage >= Game.storyPages.length) startLevel(Game.storyLevelIdx);
  } else if (Game.scene === 'play') {
    if (key === 'Escape' || key === 'p' || key === 'P') togglePause();
    else if (Game.paused && (key === 'q' || key === 'Q')) {
      Game.paused = false;
      Music.stop();
      Music.resume();
      Game.scene = 'menu';
    }
  } else if (Game.scene === 'menu') {
    if (key === '1' && Game.progress >= 0) startStoryFor(0);
    else if (key === '2' && Game.progress >= 1) startStoryFor(1);
    else if (key === '3' && Game.progress >= 2) startStoryFor(2);
  } else if (Game.scene === 'win') {
    Game.scene = 'menu';
  }
}

// --- main loop ---
let lastT = 0;
function frame(t) {
  const dt = Math.min(0.033, (t - lastT) / 1000 || 0.016);
  lastT = t;
  if (Game.scene === 'play') {
    if (!Game.paused) updatePlay(dt);
  } else if (Game.scene === 'win') {
    Game.winFade = Math.min(1, Game.winFade + dt * 0.5);
    Particles.update(dt);
    updateBG(dt);
  } else {
    Particles.update(dt);
    updateBG(dt);
  }
  render();
  requestAnimationFrame(frame);
}

function resize() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = Math.floor(W * s) + 'px';
  canvas.style.height = Math.floor(H * s) + 'px';
}
window.addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
