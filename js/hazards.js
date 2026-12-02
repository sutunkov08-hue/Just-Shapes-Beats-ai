'use strict';
// All the pink. Every hazard here kills the player on touch.
// Common contract: update(dt, game), draw(ctx), hits(player), dead flag.

// Simple pink ball, optionally homing.
class Projectile {
  constructor(x, y, vx, vy, r, life, homing) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.r = r || 9;
    this.life = life || 14;
    this.homing = homing || 0;
    this.t = 0; this.dead = false;
  }
  update(dt, g) {
    this.t += dt;
    if (this.homing > 0 && g.player && !g.player.dead) {
      const dx = g.player.x - this.x, dy = g.player.y - this.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = Math.hypot(this.vx, this.vy) || 200;
      this.vx += (dx / d) * this.homing * dt;
      this.vy += (dy / d) * this.homing * dt;
      const s2 = Math.hypot(this.vx, this.vy) || 1;
      const k = sp / s2;
      this.vx *= k; this.vy *= k;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.t > this.life || this.x < -80 || this.x > W + 80 || this.y < -80 || this.y > H + 80) this.dead = true;
  }
  draw(ctx) {
    ctx.save();
    ctx.shadowColor = PINK; ctx.shadowBlur = 15;
    ctx.fillStyle = PINK;
    ctx.beginPath(); ctx.arc(this.x, this.y, this.r, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff7aa8';
    ctx.beginPath(); ctx.arc(this.x, this.y, this.r * 0.45, 0, TAU); ctx.fill();
    ctx.restore();
  }
  hits(p) { return circleHit(this.x, this.y, this.r, p.x, p.y, p.r); }
}

// Warns with a thin blinking line, then fires a thick beam.
class Beam {
  constructor(orient, pos, warnT, activeT, thick, vel) {
    this.orient = orient; this.pos = pos;
    this.warnT = warnT || 0.55;
    this.activeT = activeT || 0.35;
    this.thick = thick || 46;
    this.vel = vel || 0;
    this.t = 0; this.dead = false; this.fired = false;
  }
  get active() { return this.t >= this.warnT && this.t < this.warnT + this.activeT; }
  update(dt) {
    this.t += dt;
    if (this.vel) this.pos += this.vel * dt;
    if (!this.fired && this.active) { this.fired = true; Particles.shake(6); }
    if (this.t >= this.warnT + this.activeT) this.dead = true;
  }
  draw(ctx) {
    ctx.save();
    if (!this.active) {
      ctx.globalAlpha = Math.floor(this.t * 14) % 2 === 0 ? 0.8 : 0.3;
      ctx.strokeStyle = PINK; ctx.lineWidth = 3;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      if (this.orient === 'h') { ctx.moveTo(0, this.pos); ctx.lineTo(W, this.pos); }
      else { ctx.moveTo(this.pos, 0); ctx.lineTo(this.pos, H); }
      ctx.stroke();
    } else {
      ctx.shadowColor = PINK; ctx.shadowBlur = 24;
      ctx.fillStyle = PINK;
      if (this.orient === 'h') ctx.fillRect(0, this.pos - this.thick / 2, W, this.thick);
      else ctx.fillRect(this.pos - this.thick / 2, 0, this.thick, H);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffd3e2';
      if (this.orient === 'h') ctx.fillRect(0, this.pos - this.thick * 0.12, W, this.thick * 0.24);
      else ctx.fillRect(this.pos - this.thick * 0.12, 0, this.thick * 0.24, H);
    }
    ctx.restore();
  }
  hits(p) {
    if (!this.active) return false;
    if (this.orient === 'h') return Math.abs(p.y - this.pos) < this.thick / 2 + p.r;
    return Math.abs(p.x - this.pos) < this.thick / 2 + p.r;
  }
}

// Shoots out of a screen edge after a dashed warning contour.
class Spike {
  constructor(edge, at, len, warnT, holdT, w) {
    this.edge = edge; this.at = at;
    this.len = len || 200;
    this.warnT = warnT || 0.55;
    this.holdT = holdT || 0.45;
    this.w = w || 34;
    this.t = 0; this.dead = false;
  }
  get extend() {
    if (this.t < this.warnT) return 0;
    const et = this.t - this.warnT;
    if (et < 0.08) return this.len * (et / 0.08);
    if (et < 0.08 + this.holdT) return this.len;
    const rt = et - 0.08 - this.holdT;
    if (rt < 0.12) return this.len * (1 - rt / 0.12);
    return 0;
  }
  get active() { return this.t >= this.warnT && this.t < this.warnT + 0.08 + this.holdT; }
  update(dt) {
    this.t += dt;
    if (this.t > this.warnT + 0.08 + this.holdT + 0.15) this.dead = true;
  }
  draw(ctx) {
    const ext = this.extend;
    const w2 = this.w / 2;
    ctx.save();
    ctx.shadowColor = PINK; ctx.shadowBlur = 12;
    if (this.t < this.warnT) {
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(this.t * 20);
      ctx.strokeStyle = PINK; ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      if (this.edge === 'top') ctx.rect(this.at - w2, 0, this.w, this.len);
      else if (this.edge === 'bottom') ctx.rect(this.at - w2, H - this.len, this.w, this.len);
      else if (this.edge === 'left') ctx.rect(0, this.at - w2, this.len, this.w);
      else ctx.rect(W - this.len, this.at - w2, this.len, this.w);
      ctx.stroke();
    } else if (ext > 0) {
      ctx.fillStyle = PINK;
      ctx.beginPath();
      if (this.edge === 'top') {
        ctx.moveTo(this.at - w2, 0); ctx.lineTo(this.at + w2, 0); ctx.lineTo(this.at, ext);
      } else if (this.edge === 'bottom') {
        ctx.moveTo(this.at - w2, H); ctx.lineTo(this.at + w2, H); ctx.lineTo(this.at, H - ext);
      } else if (this.edge === 'left') {
        ctx.moveTo(0, this.at - w2); ctx.lineTo(0, this.at + w2); ctx.lineTo(ext, this.at);
      } else {
        ctx.moveTo(W, this.at - w2); ctx.lineTo(W, this.at + w2); ctx.lineTo(W - ext, this.at);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  hits(p) {
    if (!this.active) return false;
    const ext = this.extend;
    const w2 = this.w / 2 + p.r;
    if (this.edge === 'top') return Math.abs(p.x - this.at) < w2 && p.y < ext + p.r;
    if (this.edge === 'bottom') return Math.abs(p.x - this.at) < w2 && p.y > H - ext - p.r;
    if (this.edge === 'left') return Math.abs(p.y - this.at) < w2 && p.x < ext + p.r;
    return Math.abs(p.y - this.at) < w2 && p.x > W - ext - p.r;
  }
}

// Bouncing buzzsaw.
function sawPath(ctx, r) {
  ctx.beginPath();
  const teeth = 8;
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * TAU;
    const a1 = ((i + 0.5) / teeth) * TAU;
    const a2 = ((i + 1) / teeth) * TAU;
    ctx.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
    ctx.lineTo(Math.cos(a1) * r * 1.35, Math.sin(a1) * r * 1.35);
    ctx.lineTo(Math.cos(a2) * r, Math.sin(a2) * r);
  }
  ctx.closePath();
}
function drawSaw(ctx, x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowColor = PINK; ctx.shadowBlur = 16;
  ctx.fillStyle = PINK;
  sawPath(ctx, r);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0b0b22';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, TAU); ctx.fill();
  ctx.restore();
}
class Saw {
  constructor(x, y, vx, vy, r, life) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.r = r || 26;
    this.life = life || 18;
    this.rot = 0; this.t = 0; this.dead = false;
  }
  update(dt) {
    this.t += dt;
    this.rot += dt * 6;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.x < this.r) { this.x = this.r; this.vx = Math.abs(this.vx); }
    if (this.x > W - this.r) { this.x = W - this.r; this.vx = -Math.abs(this.vx); }
    if (this.y < this.r) { this.y = this.r; this.vy = Math.abs(this.vy); }
    if (this.y > H - this.r) { this.y = H - this.r; this.vy = -Math.abs(this.vy); }
    if (this.t > this.life) this.dead = true;
  }
  draw(ctx) { drawSaw(ctx, this.x, this.y, this.r, this.rot); }
  hits(p) { return circleHit(this.x, this.y, this.r * 1.1, p.x, p.y, p.r); }
}
class OrbitSaw {
  constructor(cx, cy, rad, angVel, phase, r, life) {
    this.cx = cx; this.cy = cy;
    this.rad = rad; this.angVel = angVel;
    this.a = phase;
    this.r = r || 20;
    this.life = life || 8;
    this.t = 0; this.x = cx; this.y = cy; this.dead = false;
  }
  update(dt) {
    this.t += dt;
    this.a += this.angVel * dt;
    this.x = this.cx + Math.cos(this.a) * this.rad;
    this.y = this.cy + Math.sin(this.a) * this.rad;
    if (this.t > this.life) this.dead = true;
  }
  draw(ctx) { drawSaw(ctx, this.x, this.y, this.r, this.a * 3); }
  hits(p) { return circleHit(this.x, this.y, this.r * 1.1, p.x, p.y, p.r); }
}

// Covers part of the screen. Warn contour, then a solid pink slab.
class Wall {
  constructor(side, frac, warnT, activeT) {
    this.side = side;
    this.frac = frac || 0.4;
    this.warnT = warnT || 0.8;
    this.activeT = activeT || 1.0;
    this.t = 0; this.dead = false;
    if (side === 'left' || side === 'right') {
      this.w = W * this.frac; this.h = H;
      this.x = side === 'left' ? 0 : W - this.w;
      this.y = 0;
    } else {
      this.w = W; this.h = H * this.frac;
      this.x = 0;
      this.y = side === 'top' ? 0 : H - this.h;
    }
  }
  get active() { return this.t >= this.warnT && this.t < this.warnT + this.activeT; }
  update(dt) {
    this.t += dt;
    if (this.t >= this.warnT + this.activeT) this.dead = true;
  }
  draw(ctx) {
    ctx.save();
    if (!this.active) {
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(this.t * 16);
      ctx.strokeStyle = PINK; ctx.lineWidth = 3;
      ctx.setLineDash([16, 10]);
      ctx.strokeRect(this.x + 2, this.y + 2, this.w - 4, this.h - 4);
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = PINK;
      ctx.fillRect(this.x, this.y, this.w, this.h);
    } else {
      ctx.shadowColor = PINK; ctx.shadowBlur = 20;
      ctx.fillStyle = PINK;
      ctx.fillRect(this.x, this.y, this.w, this.h);
    }
    ctx.restore();
  }
  hits(p) {
    if (!this.active) return false;
    const m = p.r * 0.6;
    return p.x > this.x - m && p.x < this.x + this.w + m &&
           p.y > this.y - m && p.y < this.y + this.h + m;
  }
}

// Expanding circle with one safe gap.
class RingWave {
  constructor(x, y, gapAng, warnT, speed, thick) {
    this.x = x; this.y = y;
    this.gapAng = gapAng || 0;
    this.warnT = warnT || 0.4;
    this.speed = speed || 300;
    this.thick = thick || 16;
    this.gap = 1.15;
    this.r = 0; this.t = 0; this.dead = false;
  }
  update(dt) {
    this.t += dt;
    if (this.t >= this.warnT) this.r += this.speed * dt;
    if (this.r > 1600) this.dead = true;
  }
  hits(p) {
    if (this.t < this.warnT || this.r <= 0) return false;
    const dx = p.x - this.x, dy = p.y - this.y;
    const d = Math.hypot(dx, dy);
    if (Math.abs(d - this.r) > this.thick / 2 + p.r) return false;
    const a = Math.atan2(dy, dx);
    const diff = Math.atan2(Math.sin(a - this.gapAng), Math.cos(a - this.gapAng));
    return Math.abs(diff) > this.gap / 2;
  }
  draw(ctx) {
    ctx.save();
    if (this.t < this.warnT) {
      ctx.globalAlpha = 0.4 + 0.3 * Math.sin(this.t * 20);
      ctx.strokeStyle = PINK; ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.arc(this.x, this.y, 30, 0, TAU); ctx.stroke();
    } else {
      ctx.shadowColor = PINK; ctx.shadowBlur = 18;
      ctx.strokeStyle = PINK; ctx.lineWidth = this.thick;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, this.gapAng + this.gap / 2, this.gapAng - this.gap / 2 + TAU);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// Giant pink word that is itself a solid obstacle.
class TextHazard {
  constructor(text, x, y, vx, size, life) {
    this.text = text;
    this.x = x; this.y = y;
    this.vx = vx || 0;
    this.size = size || 150;
    this.life = life || 5;
    this.w = text.length * this.size * 0.62;
    this.h = this.size;
    this.t = 0; this.dead = false;
  }
  update(dt) {
    this.t += dt;
    this.x += this.vx * dt;
    if (this.t > this.life) this.dead = true;
  }
  draw(ctx) {
    ctx.save();
    ctx.shadowColor = PINK; ctx.shadowBlur = 24;
    ctx.fillStyle = PINK;
    ctx.font = '900 ' + this.size + 'px Arial Black, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
  hits(p) {
    return Math.abs(p.x - this.x) < this.w / 2 + p.r &&
           Math.abs(p.y - this.y) < this.h * 0.35 + p.r;
  }
}

// The whole screen floods pink except one moving safe circle.
class Flood {
  constructor(holeFn, warnT, life) {
    this.holeFn = holeFn;
    this.warnT = warnT || 0.6;
    this.life = life || 10;
    this.t = 0; this.dead = false;
    this.overlay = true; // drawn above the player
  }
  get active() { return this.t >= this.warnT; }
  hole() { return this.holeFn(Math.max(0, this.t - this.warnT)); }
  update(dt) {
    this.t += dt;
    if (this.t > this.warnT + this.life) this.dead = true;
  }
  draw(ctx) {
    const hz = this.hole();
    ctx.save();
    if (!this.active) {
      ctx.globalAlpha = 0.15 + 0.1 * Math.sin(this.t * 14);
      ctx.fillStyle = PINK;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = PINK; ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r, 0, TAU); ctx.stroke();
    } else {
      ctx.fillStyle = PINK;
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(hz.x, hz.y, hz.r, 0, TAU);
      ctx.fill('evenodd');
    }
    ctx.restore();
  }
  hits(p) {
    if (!this.active) return false;
    const hz = this.hole();
    return Math.hypot(p.x - hz.x, p.y - hz.y) > hz.r - p.r * 0.5;
  }
}
