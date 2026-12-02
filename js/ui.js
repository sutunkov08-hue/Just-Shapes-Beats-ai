'use strict';
// Menu, HUD, pause, story screens, chapter cards, win screen.
const UI = {
  drawMenu: function (ctx, g) {
    drawBG(ctx);
    ctx.textAlign = 'center';
    ctx.font = '900 92px Arial Black, Arial, sans-serif';
    ctx.fillStyle = PINK;
    ctx.fillText('SHAPE & SOUND', W / 2 + 6, 206 + 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('SHAPE & SOUND', W / 2, 206);
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillStyle = '#9aa3d0';
    ctx.fillText('A JUST SHAPES & BEATS STYLE WEB ARCADE', W / 2, 246);
    if (Math.floor(Date.now() / 500) % 2 === 0) {
      ctx.font = '700 22px Arial, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('SELECT A CHAPTER', W / 2, 300);
    }
    g.menuBtns = [];
    for (let i = 0; i < LEVELS.length; i++) {
      const bw = 560, bh = 66;
      const bx = W / 2 - bw / 2;
      const by = 330 + i * 86;
      const locked = i > g.progress;
      const hov = !locked && g.mouse.x > bx && g.mouse.x < bx + bw && g.mouse.y > by && g.mouse.y < by + bh;
      ctx.fillStyle = hov ? 'rgba(126,232,250,0.18)' : 'rgba(255,255,255,0.06)';
      rr(ctx, bx, by, bw, bh, 12); ctx.fill();
      ctx.strokeStyle = hov ? '#7ee8fa' : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      rr(ctx, bx, by, bw, bh, 12); ctx.stroke();
      ctx.textAlign = 'left';
      ctx.font = '900 26px Arial Black, Arial, sans-serif';
      ctx.fillStyle = locked ? '#555a80' : '#ffffff';
      ctx.fillText(LEVELS[i].name + ' — ' + LEVELS[i].sub, bx + 28, by + 42);
      if (locked) {
        ctx.fillStyle = '#555a80';
        rr(ctx, bx + bw - 48, by + 22, 26, 20, 3); ctx.fill();
        ctx.beginPath();
        ctx.arc(bx + bw - 35, by + 22, 8, Math.PI, 0);
        ctx.stroke();
      }
      g.menuBtns.push({ x: bx, y: by, w: bw, h: bh, idx: i, locked: locked });
    }
    ctx.textAlign = 'center';
    ctx.font = '600 18px Arial, sans-serif';
    ctx.fillStyle = '#7d86b8';
    ctx.fillText('WASD / ARROWS — MOVE      SPACE — DASH      ESC — PAUSE', W / 2, 660);
    ctx.fillText('EVERYTHING PINK KILLS. EVERYTHING WHITE IS YOURS.', W / 2, 688);
  },
  drawHUD: function (ctx, g) {
    for (let i = 0; i < g.player.maxHp; i++) {
      ctx.fillStyle = i < g.player.hp ? '#ffffff' : 'rgba(255,255,255,0.15)';
      rr(ctx, 26 + i * 34, 24, 24, 24, 6);
      ctx.fill();
    }
    const len = g.level.track.lengthBeats;
    const frac = Math.min(1, Math.max(0, g.beat / len));
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, 0, W, 5);
    ctx.fillStyle = PINK;
    ctx.fillRect(0, 0, W * frac, 5);
    ctx.font = '700 16px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9aa3d0';
    ctx.fillText(g.level.track.name, 26, 72);
    if (g.boss && g.beat > 8 && g.beat < len) {
      ctx.textAlign = 'center';
      ctx.font = '900 22px Arial Black, Arial, sans-serif';
      ctx.fillStyle = PINK;
      ctx.fillText(g.boss.name, W / 2, H - 34);
      const bf = 1 - Math.min(1, g.beat / len);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(W / 2 - 260, H - 24, 520, 8);
      ctx.fillStyle = PINK;
      ctx.fillRect(W / 2 - 260, H - 24, 520 * bf, 8);
    }
  },
  drawChapterCard: function (ctx, g) {
    const t = g.levelTime;
    if (t > 3) return;
    const a = t < 0.5 ? t / 0.5 : (t > 2.4 ? Math.max(0, 1 - (t - 2.4) / 0.6) : 1);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = '900 64px Arial Black, Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(g.level.name, W / 2, H / 2 - 20);
    ctx.font = '900 34px Arial Black, Arial, sans-serif';
    ctx.fillStyle = PINK;
    ctx.fillText(g.level.sub, W / 2, H / 2 + 34);
    ctx.globalAlpha = 1;
  },
  drawPause: function (ctx) {
    ctx.fillStyle = 'rgba(5,5,18,0.75)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.font = '900 72px Arial Black, Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED', W / 2, H / 2 - 20);
    ctx.font = '600 22px Arial, sans-serif';
    ctx.fillStyle = '#9aa3d0';
    ctx.fillText('ESC — RESUME      Q — QUIT TO MENU', W / 2, H / 2 + 50);
  },
  drawStory: function (ctx, g) {
    drawBG(ctx);
    const bob = Math.sin(Date.now() / 280) * 14;
    ctx.save();
    ctx.translate(W / 2, 230 + bob);
    ctx.shadowColor = '#7ee8fa'; ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, 64, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0a0a1e';
    ctx.fillRect(-24, -12, 12, 14);
    ctx.fillRect(12, -12, 12, 14);
    ctx.strokeStyle = '#0a0a1e'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 10, 18, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.font = '700 34px Arial, sans-serif';
    ctx.fillStyle = '#e8ecff';
    const line = g.storyPages[g.storyPage] || '';
    ctx.fillText(line, W / 2, 430);
    if (Math.floor(Date.now() / 500) % 2 === 0) {
      ctx.font = '600 18px Arial, sans-serif';
      ctx.fillStyle = '#7d86b8';
      ctx.fillText('PRESS ANY KEY', W / 2, 640);
    }
  },
  drawWin: function (ctx, g) {
    ctx.fillStyle = 'rgba(255,255,255,' + g.winFade + ')';
    ctx.fillRect(0, 0, W, H);
    if (g.winFade > 0.6) {
      const a = (g.winFade - 0.6) / 0.4;
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0a0a1e';
      ctx.font = '900 72px Arial Black, Arial, sans-serif';
      ctx.fillText('THE WORLD IS CLEAN', W / 2, 280);
      ctx.font = '700 26px Arial, sans-serif';
      ctx.fillStyle = '#444a70';
      ctx.fillText('The corruption is gone. The shapes dance again.', W / 2, 350);
      // celebrating shapes
      const t = Date.now() / 300;
      for (let i = 0; i < 9; i++) {
        const x = 140 + i * 125;
        const y = 430 + Math.sin(t + i) * 16;
        ctx.fillStyle = i % 3 === 0 ? '#7ee8fa' : '#0a0a1e';
        if (i % 3 === 1) {
          ctx.beginPath(); ctx.arc(x, y, 16, 0, TAU); ctx.fill();
        } else if (i % 3 === 2) {
          ctx.beginPath();
          ctx.moveTo(x, y - 16); ctx.lineTo(x + 15, y + 12); ctx.lineTo(x - 15, y + 12);
          ctx.closePath(); ctx.fill();
        } else {
          rr(ctx, x - 14, y - 14, 28, 28, 6); ctx.fill();
        }
      }
      if (Math.floor(Date.now() / 500) % 2 === 0) {
        ctx.fillStyle = '#0a0a1e';
        ctx.font = '700 24px Arial, sans-serif';
        ctx.fillText('THANKS FOR PLAYING — PRESS ANY KEY', W / 2, 620);
      }
      ctx.globalAlpha = 1;
    }
  }
};
