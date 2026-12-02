'use strict';
// Particles, screen shake and white flashes.
const Particles = {
  list: [],
  shakeAmt: 0,
  flash: 0,
  burst: function (x, y, color, n, speed, size) {
    n = n || 14; speed = speed || 260; size = size || 6;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const s = speed * (0.3 + Math.random() * 0.7);
      this.list.push({
        x: x, y: y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 0.5 + Math.random() * 0.4, t: 0,
        size: size * (0.5 + Math.random()),
        color: color, tri: Math.random() < 0.5
      });
    }
  },
  trail: function (x, y, color) {
    this.list.push({
      x: x, y: y,
      vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40,
      life: 0.3, t: 0, size: 5, color: color, tri: false
    });
  },
  shake: function (a) { this.shakeAmt = Math.max(this.shakeAmt, a); },
  doFlash: function (a) { this.flash = Math.max(this.flash, a || 0.5); },
  update: function (dt) {
    this.shakeAmt *= Math.pow(0.001, dt);
    if (this.shakeAmt < 0.3) this.shakeAmt = 0;
    this.flash = Math.max(0, this.flash - dt * 2.5);
    const fr = Math.pow(0.05, dt);
    for (const p of this.list) {
      p.t += dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= fr; p.vy *= fr;
    }
    this.list = this.list.filter(function (p) { return p.t < p.life; });
  },
  draw: function (ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = 1 - p.t / p.life;
      ctx.fillStyle = p.color;
      if (p.tri) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - p.size);
        ctx.lineTo(p.x + p.size, p.y + p.size);
        ctx.lineTo(p.x - p.size, p.y + p.size);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  },
  drawFlash: function (ctx) {
    if (this.flash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + this.flash + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }
};
