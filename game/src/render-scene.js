// Canvas battle stage: obsidian clockwork backdrop with turning gears, the brass
// warden (player) facing the foes, telegraphed intents, a targeting arc from the
// hovered card, and floating combat numbers fed by combat events.

import { nextMove, intentLabel, intentKind } from './enemies.js';

const W = 1280;
const H = 720;

export class Scene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    canvas.width = W;
    canvas.height = H;
    this.popups = [];
    this.flashes = new Map(); // key: 'player' | foe index -> expiry time
    this.hoverCard = null; // {x, y, needsTarget}
    this.time = 0;
  }

  foePos(i, count) {
    const spacing = count > 1 ? 190 : 0;
    const startX = 880 - ((count - 1) * spacing) / 2;
    return { x: startX + i * spacing, y: 296 + (i % 2) * 24 };
  }

  playerPos() {
    return { x: 240, y: 324 };
  }

  addPopup(x, y, text, color, big = false) {
    this.popups.push({ x, y, text, color, born: this.time, big });
  }

  flash(key) {
    this.flashes.set(key, this.time + 0.35);
  }

  handleEvents(run, events) {
    const combat = run.combat;
    for (const ev of events) {
      if (ev.kind === 'foeHit') {
        const pos = this.foePos(ev.foe, combat.foes.length);
        this.addPopup(pos.x, pos.y - 110, ev.dmg > 0 ? `-${ev.dmg}` : 'Blocked', ev.source === 'burn' ? '#ffb03a' : '#ff5d5d', ev.dmg >= 12);
        this.flash(ev.foe);
      } else if (ev.kind === 'playerHit') {
        const pos = this.playerPos();
        this.addPopup(pos.x, pos.y - 130, ev.dmg > 0 ? `-${ev.dmg}` : 'Blocked', '#ff5d5d', ev.dmg >= 12);
        this.flash('player');
      } else if (ev.kind === 'block') {
        const pos = this.playerPos();
        this.addPopup(pos.x, pos.y - 130, `+${ev.amt} Block`, '#7fd4e8');
      } else if (ev.kind === 'status') {
        const pos = ev.foe != null ? this.foePos(ev.foe, combat.foes.length) : this.playerPos();
        this.addPopup(pos.x, pos.y - 150, `${ev.status} +${ev.amt}`, '#ffd76a');
      } else if (ev.kind === 'foeDown') {
        const pos = this.foePos(ev.foe, combat.foes.length);
        this.addPopup(pos.x, pos.y - 90, 'SCRAPPED', '#f6c453', true);
      }
    }
  }

  draw(run, dt) {
    this.time += dt;
    const c = this.ctx;
    this.drawBackdrop(c);
    if (run.screen === 'combat' && run.combat) this.drawCombat(c, run);
    this.drawPopups(c);
  }

  drawBackdrop(c) {
    const grad = c.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#171126');
    grad.addColorStop(0.55, '#100c1c');
    grad.addColorStop(1, '#0a0812');
    c.fillStyle = grad;
    c.fillRect(0, 0, W, H);
    // Ember motes drifting up.
    c.fillStyle = 'rgba(255,150,60,0.5)';
    for (let i = 0; i < 26; i++) {
      const x = ((i * 173 + this.time * (8 + (i % 5) * 3)) % W + W) % W;
      const y = H - (((i * 97 + this.time * 22) % (H + 40)) + H + 40) % (H + 40);
      c.beginPath();
      c.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2);
      c.fill();
    }
    this.drawGear(c, 1120, 110, 120, 12, this.time * 0.08, 'rgba(120,92,46,0.35)');
    this.drawGear(c, 130, 120, 80, 9, -this.time * 0.11, 'rgba(120,92,46,0.30)');
    this.drawGear(c, 640, 90, 60, 8, this.time * 0.06, 'rgba(90,70,120,0.28)');
    // Floor plate.
    c.fillStyle = '#1d1630';
    c.fillRect(0, 470, W, H - 470);
    c.fillStyle = 'rgba(246,196,83,0.16)';
    c.fillRect(0, 470, W, 3);
    c.strokeStyle = 'rgba(246,196,83,0.08)';
    for (let x = 40; x < W; x += 90) {
      c.beginPath(); c.moveTo(x, 473); c.lineTo(x - 30, H); c.stroke();
    }
    // Soft vignette so the arena centre carries the eye.
    const vig = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4,2,10,0.45)');
    c.fillStyle = vig;
    c.fillRect(0, 0, W, H);
  }

  drawGear(c, cx, cy, r, teeth, rot, color) {
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    c.fillStyle = color;
    for (let i = 0; i < teeth; i++) {
      c.save();
      c.rotate((i / teeth) * Math.PI * 2);
      c.fillRect(-r * 0.12, -r, r * 0.24, r * 0.3);
      c.restore();
    }
    c.beginPath(); c.arc(0, 0, r * 0.78, 0, Math.PI * 2); c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath(); c.arc(0, 0, r * 0.3, 0, Math.PI * 2); c.fill();
    c.globalCompositeOperation = 'source-over';
    c.restore();
  }

  drawCombat(c, run) {
    const combat = run.combat;
    const pp = this.playerPos();
    this.drawWarden(c, pp.x, pp.y, run);
    combat.foes.forEach((foe, i) => {
      const pos = this.foePos(i, combat.foes.length);
      if (foe.alive) this.drawFoe(c, pos.x, pos.y, foe, i === combat.target, i);
      else this.drawScrap(c, pos.x, pos.y);
    });
    if (this.hoverCard?.needsTarget) {
      const tp = this.foePos(combat.target, combat.foes.length);
      this.drawTargetArc(c, this.hoverCard.x, this.hoverCard.y, tp.x, tp.y - 60);
    }
  }

  drawTargetArc(c, x1, y1, x2, y2) {
    const mx = (x1 + x2) / 2;
    const my = Math.min(y1, y2) - 160;
    c.strokeStyle = '#ffd76a';
    c.lineWidth = 3;
    c.setLineDash([8, 6]);
    c.beginPath();
    c.moveTo(x1, y1);
    c.quadraticCurveTo(mx, my, x2, y2);
    c.stroke();
    c.setLineDash([]);
    c.beginPath(); c.arc(x2, y2, 16, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(x2, y2, 4, 0, Math.PI * 2); c.fillStyle = '#ffd76a'; c.fill();
  }

  drawWarden(c, x, y, run) {
    const p = run.player;
    const bob = Math.sin(this.time * 2.2) * 4;
    const flashing = (this.flashes.get('player') ?? 0) > this.time;
    c.save();
    c.translate(x, y + bob);
    // Cloak body.
    c.fillStyle = flashing ? '#ff8a7a' : '#3a2c5e';
    c.beginPath();
    c.moveTo(-42, 110); c.quadraticCurveTo(-52, -10, -20, -58);
    c.lineTo(20, -58); c.quadraticCurveTo(52, -10, 42, 110);
    c.closePath(); c.fill();
    // Brass helm with furnace visor.
    c.fillStyle = flashing ? '#ffd0a8' : '#c9962e';
    c.beginPath(); c.arc(0, -72, 34, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1a1206';
    c.fillRect(-22, -80, 44, 12);
    c.fillStyle = '#ffb03a';
    c.fillRect(-18, -77, 12, 5); c.fillRect(6, -77, 12, 5);
    // Brass pauldrons, belt and a furnace-lit tabard stripe.
    c.fillStyle = flashing ? '#ffd0a8' : '#c9962e';
    c.beginPath(); c.ellipse(-38, -44, 20, 13, -0.4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(38, -44, 20, 13, 0.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#241a08';
    c.fillRect(-40, 44, 80, 10);
    c.fillStyle = '#f6c453';
    c.fillRect(-7, 44, 14, 10);
    c.fillStyle = 'rgba(255,122,60,0.85)';
    c.beginPath();
    c.moveTo(-8, -40); c.lineTo(8, -40); c.lineTo(13, 44); c.lineTo(-13, 44);
    c.closePath(); c.fill();
    // Shoulder gear + ember core.
    this.drawGear(c, -52, -30, 17, 8, this.time * 0.7, '#c9962e');
    c.fillStyle = '#ff7a3c';
    c.beginPath(); c.arc(0, -6, 11 + Math.sin(this.time * 5) * 2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffe9a8';
    c.beginPath(); c.arc(0, -6, 5, 0, Math.PI * 2); c.fill();
    c.restore();
    this.drawUnitBar(c, x, y + 128, p.hp, p.maxHp, p.block, 'YOU · Brass Warden');
    this.drawStatusPips(c, x, y + 158, [
      p.block > 0 ? [`🛡 ${p.block}`, '#7fd4e8'] : null,
      p.plated > 0 ? [`Plated ${p.plated}`, '#9be7ff'] : null,
      p.str > 0 ? [`Str +${p.str}`, '#ffd76a'] : null,
      p.vuln > 0 ? [`Vuln ${p.vuln}`, '#ff8ab0'] : null,
      p.weak > 0 ? [`Weak ${p.weak}`, '#b8a06a'] : null,
    ]);
  }

  drawFoe(c, x, y, foe, targeted, index) {
    const bob = Math.sin(this.time * 2.6 + index * 1.7) * 5;
    const flashing = (this.flashes.get(index) ?? 0) > this.time;
    const scale = foe.tier === 'boss' ? 1.55 : foe.tier === 'elite' ? 1.2 : 1;
    c.save();
    c.translate(x, y + bob);
    c.scale(scale, scale);
    if (targeted) {
      c.strokeStyle = '#ffd76a';
      c.lineWidth = 3;
      c.beginPath(); c.ellipse(0, 96, 58, 14, 0, 0, Math.PI * 2); c.stroke();
    }
    c.fillStyle = flashing ? '#ffffff' : foe.hue;
    this.drawFoeBody(c, foe);
    c.restore();
    const move = nextMove(foe);
    this.drawIntent(c, x, y - 126 * scale, move);
    this.drawUnitBar(c, x, y + 104 * scale, foe.hp, foe.maxHp, foe.block, foe.name);
    this.drawStatusPips(c, x, y + 104 * scale + 30, [
      foe.block > 0 ? [`🛡 ${foe.block}`, '#7fd4e8'] : null,
      foe.burn > 0 ? [`🔥 ${foe.burn}`, '#ffb03a'] : null,
      foe.vuln > 0 ? [`Vuln ${foe.vuln}`, '#ff8ab0'] : null,
      foe.weak > 0 ? [`Weak ${foe.weak}`, '#b8a06a'] : null,
      foe.str > 0 ? [`Str +${foe.str}`, '#ffd76a'] : null,
    ]);
  }

  drawFoeBody(c, foe) {
    const s = foe.shape;
    if (s === 'rat') {
      c.beginPath(); c.ellipse(0, 30, 52, 32, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(42, 12, 20, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(34, -8, 9, 0, Math.PI * 2); c.fill();
      c.strokeStyle = c.fillStyle; c.lineWidth = 5;
      c.beginPath(); c.moveTo(-50, 36); c.quadraticCurveTo(-84, 20, -78, -6); c.stroke();
    } else if (s === 'golem' || s === 'archon') {
      c.fillRect(-46, -40, 92, 110);
      c.beginPath(); c.arc(0, -62, 30, 0, Math.PI * 2); c.fill();
      c.fillRect(-66, -30, 18, 74); c.fillRect(48, -30, 18, 74);
      if (s === 'archon') {
        c.beginPath();
        c.moveTo(-26, -88); c.lineTo(-14, -112); c.lineTo(0, -90); c.lineTo(14, -112); c.lineTo(26, -88);
        c.closePath(); c.fill();
      }
    } else if (s === 'wraith') {
      c.beginPath();
      c.moveTo(-34, 80); c.quadraticCurveTo(-44, -20, 0, -70);
      c.quadraticCurveTo(44, -20, 34, 80);
      c.lineTo(18, 62); c.lineTo(4, 80); c.lineTo(-10, 62); c.lineTo(-22, 80);
      c.closePath(); c.fill();
    } else if (s === 'warden') {
      c.fillRect(-36, -30, 72, 100);
      c.beginPath(); c.arc(0, -48, 24, 0, Math.PI * 2); c.fill();
      c.fillRect(-52, -14, 14, 60); c.fillRect(38, -14, 14, 60);
    } else {
      c.beginPath(); c.arc(0, 10, 44, 0, Math.PI * 2); c.fill();
      c.beginPath();
      c.moveTo(-20, -26); c.lineTo(-30, -54); c.lineTo(-4, -36);
      c.moveTo(20, -26); c.lineTo(30, -54); c.lineTo(4, -36);
      c.fill();
    }
    // Eyes.
    c.fillStyle = '#140f22';
    c.beginPath(); c.arc(-12, -8, 5, 0, Math.PI * 2); c.arc(12, -8, 5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffe45e';
    c.beginPath(); c.arc(-12, -8, 2, 0, Math.PI * 2); c.arc(12, -8, 2, 0, Math.PI * 2); c.fill();
    // Chest gear.
    this.drawGear(c, 0, 34, 17, 8, -this.time * 0.9, 'rgba(20,15,34,0.55)');
  }

  drawScrap(c, x, y) {
    c.save();
    c.translate(x, y + 60);
    c.fillStyle = 'rgba(140,120,90,0.5)';
    c.beginPath(); c.ellipse(0, 20, 52, 16, 0, 0, Math.PI * 2); c.fill();
    this.drawGear(c, -14, 8, 16, 7, 0.6, 'rgba(160,135,90,0.6)');
    this.drawGear(c, 18, 14, 11, 6, 1.4, 'rgba(160,135,90,0.5)');
    c.restore();
  }

  drawIntent(c, x, y, move) {
    const kind = intentKind(move);
    const icons = { attack: '⚔', defend: '🛡', buff: '⬆', debuff: '⬇' };
    const colors = { attack: '#ff5d5d', defend: '#7fd4e8', buff: '#ffd76a', debuff: '#c792ff' };
    c.save();
    c.fillStyle = 'rgba(16,12,28,0.88)';
    c.strokeStyle = colors[kind];
    c.lineWidth = 2;
    const w = 104, h = 34;
    c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 9); c.fill(); c.stroke();
    c.fillStyle = colors[kind];
    c.font = 'bold 16px Georgia, serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(`${icons[kind]} ${intentLabel(move)}`, x, y + 1);
    c.restore();
  }

  drawUnitBar(c, x, y, hp, maxHp, block, name) {
    const w = 150, h = 14;
    c.save();
    c.fillStyle = 'rgba(10,8,18,0.85)';
    c.beginPath(); c.roundRect(x - w / 2 - 3, y - 24, w + 6, 44, 8); c.fill();
    c.fillStyle = '#f3e9d2';
    c.font = 'bold 13px Georgia, serif';
    c.textAlign = 'center';
    c.fillText(name, x, y - 8);
    c.fillStyle = '#3a1420';
    c.beginPath(); c.roundRect(x - w / 2, y, w, h, 5); c.fill();
    c.fillStyle = hp / maxHp > 0.35 ? '#e84a5f' : '#ff2e4d';
    c.beginPath(); c.roundRect(x - w / 2, y, Math.max(0, (w * hp) / maxHp), h, 5); c.fill();
    c.fillStyle = '#fff';
    c.font = 'bold 11px Georgia, serif';
    c.fillText(`${hp}/${maxHp}${block > 0 ? `  🛡${block}` : ''}`, x, y + h - 2);
    c.restore();
  }

  drawStatusPips(c, x, y, pips) {
    const list = pips.filter(Boolean);
    if (list.length === 0) return;
    c.save();
    c.font = 'bold 12px Georgia, serif';
    const widths = list.map(([t]) => c.measureText(t).width + 14);
    const total = widths.reduce((a, b) => a + b, 0) + (list.length - 1) * 6;
    let cx = x - total / 2;
    list.forEach(([text, color], i) => {
      c.fillStyle = 'rgba(16,12,28,0.85)';
      c.strokeStyle = color;
      c.lineWidth = 1;
      c.beginPath(); c.roundRect(cx, y, widths[i], 20, 6); c.fill(); c.stroke();
      c.fillStyle = color;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, cx + widths[i] / 2, y + 11);
      cx += widths[i] + 6;
    });
    c.restore();
  }

  drawPopups(c) {
    this.popups = this.popups.filter((p) => this.time - p.born < 1.15);
    c.save();
    c.textAlign = 'center';
    for (const p of this.popups) {
      const age = this.time - p.born;
      const alpha = age < 0.7 ? 1 : 1 - (age - 0.7) / 0.45;
      c.globalAlpha = Math.max(0, alpha);
      c.font = `bold ${p.big ? 34 : 24}px Georgia, serif`;
      c.strokeStyle = 'rgba(10,6,16,0.9)';
      c.lineWidth = 5;
      const y = p.y - age * 46;
      c.strokeText(p.text, p.x, y);
      c.fillStyle = p.color;
      c.fillText(p.text, p.x, y);
    }
    c.restore();
  }
}
