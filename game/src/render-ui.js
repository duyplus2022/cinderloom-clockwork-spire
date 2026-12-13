// DOM interface layer: top HUD (HP, gold, relics, energy), the fanned hand of cards,
// and one overlay per screen (title, spire map, draft, forge, merchant, shrine, summary).
// main.js passes callbacks; this module only builds DOM and reports clicks back.

import { resolveCard, cardTitle, cardArt, cardKeywords } from './cards.js';
import { RELIC_BY_ID, relicArt } from './relics.js';
import { NODE_TYPES } from './map.js';
import { playable } from './combat.js';

const $ = (sel) => document.querySelector(sel);

export function cardHTML(entry, opts = {}) {
  const card = resolveCard(entry);
  const playableCls = opts.dim ? ' dim' : '';
  const num = opts.num != null ? `<span class="card-num">${opts.num}</span>` : '';
  return `<div class="card type-${card.type.toLowerCase()}${playableCls}" ${opts.attrs ?? ''}>
    <div class="card-cost">${card.cost}</div>${num}
    <div class="card-name">${cardTitle(entry)}</div>
    <div class="card-art">${cardArt(card)}</div>
    <div class="card-type">${card.type} · ${card.rarity}${cardKeywords(card).length ? ` · ${cardKeywords(card).join(' · ')}` : ''}</div>
    <div class="card-text">${card.text}</div>
  </div>`;
}

export function renderHUD(run, cb) {
  const p = run.player;
  const relics = run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic" title="${r.name} — ${r.text}">${relicArt(r)}</span>`;
  }).join('');
  const energy = run.screen === 'combat' && run.combat
    ? `<div class="energy" title="Energy">${'◆'.repeat(run.combat.energy)}${'◇'.repeat(Math.max(0, run.combat.maxEnergy - run.combat.energy))}<span>${run.combat.energy}/${run.combat.maxEnergy}</span></div>`
    : '';
  const floor = run.currentNodeId ? run.map.byId[run.currentNodeId].floor : 0;
  $('#hud').innerHTML = `
    <div class="hud-left">
      <span class="logo">CINDERLOOM</span>
      <span class="hud-hp">❤ ${p.hp}/${p.maxHp}</span>
      <span class="hud-gold">⚙ ${run.gold} gold</span>
      <span class="hud-floor">Floor ${floor}/10</span>
    </div>
    <div class="hud-mid">${energy}</div>
    <div class="hud-right">
      <span class="relics">${relics}</span>
      <button class="hud-btn" id="btn-deck">Deck (${run.deck.length}) [D]</button>
      <button class="hud-btn" id="btn-mute">${cb.muted ? '🔇 [M]' : '🔊 [M]'}</button>
    </div>`;
  $('#btn-deck').addEventListener('click', () => cb.onToggleDeck());
  $('#btn-mute').addEventListener('click', () => cb.onToggleMute());
  $('#log').innerHTML = run.log.map((l) => `<div>${l}</div>`).join('');
}

export function renderHand(run, cb, scene) {
  const hand = $('#hand');
  const actions = $('#actions');
  if (run.screen !== 'combat' || !run.combat) {
    hand.innerHTML = '';
    actions.innerHTML = '';
    return;
  }
  const combat = run.combat;
  const n = combat.hand.length;
  hand.innerHTML = combat.hand.map((entry, i) => {
    const card = resolveCard(entry);
    const ok = playable(run, combat, i);
    const mid = (n - 1) / 2;
    const rot = (i - mid) * 4.5;
    const lift = Math.abs(i - mid) * 7;
    return `<div class="hand-slot" data-i="${i}" style="transform: rotate(${rot}deg) translateY(${lift}px); z-index:${10 + i}">
      ${cardHTML(entry, { dim: !ok, num: i < 9 ? i + 1 : null })}
      <div class="card-hint">${card.target === 'enemy' ? 'targeted' : card.target === 'all' ? 'all foes' : ''}</div>
    </div>`;
  }).join('');
  hand.querySelectorAll('.hand-slot').forEach((slot) => {
    const i = Number(slot.dataset.i);
    slot.addEventListener('click', () => cb.onPlay(i));
    slot.addEventListener('mouseenter', () => {
      const card = resolveCard(combat.hand[i]);
      const r = slot.getBoundingClientRect();
      const stage = $('#stage').getBoundingClientRect();
      scene.hoverCard = {
        x: ((r.left + r.width / 2 - stage.left) / stage.width) * 1280,
        y: ((r.top - stage.top) / stage.height) * 720,
        needsTarget: card.target === 'enemy',
      };
    });
    slot.addEventListener('mouseleave', () => { scene.hoverCard = null; });
  });
  actions.innerHTML = `
    <div class="piles">Draw ${combat.drawPile.length} · Discard ${combat.discard.length} · Exhaust ${combat.exhaust.length}</div>
    <button class="end-turn" id="btn-end">End Turn [E]</button>`;
  $('#btn-end').addEventListener('click', () => cb.onEndTurn());
}

function overlay(html) {
  $('#overlay').innerHTML = html;
  $('#overlay').style.display = html ? 'flex' : 'none';
}

export function renderOverlay(run, cb) {
  switch (run.screen) {
    case 'title': return renderTitle(run, cb);
    case 'map': return renderMap(run, cb);
    case 'draft': return renderDraft(run, cb);
    case 'forge': return renderForge(run, cb);
    case 'merchant': return renderMerchant(run, cb);
    case 'shrine': return renderShrine(run, cb);
    case 'summary': return renderSummary(run, cb);
    default: overlay('');
  }
}

function renderTitle(run, cb) {
  overlay(`<div class="panel title-panel">
    <h1>Cinderloom</h1>
    <h2>Clockwork Spire</h2>
    <p class="tagline">A roguelike deckbuilder in a burning brass tower. Draft 25 temperable cards,
    claim 8 relics, and climb 10 branching floors to face <b>The Automaton Archon</b>.</p>
    <div class="title-stats">Seed <b>${run.seed}</b> · 25 cards · 8 relics · 8 foes · 10 floors</div>
    <button class="big-btn" id="btn-start">Begin the Climb</button>
    <button class="ghost-btn" id="btn-new-seed">New Random Seed</button>
    <p class="controls">Mouse: click cards & rooms · Keys: 1–9 play · Tab target · E/Space end turn · D deck · M mute</p>
  </div>`);
  $('#btn-start').addEventListener('click', () => cb.onStart());
  $('#btn-new-seed').addEventListener('click', () => cb.onNewRun());
}

function renderMap(run, cb) {
  const reach = new Set(cb.reachable());
  const W = 900, H = 560;
  const xFor = (col) => 90 + col * ((W - 180) / 3);
  const yFor = (floor) => H - 40 - (floor - 1) * ((H - 95) / 9);
  let edges = '';
  for (const floor of run.map.floors) {
    for (const node of floor) {
      for (const nid of node.next) {
        const up = run.map.byId[nid];
        const active = node.id === run.currentNodeId;
        edges += `<line x1="${xFor(node.col)}" y1="${yFor(node.floor)}" x2="${xFor(up.col)}" y2="${yFor(up.floor)}" class="${active ? 'edge-active' : 'edge'}"/>`;
      }
    }
  }
  let nodes = '';
  for (const floor of run.map.floors) {
    for (const node of floor) {
      const t = NODE_TYPES[node.type];
      const isReach = reach.has(node.id);
      const isHere = node.id === run.currentNodeId;
      const done = run.visited.has(node.id) && !isHere;
      nodes += `<g class="map-node${isReach ? ' reachable' : ''}${isHere ? ' here' : ''}${done ? ' done' : ''}" data-id="${node.id}" transform="translate(${xFor(node.col)},${yFor(node.floor)})">
        <circle r="${node.type === 'boss' ? 26 : 20}" style="--nc:${t.color}"/>
        <text class="node-icon" y="6">${t.icon}</text>
        <text class="node-label" y="33">${t.label}</text>
      </g>`;
    }
  }
  overlay(`<div class="panel map-panel">
    <h2>The Clockwork Spire</h2>
    <p class="panel-sub">Choose your next room. Elites guard relics; the Archon waits on floor 10.</p>
    <svg class="spire-map" viewBox="0 0 ${W} ${H}">${edges}${nodes}</svg>
    <div class="legend">${Object.values(NODE_TYPES).map((t) => `<span><i style="color:${t.color}">${t.icon}</i> ${t.label}</span>`).join('')}</div>
  </div>`);
  document.querySelectorAll('.map-node.reachable').forEach((g) => {
    g.addEventListener('click', () => cb.onTravel(g.dataset.id));
  });
}

function renderDraft(run, cb) {
  const p = run.pending;
  const relicNote = p.relic
    ? `<div class="relic-note">${relicArt(p.relic)}<div><b>Elite relic: ${p.relic.name}</b><br>${p.relic.text}</div></div>`
    : '';
  overlay(`<div class="panel">
    <h2>Victory — Spoils</h2>
    <p class="panel-sub">+${p.gold} gold. Choose a card for your deck, or skip.</p>
    ${relicNote}
    <div class="card-row">${p.choices.map((entry, i) => `<div class="draft-slot" data-i="${i}">${cardHTML(entry)}</div>`).join('')}</div>
    <button class="ghost-btn" id="btn-skip">Skip card</button>
  </div>`);
  document.querySelectorAll('.draft-slot').forEach((slot) => {
    slot.addEventListener('click', () => { cb.onDraft(Number(slot.dataset.i)); });
  });
  $('#btn-skip').addEventListener('click', () => cb.onFinishDraft());
}

function renderForge(run, cb) {
  const temperable = run.deck.map((entry, i) => ({ entry, i })).filter(({ entry }) => !entry.up);
  overlay(`<div class="panel">
    <h2>⚒ Clockwork Forge</h2>
    <p class="panel-sub">Rest by the furnace, or temper one card into its stronger + form.</p>
    <button class="big-btn" id="btn-heal">Heal ${run.pending.healAmt} HP</button>
    <h3>Temper a card</h3>
    <div class="card-row small">${temperable.map(({ entry, i }) => `<div class="draft-slot" data-i="${i}">${cardHTML(entry)}</div>`).join('') || '<p>Every card is already tempered.</p>'}</div>
    <button class="ghost-btn" id="btn-leave">Leave</button>
  </div>`);
  $('#btn-heal').addEventListener('click', () => cb.onForgeHeal());
  $('#btn-leave').addEventListener('click', () => cb.onLeave());
  document.querySelectorAll('.draft-slot').forEach((slot) => {
    slot.addEventListener('click', () => cb.onTemper(Number(slot.dataset.i)));
  });
}

function renderMerchant(run, cb) {
  const shop = run.pending;
  const cards = shop.cards.map((item, i) => `<div class="shop-item">
      ${cardHTML(item.entry, { dim: item.sold || run.gold < item.price })}
      <button class="buy-btn" data-buy="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>${item.sold ? 'Sold' : `Buy ⚙ ${item.price}`}</button>
    </div>`).join('');
  const relic = shop.relic ? `<div class="shop-relic">
      ${relicArt(shop.relic.relic)}
      <div><b>${shop.relic.relic.name}</b><br>${shop.relic.relic.text}</div>
      <button class="buy-btn" id="btn-buy-relic" ${shop.relic.sold || run.gold < shop.relic.price ? 'disabled' : ''}>${shop.relic.sold ? 'Sold' : `Buy ⚙ ${shop.relic.price}`}</button>
    </div>` : '';
  overlay(`<div class="panel">
    <h2>⚖ Brasswright Merchant</h2>
    <p class="panel-sub">You carry ⚙ ${run.gold} gold. Fine wares, fair prices, no refunds.</p>
    <div class="card-row">${cards}</div>
    ${relic}
    <div class="shop-row">
      <button class="buy-btn" id="btn-buy-heal" ${shop.healSold || run.gold < shop.healPrice ? 'disabled' : ''}>${shop.healSold ? 'Healed' : `Heal ${shop.healAmt} HP — ⚙ ${shop.healPrice}`}</button>
      <button class="buy-btn" id="btn-purge-mode" ${shop.purgeSold || run.gold < shop.purgePrice ? 'disabled' : ''}>${shop.purgeSold ? 'Purged' : `Purge a card — ⚙ ${shop.purgePrice}`}</button>
    </div>
    <div id="purge-zone"></div>
    <button class="ghost-btn" id="btn-leave">Leave shop</button>
  </div>`);
  document.querySelectorAll('[data-buy]').forEach((btn) => {
    btn.addEventListener('click', () => cb.onBuyCard(Number(btn.dataset.buy)));
  });
  $('#btn-buy-relic')?.addEventListener('click', () => cb.onBuyRelic());
  $('#btn-buy-heal').addEventListener('click', () => cb.onBuyHeal());
  $('#btn-purge-mode').addEventListener('click', () => {
    $('#purge-zone').innerHTML = `<h3>Choose a card to purge</h3><div class="card-row small">${run.deck.map((entry, i) => `<div class="draft-slot purge-slot" data-i="${i}">${cardHTML(entry)}</div>`).join('')}</div>`;
    document.querySelectorAll('.purge-slot').forEach((slot) => {
      slot.addEventListener('click', () => cb.onPurge(Number(slot.dataset.i)));
    });
  });
  $('#btn-leave').addEventListener('click', () => cb.onLeave());
}

function renderShrine(run, cb) {
  const relic = run.pending.relic;
  overlay(`<div class="panel">
    <h2>✦ Relic Shrine</h2>
    <p class="panel-sub">An old machine-altar hums with stored aether.</p>
    ${relic ? `<div class="relic-note big">${relicArt(relic)}<div><b>${relic.name}</b><br>${relic.text}</div></div>
    <button class="big-btn" id="btn-shrine-relic">Claim the relic</button>` : '<p>No relics remain in the spire.</p>'}
    <button class="ghost-btn" id="btn-shrine-heal">Rest instead (heal 25%)</button>
  </div>`);
  $('#btn-shrine-relic')?.addEventListener('click', () => cb.onShrineRelic());
  $('#btn-shrine-heal').addEventListener('click', () => cb.onShrineHeal());
}

function renderSummary(run, cb) {
  const s = run.stats;
  const win = run.result === 'victory';
  overlay(`<div class="panel">
    <h2>${win ? '♛ The Archon Falls' : 'The Spire Claims Another'}</h2>
    <p class="panel-sub">${win
      ? 'The Clockwork Spire winds down. Its gears rest, and the cinderloom cools.'
      : `Your climb ends on floor ${s.floorsCleared}. The spire keeps its secrets.`}</p>
    <div class="summary-grid">
      <div><b>${s.floorsCleared}/10</b><span>floors reached</span></div>
      <div><b>${s.combatsWon}</b><span>combats won</span></div>
      <div><b>${s.elitesWon}</b><span>elites felled</span></div>
      <div><b>${run.deck.length}</b><span>cards in deck</span></div>
      <div><b>${run.relics.length}/8</b><span>relics held</span></div>
      <div><b>${s.goldEarned}</b><span>gold earned</span></div>
    </div>
    <button class="big-btn" id="btn-again">Climb Again</button>
  </div>`);
  $('#btn-again').addEventListener('click', () => cb.onNewRun());
}

export function renderDeckView(run, open) {
  const view = $('#deckview');
  if (!open) { view.style.display = 'none'; view.innerHTML = ''; return; }
  view.style.display = 'flex';
  view.innerHTML = `<div class="panel deck-panel">
    <h2>Your Deck (${run.deck.length})</h2>
    <div class="card-row wrap">${run.deck.map((entry) => cardHTML(entry)).join('')}</div>
    <p class="panel-sub">Press D or click outside to close.</p>
  </div>`;
  view.addEventListener('click', (e) => { if (e.target === view) renderDeckView(run, false); });
}
