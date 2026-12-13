// Bootstrap: builds the run from the URL seed, wires input (mouse + keyboard),
// runs the canvas animation loop, and routes combat events to scene popups + SFX.
// Screenshot hooks: ?shot=combat|map|draft|boss&seed=N loads a deterministic showcase.

import { seedFromString } from './rng.js';
import {
  newRun, startRun, reachable, travelTo, combatVictory, combatDefeat,
  takeDraftCard, finishDraft, forgeHeal, forgeTemper, buyCard, buyRelic,
  buyHeal, buyPurge, shrineTakeRelic, shrineHeal, leaveNode, showcase, log,
} from './state.js';
import { playCard, endPlayerTurn, cycleTarget } from './combat.js';
import { Scene } from './render-scene.js';
import { renderHUD, renderHand, renderOverlay, renderDeckView } from './render-ui.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = params.has('seed') ? seedFromString(params.get('seed')) : (Math.random() * 2 ** 31) >>> 0;
const shot = params.get('shot');

const scene = new Scene(document.querySelector('#stage'));
let run;
let deckOpen = false;

if (shot) {
  ({ run } = showcase(seed, shot));
} else {
  run = newRun(seed);
}

function refresh(events = []) {
  if (events.length) {
    scene.handleEvents(run, events);
    playSounds(events);
  }
  renderHUD(run, callbacks);
  renderHand(run, callbacks, scene);
  renderOverlay(run, callbacks);
  renderDeckView(run, deckOpen);
}

function playSounds(events) {
  for (const ev of events) {
    if (ev.kind === 'play') sfx.play();
    else if (ev.kind === 'foeHit') ev.source === 'burn' ? sfx.burn() : sfx.hit();
    else if (ev.kind === 'playerHit') sfx.hurt();
    else if (ev.kind === 'block') sfx.block();
    else if (ev.kind === 'turnStart') sfx.turn();
    else if (ev.kind === 'victory') sfx.victory();
    else if (ev.kind === 'defeat') sfx.defeat();
  }
}

function afterCombatCheck() {
  if (run.screen === 'combat' && run.combat?.over) {
    if (run.combat.won) {
      combatVictory(run);
      if (run.screen === 'draft') sfx.coin();
    } else {
      combatDefeat(run);
    }
  }
}

const callbacks = {
  get muted() { return isMuted(); },
  reachable: () => reachable(run),
  onStart() { sfx.click(); startRun(run); refresh(); },
  onNewRun() {
    const next = (Math.random() * 2 ** 31) >>> 0;
    location.search = `?seed=${next}`;
  },
  onTravel(nodeId) {
    sfx.click();
    const events = travelTo(run, nodeId);
    refresh(events);
  },
  onPlay(i) {
    if (run.screen !== 'combat') return;
    const events = playCard(run, run.combat, i);
    if (events.length === 0) return;
    scene.hoverCard = null;
    afterCombatCheck();
    refresh(events);
  },
  onEndTurn() {
    if (run.screen !== 'combat' || run.combat.over) return;
    const events = endPlayerTurn(run, run.combat);
    scene.hoverCard = null;
    afterCombatCheck();
    refresh(events);
  },
  onDraft(i) { takeDraftCard(run, i); sfx.coin(); finishDraft(run); refresh(); },
  onFinishDraft() { finishDraft(run); refresh(); },
  onForgeHeal() { forgeHeal(run); sfx.relic(); refresh(); },
  onTemper(i) { if (forgeTemper(run, i)) sfx.relic(); refresh(); },
  onBuyCard(i) { if (buyCard(run, i)) sfx.coin(); refresh(); },
  onBuyRelic() { if (buyRelic(run)) sfx.relic(); refresh(); },
  onBuyHeal() { if (buyHeal(run)) sfx.relic(); refresh(); },
  onPurge(i) { if (buyPurge(run, i)) sfx.coin(); refresh(); },
  onShrineRelic() { shrineTakeRelic(run); sfx.relic(); refresh(); },
  onShrineHeal() { shrineHeal(run); refresh(); },
  onLeave() { leaveNode(run); refresh(); },
  onToggleDeck() { deckOpen = !deckOpen; renderDeckView(run, deckOpen); },
  onToggleMute() { setMuted(!isMuted()); renderHUD(run, callbacks); },
};

document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    if (run.screen === 'combat') { cycleTarget(run.combat, e.shiftKey ? -1 : 1); sfx.click(); }
    return;
  }
  if (e.key >= '1' && e.key <= '9') { callbacks.onPlay(Number(e.key) - 1); return; }
  switch (e.key.toLowerCase()) {
    case 'e': case ' ': e.preventDefault(); callbacks.onEndTurn(); break;
    case 'd': callbacks.onToggleDeck(); break;
    case 'm': callbacks.onToggleMute(); break;
    case 'enter': if (run.screen === 'title') callbacks.onStart(); break;
    case 'r': if (run.screen === 'summary') callbacks.onNewRun(); break;
  }
});

// Clicking a foe on the canvas selects it as the target.
document.querySelector('#stage').addEventListener('click', (e) => {
  if (run.screen !== 'combat' || !run.combat) return;
  const r = e.currentTarget.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 1280;
  const y = ((e.clientY - r.top) / r.height) * 720;
  run.combat.foes.forEach((foe, i) => {
    const pos = scene.foePos(i, run.combat.foes.length);
    if (foe.alive && Math.abs(x - pos.x) < 80 && Math.abs(y - pos.y) < 110) {
      run.combat.target = i;
      sfx.click();
    }
  });
});

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  scene.draw(run, dt);
  requestAnimationFrame(loop);
}

refresh();
requestAnimationFrame(loop);
