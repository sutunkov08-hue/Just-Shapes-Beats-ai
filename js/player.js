'use strict';
// The player: a small white square with a face. Pink things kill it.
class Player {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.r = 8;            // hitbox is smaller than the visual — fairness first
    this.size = 24;
    this.hp = 3; this.maxHp = 3;
    this.invuln = 0;
    this.dashCd = 0; this.dashTime = 0;
    this.dashDirX = 1; this.dashDirY = 0;
    this.dead = false;
  }
  update(dt, input) {
    if (this.dead) return;
    let ix = 0, iy = 0;
    if (input.left) ix -= 1;
    if (input.right) ix += 1;
    if (input.up) iy -= 1;
    if (input.down) iy += 1;
    if (ix !== 0 && iy !== 0) { ix /= Math.SQRT2; iy /= Math.SQRT2; }
    if (ix !== 0 || iy !== 0) { this.dashDirX = ix; this.dashDirY = iy; }
    const accel = 2400, maxV = 330;
    this.vx += ix * accel * dt;
    this.vy += iy * accel * dt;
    const fr = Math.pow(0.0008, dt);
    this.vx *= fr; this.vy *= fr;
    this.dashCd -= dt;
    this.invuln -= dt;
    if (input.dash && this.dashCd <= 0) {
      this.dashCd = 0.8;
      this.dashTime = 0.16;
      this.invuln = Math.max(this.invuln, 0.25);
      this.vx = this.dashDirX * 950;
      this.vy = this.dashDirY * 950;
      Particles.burst(this.x, this.y, '#ffffff', 10, 220, 4);
    }
    if (this.dashTime > 0) {
      this.dashTime -= dt;
      Particles.trail(this.x, this.y, '#9fe8ff');
    }
    const sp = Math.hypot(this.vx, this.vy);
    if (sp > maxV && this.dashTime <= 0) {
      const k = maxV / sp;
      this.vx *= k; this.vy *= k;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.x = Math.max(14, Math.min(W - 14, this.x));
    this.y = Math.max(14, Math.min(H - 14, this.y));
  }
  hit() {
    if (this.invuln > 0 || this.dead) return false;
    this.hp -= 1;
    this.invuln = 1.2;
    Particles.burst(this.x, this.y, '#ffffff', 18, 300, 6);
    Particles.shake(14);
    Particles.doFlash(0.35);
    if (this.hp <= 0) {
      this.dead = true;
      Particles.burst(this.x, this.y, '#ffffff', 40, 420, 8);
      Particles.shake(22);
      Particles.doFlash(0.7);
    }
    return true;
  }
  draw(ctx) {
    if (this.dead) return;
    if (this.invuln > 0 && Math.floor(this.invuln * 12) % 2 === 0) return; // blink
    const s = this.size;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.dashTime > 0) ctx.rotate(Math.atan2(this.dashDirY, this.dashDirX) * 0.15);
    ctx.shadowColor = '#9fe8ff';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffffff';
    rr(ctx, -s / 2, -s / 2, s, s, 6);
    ctx.fill();
    ctx.shadowBlur = 0;
    const scared = this.invuln > 0.4 || this.dashTime > 0;
    ctx.fillStyle = '#0b0b22';
    const ew = scared ? 6 : 4;
    ctx.fillRect(-7, -3, ew, scared ? 7 : 5);
    ctx.fillRect(3, -3, ew, scared ? 7 : 5);
    if (scared) ctx.fillRect(-3, 6, 6, 2);
    ctx.restore();
  }
}
