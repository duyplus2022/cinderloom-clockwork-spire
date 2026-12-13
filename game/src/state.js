// Run-level state machine: title -> map -> node (combat / forge / merchant / shrine)
// -> rewards -> map ... -> boss -> summary. Owns gold, deck growth and relic hooks
// that fire outside combat (heals, forge bonuses, merchant prices).

import { Rng } from './rng.js';
import { STARTER_DECK, draftChoices, shopCardPrice, CARD_BY_ID } from './cards.js';
import { RELIC_BY_ID, hasRelic, relicOffers } from './relics.js';
import { makeEncounter } from './enemies.js';
import { generateMap, reachableNodes } from './map.js';
import { newCombat, startPlayerTurn } from './combat.js';

export function newRun(seed) {
  const rng = new Rng(seed);
  const run = {
    seed,
    rng,
    screen: 'title', // title | map | combat | draft | forge | merchant | shrine | summary
    player: { hp: 75, maxHp: 75, block: 0, plated: 0, str: 0, vuln: 0, weak: 0, burn: 0 },
    gold: 60,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [],
    map: generateMap(rng.fork('map')),
    currentNodeId: null,
    visited: new Set(),
    combat: null,
    pending: null, // screen-specific payload (draft choices, shop stock, ...)
    stats: { combatsWon: 0, elitesWon: 0, cardsTaken: 0, goldEarned: 0, floorsCleared: 0 },
    result: null, // 'victory' | 'defeat'
    log: [],
  };
  return run;
}

export function log(run, text) {
  run.log.unshift(text);
  if (run.log.length > 6) run.log.pop();
}

export function startRun(run) {
  run.screen = 'map';
  log(run, 'The spire hums. Choose your first room.');
}

export function reachable(run) {
  return reachableNodes(run.map, run.currentNodeId);
}

export function travelTo(run, nodeId) {
  const node = run.map.byId[nodeId];
  run.currentNodeId = nodeId;
  run.visited.add(nodeId);
  run.stats.floorsCleared = Math.max(run.stats.floorsCleared, node.floor);
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    const foes = makeEncounter(run.rng.fork(`enc-${nodeId}`), node.type, node.floor);
    run.combat = newCombat(run, foes, run.rng.fork(`combat-${nodeId}`));
    run.screen = 'combat';
    return startPlayerTurn(run, run.combat);
  }
  if (node.type === 'forge') {
    run.screen = 'forge';
    run.pending = { healAmt: forgeHealAmt(run) };
    return [];
  }
  if (node.type === 'merchant') {
    run.screen = 'merchant';
    run.pending = makeShop(run);
    return [];
  }
  run.screen = 'shrine';
  run.pending = { relic: relicOffers(run.rng, run, 1)[0] ?? null, healed: false };
  return [];
}

function forgeHealAmt(run) {
  let amt = Math.round(run.player.maxHp * 0.3);
  if (hasRelic(run, 'runed_anvil')) amt += 12;
  return amt;
}

function makeShop(run) {
  const cards = draftChoices(run.rng, 3).map((entry) => ({
    entry, price: shopCardPrice(CARD_BY_ID[entry.id]), sold: false,
  }));
  const relic = relicOffers(run.rng, run, 1)[0] ?? null;
  return {
    cards,
    relic: relic ? { relic, price: relic.price, sold: false } : null,
    healPrice: 40, healAmt: 20, healSold: false,
    purgePrice: 75, purgeSold: false,
  };
}

export function heal(run, amt) {
  run.player.hp = Math.min(run.player.maxHp, run.player.hp + amt);
}

export function gainRelic(run, relic) {
  if (!relic || run.relics.includes(relic.id)) return;
  run.relics.push(relic.id);
  if (relic.id === 'vial_quicksilver') {
    run.player.maxHp += 8;
    heal(run, 12);
  }
  log(run, `Relic claimed: ${relic.name}.`);
}

// Called by the UI when combat ends in victory. Returns the reward screen payload.
export function combatVictory(run) {
  const node = run.map.byId[run.currentNodeId];
  run.stats.combatsWon += 1;
  if (node.type === 'elite') run.stats.elitesWon += 1;
  if (hasRelic(run, 'kindled_heart')) heal(run, 3);
  if (node.type === 'boss') {
    run.result = 'victory';
    run.screen = 'summary';
    return null;
  }
  const gold = node.type === 'elite' ? run.rng.int(35, 55) : run.rng.int(15, 30);
  run.gold += gold;
  run.stats.goldEarned += gold;
  const relic = node.type === 'elite' ? relicOffers(run.rng, run, 1)[0] ?? null : null;
  run.screen = 'draft';
  run.pending = { gold, choices: draftChoices(run.rng, 3), relic, taken: false };
  return run.pending;
}

export function combatDefeat(run) {
  run.result = 'defeat';
  run.screen = 'summary';
}

export function takeDraftCard(run, index) {
  const pending = run.pending;
  if (!pending || pending.taken) return;
  const entry = pending.choices[index];
  if (entry) {
    run.deck.push({ ...entry });
    run.stats.cardsTaken += 1;
    log(run, `Added ${CARD_BY_ID[entry.id].name} to the deck.`);
  }
  pending.taken = true;
}

export function finishDraft(run) {
  if (run.pending?.relic) gainRelic(run, run.pending.relic);
  run.pending = null;
  run.combat = null;
  run.screen = 'map';
}

// ---- Forge ----
export function forgeHeal(run) {
  heal(run, run.pending.healAmt);
  log(run, `The forge mends you for ${run.pending.healAmt} HP.`);
  leaveNode(run);
}

export function forgeTemper(run, deckIndex) {
  const entry = run.deck[deckIndex];
  if (!entry || entry.up) return false;
  entry.up = true;
  if (hasRelic(run, 'runed_anvil')) heal(run, 6);
  log(run, `Tempered ${CARD_BY_ID[entry.id].name} into its + form.`);
  leaveNode(run);
  return true;
}

// ---- Merchant ----
export function buyCard(run, index) {
  const item = run.pending.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push({ ...item.entry });
  run.stats.cardsTaken += 1;
  return true;
}

export function buyRelic(run) {
  const item = run.pending.relic;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  gainRelic(run, item.relic);
  return true;
}

export function buyHeal(run) {
  const shop = run.pending;
  if (shop.healSold || run.gold < shop.healPrice) return false;
  run.gold -= shop.healPrice;
  shop.healSold = true;
  heal(run, shop.healAmt);
  return true;
}

export function buyPurge(run, deckIndex) {
  const shop = run.pending;
  if (shop.purgeSold || run.gold < shop.purgePrice || run.deck.length <= 5) return false;
  run.gold -= shop.purgePrice;
  shop.purgeSold = true;
  const [gone] = run.deck.splice(deckIndex, 1);
  log(run, `Purged ${CARD_BY_ID[gone.id].name} from the deck.`);
  return true;
}

// ---- Shrine ----
export function shrineTakeRelic(run) {
  if (run.pending.relic) gainRelic(run, run.pending.relic);
  leaveNode(run);
}

export function shrineHeal(run) {
  heal(run, Math.round(run.player.maxHp * 0.25));
  leaveNode(run);
}

export function leaveNode(run) {
  run.pending = null;
  run.combat = null;
  run.screen = 'map';
}

// ---- Deterministic showcase states for screenshots (?shot=combat|map|draft|boss) ----
export function showcase(seed, shot) {
  const run = newRun(seed);
  startRun(run);
  run.gold = 132;
  run.relics = ['kindled_heart', 'gilded_pauldron'];
  run.deck.push({ id: 'twin_pistons', up: true }, { id: 'plated_vest', up: false }, { id: 'molten_lance', up: false });
  if (shot === 'map') {
    run.visited = new Set(['f1n1', 'f2n1']);
    run.currentNodeId = 'f2n1';
    return { run, events: [] };
  }
  if (shot === 'draft') {
    run.currentNodeId = 'f3n1';
    run.visited = new Set(['f1n1', 'f2n1', 'f3n1']);
    run.screen = 'draft';
    run.pending = {
      gold: 24,
      choices: [{ id: 'archon_breaker', up: false }, { id: 'spark_volley', up: false }, { id: 'chrono_loop', up: false }],
      relic: null, taken: false,
    };
    return { run, events: [] };
  }
  const nodeId = shot === 'boss' ? run.map.floors[9][0].id : 'f4n1';
  run.currentNodeId = nodeId;
  run.visited = new Set(['f1n1', 'f2n1', 'f3n1', nodeId]);
  const node = run.map.byId[nodeId];
  const foes = makeEncounter(run.rng.fork(`enc-${nodeId}`), shot === 'boss' ? 'boss' : 'combat', node.floor);
  run.combat = newCombat(run, foes, run.rng.fork(`combat-${nodeId}`));
  run.screen = 'combat';
  const events = startPlayerTurn(run, run.combat);
  // Dress the scene: some burn, block and plating already on the table for the cover shot.
  if (run.combat.foes[0]) run.combat.foes[0].burn = 3;
  if (run.combat.foes[1]) run.combat.foes[1].vuln = 2;
  run.player.block += 6;
  run.player.plated = 3;
  return { run, events };
}

export { RELIC_BY_ID };
