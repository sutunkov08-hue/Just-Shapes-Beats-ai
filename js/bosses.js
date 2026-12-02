'use strict';
// Bosses. Pure dodge fights like the original: attacks are driven by the beat.
// Each boss is recreated on respawn at the checkpoint beat, so behavior must
// depend only on the beat counter (b), not on accumulated state.

class BossBase {
  constructor() {
    this.name = '';
    this.x = W / 2; this.y = H / 2;
    this.t = 0;
    this.modeM = 0;
    this.startBeat = 0;
  }
  update(dt, g) {
    this.t += dt;
    this.moveUpdate(dt, g);
  }
  moveUpdate(dt, g) {}
  onBeat(g, b) {}
  hits(p) { return false; }
}

// BOSS 1 — a huge corrupted circle that rolls, spits fans and tears itself apart.
class BossCircle extends BossBase {
  constructor(startBeat) {
    super();
    this.name = 'THE CORRUPTED ONE';
    this.startBeat = startBeat || 0;
    this.x = W + 260; this.y = H / 2;
    this.r = 105;
    this.rot = 0;
  }
  targetFor(b, g) {
    const len = g.level.track.lengthBeats;
    if (b < 0) return { x: W * 0.68, y: H / 2 };
    if (b > len) return { x: -320, y: H / 2 };
    const m = Math.floor(Math.max(0, b - 8) / 8) % 3;
    if (m === 0) return { x: W / 2 + Math.sin(b * 0.8) * W * 0.26, y: H * 0.32 };
    if (m === 1) return { x: W / 2, y: H / 2 };
    return { x: g.player.x * 0.6 + W * 0.2, y: g.player.y * 0.6 + H * 0.2 };
  }
  moveUpdate(dt, g) {
    const b = g.beat - this.startBeat;
    const t = this.targetFor(b, g);
    const k = Math.min(1, dt * 2.2);
    this.x += (t.x - this.x) * k;
    this.y += (t.y - this.y) * k;
    this.rot += dt * 1.5;
  }
  onBeat(g, b) {
    if (b < 8) return;
    const m = Math.floor((b - 8) / 8) % 3;
    const px = g.player.x, py = g.player.y;
    if (m === 0 && b % 2 === 0) {
      const base = Math.atan2(py - this.y, px - this.x);
      for (let i = -2; i <= 2; i++) {
        const a = base + i * 0.22;
        g.spawn(new Projectile(this.x, this.y, Math.cos(a) * 330, Math.sin(a) * 330, 10));
      }
    }
    if (m === 1 && b % 4 === 2) {
      const gap = Math.atan2(py - this.y, px - this.x) + (b % 8 === 2 ? 0 : Math.PI);
      g.spawn(new RingWave(this.x, this.y, gap, 0.4, 320));
    }
    if (m === 2) {
      if (b % 2 === 0) {
        g.spawn(new Projectile(this.x, this.y, (px - this.x) * 0.35, (py - this.y) * 0.35, 12, 10, 240));
      }
      if (b % 8 === 4) {
        for (let i = 0; i < 6; i++) {
          g.spawn(new OrbitSaw(this.x, this.y, 170, 2.0, i * TAU / 6, 20, 6));
        }
      }
    }
  }
  draw(ctx, g) {
    ctx.save();
    ctx.translate(this.x, this.y);
    const s = 1 + 0.05 * Math.sin(this.t * 6);
    ctx.scale(s, s);
    ctx.shadowColor = PINK; ctx.shadowBlur = 30;
    ctx.fillStyle = PINK;
    ctx.beginPath(); ctx.arc(0, 0, this.r, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0b0b22';
    ctx.save();
    ctx.rotate(this.rot * 0.2);
    ctx.beginPath(); ctx.moveTo(-62, -30); ctx.lineTo(-18, -12); ctx.lineTo(-58, -2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(62, -30); ctx.lineTo(18, -12); ctx.lineTo(58, -2); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#0b0b22'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 26, 34, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.restore();
  }
}

// BOSS 2 — a giant pink hand: slams halves of the screen, pokes with fingers, then hunts you.
class BossHand extends BossBase {
  constructor(startBeat) {
    super();
    this.name = 'THE GRASP';
    this.startBeat = startBeat || 0;
    this.x = W / 2; this.y = -320;
    this.pw = 300; this.ph = 230;
    this.fingerW = 54; this.fingerH = 150;
  }
  moveUpdate(dt, g) {
    const b = g.beat - this.startBeat;
    let tx = W / 2, ty = 170;
    if (b >= 4) {
      const m = Math.floor((b - 4) / 12) % 3;
      this.modeM = m;
      if (m === 0) {
        const left = Math.floor((b - 4) / 6) % 2 === 0;
        tx = left ? W * 0.3 : W * 0.7;
        ty = 150;
      } else if (m === 1) {
        tx = W / 2; ty = 140;
      } else {
        tx = g.player.x;
        ty = Math.min(g.player.y - 260, H * 0.45);
      }
    }
    const k = Math.min(1, dt * (this.modeM === 2 ? 2.5 : 3.5));
    this.x += (tx - this.x) * k;
    this.y += (ty - this.y) * k;
  }
  onBeat(g, b) {
    if (b < 6) return;
    const m = Math.floor((b - 4) / 12) % 3;
    if (m === 0 && b % 6 === 0) {
      const left = Math.floor((b - 4) / 6) % 2 === 0;
      g.spawn(new Wall(left ? 'left' : 'right', 0.5, 0.8, 0.7));
    }
    if (m === 1 && b % 3 === 0) {
      const px = Math.max(60, Math.min(W - 60, g.player.x));
      g.spawn(new Spike('top', px, 320, 0.6, 0.35, 60));
      if (b % 6 === 3) {
        g.spawn(new Spike('bottom', Math.max(60, Math.min(W - 60, W - g.player.x)), 320, 0.6, 0.35, 60));
      }
    }
    if (m === 2) {
      g.spawn(new Projectile(Math.random() * W, -30, (Math.random() - 0.5) * 60, 260 + Math.random() * 120, 10));
    }
  }
  hits(p) {
    if (this.modeM !== 2) return false;
    return Math.abs(p.x - this.x) < this.pw / 2 + p.r &&
           Math.abs(p.y - this.y) < this.ph / 2 + p.r;
  }
  draw(ctx, g) {
    ctx.save();
    ctx.shadowColor = PINK; ctx.shadowBlur = 26;
    ctx.fillStyle = PINK;
    for (let i = 0; i < 4; i++) {
      const fx = this.x - this.pw / 2 + this.pw * (i + 0.5) / 4 - this.fingerW / 2;
      rr(ctx, fx, this.y - this.ph / 2 - this.fingerH, this.fingerW, this.fingerH + 30, 24);
      ctx.fill();
    }
    rr(ctx, this.x - this.pw / 2, this.y - this.ph / 2, this.pw, this.ph, 40);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0b0b22';
    ctx.fillRect(this.x - 70, this.y - 30, 26, 10);
    ctx.fillRect(this.x + 44, this.y - 30, 26, 10);
    ctx.restore();
  }
}

// BOSS 3 — the source of the corruption. Morphing shape, three escalating phases.
class BossSource extends BossBase {
  constructor(startBeat) {
    super();
    this.name = 'THE SOURCE';
    this.startBeat = startBeat || 0;
    this.x = W / 2; this.y = H / 2;
    this.rot = 0;
  }
  moveUpdate(dt, g) {
    const b = g.beat - this.startBeat;
    this.rot += dt * (0.5 + (b > 64 ? 1.5 : 0));
    let tx = W / 2, ty = H / 2;
    if (b >= 64) {
      tx = W / 2 + Math.sin(this.t * 0.6) * 220;
      ty = H / 2 + Math.cos(this.t * 0.9) * 140;
      if (Math.random() < 0.3) Particles.trail(this.x, this.y, PINK);
    }
    const k = Math.min(1, dt * 1.5);
    this.x += (tx - this.x) * k;
    this.y += (ty - this.y) * k;
  }
  onBeat(g, b) {
    if (b < 8) return;
    if (b < 32) {
      // laser grid: vertical and horizontal beams through lanes
      if (b % 4 === 0) {
        const lane = Math.floor(Math.random() * 6);
        g.spawn(new Beam('v', 107 + lane * 213, 0.6, 0.3, 52));
      }
      if (b % 4 === 2) {
        const lane = Math.floor(Math.random() * 4);
        g.spawn(new Beam('h', 90 + lane * 180, 0.6, 0.3, 52));
      }
    } else if (b < 64) {
      // rings with rotating gaps + spikes from the edges
      if (b % 4 === 0) g.spawn(new RingWave(this.x, this.y, b * 0.9, 0.45, 330));
      if (b % 2 === 1) {
        const edges = ['top', 'bottom', 'left', 'right'];
        const e = edges[Math.floor(Math.random() * 4)];
        const at = (e === 'top' || e === 'bottom') ? g.player.x : g.player.y;
        g.spawn(new Spike(e, at, 260, 0.55, 0.4));
      }
    } else {
      // the storm: pink flood with a moving safe circle + projectile rain
      if (b % 16 === 0) {
        g.spawn(new Flood(function (tt) {
          return {
            x: W / 2 + Math.sin(tt * 0.7) * 360,
            y: H / 2 + Math.sin(tt * 1.15 + 1) * 210,
            r: 180
          };
        }, 0.8, 14));
      }
      if (b % 2 === 0) {
        g.spawn(new Projectile(Math.random() * W, -30, (Math.random() - 0.5) * 80, 280 + Math.random() * 140, 10));
      }
    }
  }
  draw(ctx, g) {
    const b = g.beat - this.startBeat;
    const sides = b < 32 ? 4 : (b < 64 ? 6 : 8);
    const R = 120 + 10 * Math.sin(this.t * 4);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.shadowColor = PINK; ctx.shadowBlur = 34;
    ctx.fillStyle = PINK;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = i / sides * TAU;
      const rad = R * (i % 2 === 0 ? 1 : 0.55);
      ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0b0b22';
    ctx.beginPath(); ctx.arc(-30, -20, 14, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(30, -20, 14, 0, TAU); ctx.fill();
    ctx.restore();
  }
}
