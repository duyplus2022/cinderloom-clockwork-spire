// Turn-based combat engine. Pure state transitions: every function mutates the combat
// object and returns a list of events ({kind, ...}) that the renderer turns into floating
// numbers, flashes and sounds. Statuses: Burn ticks at the start of the owner's turn,
// Vulnerable makes attacks hit 50% harder, Weak makes the owner's attacks 25% softer,
// Plated Armor grants Block at the start of each turn, Strength adds flat attack damage.

import { resolveCard } from './cards.js';
import { nextMove } from './enemies.js';
import { hasRelic } from './relics.js';

export function newCombat(run, foes, rng) {
  const combat = {
    rng,
    turn: 0,
    energy: 0,
    maxEnergy: 3,
    drawPile: rng.shuffle(run.deck.map((entry) => ({ ...entry }))),
    hand: [],
    discard: [],
    exhaust: [],
    foes,
    powers: { furnace: 0, exo: 0, overclock: 0, aura: 0, loop: 0 },
    target: 0,
    over: false,
    won: false,
  };
  run.player.block = 0;
  run.player.plated = 0;
  run.player.str = 0;
  run.player.vuln = 0;
  run.player.weak = 0;
  run.player.burn = 0;
  if (hasRelic(run, 'gilded_pauldron')) run.player.block += 7;
  return combat;
}

const HAND_CAP = 10;

function drawCards(combat, n, events) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= HAND_CAP) break;
    if (combat.drawPile.length === 0) {
      if (combat.discard.length === 0) break;
      combat.drawPile = combat.rng.shuffle(combat.discard);
      combat.discard = [];
      events.push({ kind: 'shuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function burnTick(run, holder, isPlayer, events) {
  if (holder.burn <= 0) return;
  let dmg = holder.burn;
  if (!isPlayer && hasRelic(run, 'cinder_crucible')) dmg += 1;
  holder.burn = Math.max(0, holder.burn - 1);
  dealDamage(run, holder, dmg, { ignoreBlock: true, isPlayer }, events, 'burn');
}

function dealDamage(run, target, raw, opts, events, source = 'attack') {
  let dmg = Math.max(0, Math.round(raw));
  if (source === 'attack' && target.vuln > 0) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (!opts.ignoreBlock && target.block > 0) {
    blocked = Math.min(target.block, dmg);
    target.block -= blocked;
    dmg -= blocked;
  }
  target.hp -= dmg;
  events.push({
    kind: opts.isPlayer ? 'playerHit' : 'foeHit',
    foe: opts.foe ?? null, dmg, blocked, source,
  });
  if (target.hp <= 0 && !opts.isPlayer) {
    target.hp = 0;
    target.alive = false;
    events.push({ kind: 'foeDown', foe: opts.foe });
  }
}

export function startPlayerTurn(run, combat) {
  const events = [];
  combat.turn += 1;
  const p = run.player;
  burnTick(run, p, true, events);
  if (p.hp <= 0) { combat.over = true; events.push({ kind: 'defeat' }); return events; }
  if (p.plated > 0) { p.block += p.plated; events.push({ kind: 'block', amt: p.plated }); }
  if (combat.powers.furnace > 0) {
    for (const foe of combat.foes) if (foe.alive) foe.burn += combat.powers.furnace;
    events.push({ kind: 'powerBurn', amt: combat.powers.furnace });
  }
  combat.maxEnergy = 3 + combat.powers.overclock;
  combat.energy = combat.maxEnergy;
  if (combat.turn === 1 && hasRelic(run, 'brass_escapement')) combat.energy += 1;
  if (hasRelic(run, 'aether_dynamo') && combat.turn % 3 === 0) combat.energy += 1;
  let draw = 5 + combat.powers.loop;
  if (combat.turn === 1 && hasRelic(run, 'chronometer_lens')) draw += 2;
  drawCards(combat, draw, events);
  if (p.vuln > 0) p.vuln -= 1;
  if (p.weak > 0) p.weak -= 1;
  retarget(combat);
  events.push({ kind: 'turnStart', turn: combat.turn });
  return events;
}

function retarget(combat) {
  const first = combat.foes.findIndex((f) => f.alive);
  if (first >= 0 && !combat.foes[combat.target]?.alive) combat.target = first;
}

export function playable(run, combat, handIndex) {
  const entry = combat.hand[handIndex];
  if (!entry || combat.over) return false;
  return resolveCard(entry).cost <= combat.energy;
}

// Play the card at handIndex. Returns events; empty array means the play was illegal.
export function playCard(run, combat, handIndex) {
  const entry = combat.hand[handIndex];
  if (!entry || combat.over) return [];
  const card = resolveCard(entry);
  if (card.cost > combat.energy) return [];
  const events = [{ kind: 'play', card }];
  combat.energy -= card.cost;
  combat.hand.splice(handIndex, 1);
  const fx = card.fx;
  const p = run.player;

  const targets = card.target === 'all'
    ? combat.foes.filter((f) => f.alive)
    : card.target === 'enemy'
      ? [combat.foes[combat.target]].filter((f) => f?.alive)
      : [];

  if (fx.dmg) {
    const hits = fx.hits ?? 1;
    for (const foe of targets) {
      for (let h = 0; h < hits && foe.alive; h++) {
        let dmg = fx.dmg + p.str;
        if (p.weak > 0) dmg = Math.floor(dmg * 0.75);
        dealDamage(run, foe, dmg, { foe: combat.foes.indexOf(foe) }, events);
      }
    }
  }
  for (const foe of targets) {
    if (!foe.alive) continue;
    if (fx.burn) { foe.burn += fx.burn; events.push({ kind: 'status', foe: combat.foes.indexOf(foe), status: 'Burn', amt: fx.burn }); }
    if (fx.vuln) { foe.vuln += fx.vuln; events.push({ kind: 'status', foe: combat.foes.indexOf(foe), status: 'Vuln', amt: fx.vuln }); }
    if (fx.weak) { foe.weak += fx.weak; events.push({ kind: 'status', foe: combat.foes.indexOf(foe), status: 'Weak', amt: fx.weak }); }
  }
  if (fx.block) { p.block += fx.block; events.push({ kind: 'block', amt: fx.block }); }
  if (fx.plated) { p.plated += fx.plated; events.push({ kind: 'status', status: 'Plated', amt: fx.plated }); }
  if (fx.str) { p.str += fx.str; events.push({ kind: 'status', status: 'Str', amt: fx.str }); }
  if (fx.energy) { combat.energy += fx.energy; events.push({ kind: 'energy', amt: fx.energy }); }
  if (fx.draw) drawCards(combat, fx.draw, events);
  if (fx.power) {
    combat.powers[fx.power] += fx.powerAmt ?? 1;
    if (fx.power === 'exo') p.plated += fx.powerAmt;
    if (fx.power === 'aura') p.str += fx.powerAmt;
    events.push({ kind: 'power', power: fx.power, amt: fx.powerAmt });
  }

  if (card.type === 'Power' || card.exhaust) combat.exhaust.push(entry);
  else combat.discard.push(entry);

  retarget(combat);
  if (combat.foes.every((f) => !f.alive)) {
    combat.over = true;
    combat.won = true;
    events.push({ kind: 'victory' });
  }
  return events;
}

export function endPlayerTurn(run, combat) {
  const events = [{ kind: 'turnEnd' }];
  combat.discard.push(...combat.hand);
  combat.hand = [];
  const p = run.player;

  for (let i = 0; i < combat.foes.length; i++) {
    const foe = combat.foes[i];
    if (!foe.alive) continue;
    burnTick(run, foe, false, events);
    if (!foe.alive) continue;
    foe.block = 0;
    const move = nextMove(foe);
    foe.moveIndex += 1;
    events.push({ kind: 'foeMove', foe: i, move });
    if (move.kind === 'attack') {
      const hits = move.hits ?? 1;
      for (let h = 0; h < hits; h++) {
        let dmg = move.dmg + foe.str;
        if (foe.weak > 0) dmg = Math.floor(dmg * 0.75);
        dealDamage(run, p, dmg, { isPlayer: true }, events);
        if (p.hp <= 0) break;
      }
    } else if (move.kind === 'defend') {
      foe.block += move.block;
    } else if (move.kind === 'buff') {
      foe.str += move.str;
    } else if (move.kind === 'debuff') {
      if (move.weak) p.weak += move.weak;
      if (move.vuln) p.vuln += move.vuln;
    }
    if (foe.vuln > 0) foe.vuln -= 1;
    if (foe.weak > 0) foe.weak -= 1;
    if (p.hp <= 0) break;
  }

  if (p.hp <= 0) {
    p.hp = 0;
    combat.over = true;
    events.push({ kind: 'defeat' });
    return events;
  }
  if (combat.foes.every((f) => !f.alive)) {
    combat.over = true;
    combat.won = true;
    events.push({ kind: 'victory' });
    return events;
  }
  p.block = 0;
  events.push(...startPlayerTurn(run, combat));
  return events;
}

export function cycleTarget(combat, dir = 1) {
  const alive = combat.foes.map((f, i) => (f.alive ? i : -1)).filter((i) => i >= 0);
  if (alive.length === 0) return;
  const at = alive.indexOf(combat.target);
  combat.target = alive[(at + dir + alive.length) % alive.length];
}
