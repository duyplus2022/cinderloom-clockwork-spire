// The 8 passive relics. Combat and run code ask hasRelic(run, id) at the moment a
// hook fires; each relic lists its hook in `hook` so the wiring stays auditable.

export const RELICS = [
  { id: 'kindled_heart', name: 'Kindled Heart', price: 140, hook: 'afterCombat',
    text: 'Heal 3 HP after each combat.', glyph: 'heart' },
  { id: 'brass_escapement', name: 'Brass Escapement', price: 160, hook: 'combatStart',
    text: 'Gain 1 extra Energy on the first turn of each combat.', glyph: 'gear' },
  { id: 'cinder_crucible', name: 'Cinder Crucible', price: 150, hook: 'burnTick',
    text: 'Burn deals 1 extra damage each tick.', glyph: 'flame' },
  { id: 'gilded_pauldron', name: 'Gilded Pauldron', price: 130, hook: 'combatStart',
    text: 'Start each combat with 7 Block.', glyph: 'shield' },
  { id: 'chronometer_lens', name: 'Chronometer Lens', price: 150, hook: 'combatStart',
    text: 'Draw 2 extra cards on the first turn of each combat.', glyph: 'lens' },
  { id: 'vial_quicksilver', name: 'Vial of Quicksilver', price: 120, hook: 'onPickup',
    text: 'On pickup: +8 Max HP and heal 12 HP.', glyph: 'vial' },
  { id: 'runed_anvil', name: 'Runed Anvil', price: 140, hook: 'forge',
    text: 'The Clockwork Forge heals 12 extra HP; tempering also heals 6 HP.', glyph: 'anvil' },
  { id: 'aether_dynamo', name: 'Aether Dynamo', price: 170, hook: 'turnStart',
    text: 'Gain 1 extra Energy every 3rd turn.', glyph: 'bolt' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function missingRelics(run) {
  return RELICS.filter((r) => !run.relics.includes(r.id));
}

// Relics the run does not own yet, shuffled for shrine / elite / merchant offers.
export function relicOffers(rng, run, n = 1) {
  const pool = RELICS.filter((r) => !run.relics.includes(r.id));
  return rng.shuffle(pool).slice(0, n);
}

const GLYPHS = {
  heart: '<path d="M24 40 C8 28 6 14 16 10 C21 8 24 12 24 15 C24 12 27 8 32 10 C42 14 40 28 24 40 Z" fill="#ff6b81"/>',
  gear: '<circle cx="24" cy="24" r="9" fill="none" stroke="#f6c453" stroke-width="5"/><path d="M24 4v8M24 36v8M4 24h8M36 24h8M10 10l6 6M32 32l6 6M38 10l-6 6M16 32l-6 6" stroke="#f6c453" stroke-width="5"/>',
  flame: '<path d="M24 4 C30 14 38 18 38 28 A14 14 0 1 1 10 28 C10 20 16 16 18 10 C20 16 22 18 24 4 Z" fill="#ffb03a"/>',
  shield: '<path d="M24 4 L40 10 V24 C40 34 33 40 24 44 C15 40 8 34 8 24 V10 Z" fill="#f6c453"/>',
  lens: '<circle cx="24" cy="24" r="14" fill="none" stroke="#38d9e8" stroke-width="5"/><path d="M24 14v10l7 5" stroke="#38d9e8" stroke-width="4" fill="none"/>',
  vial: '<path d="M19 6h10M21 6v10l-6 18a5 5 0 0 0 5 7h8a5 5 0 0 0 5-7l-6-18V6" fill="none" stroke="#9be7ff" stroke-width="4"/><path d="M16 30h16l2 5a4 4 0 0 1-4 6h-12a4 4 0 0 1-4-6Z" fill="#9be7ff"/>',
  anvil: '<path d="M6 16h30l6 4H28v6h4v6H16v-6h4v-6H8Z" fill="#c9b8ff"/><rect x="12" y="34" width="24" height="5" fill="#c9b8ff"/>',
  bolt: '<path d="M27 3 L12 27h9L17 45 L36 19h-10Z" fill="#ffe45e"/>',
};

export function relicArt(relic) {
  return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${relic.name}">${GLYPHS[relic.glyph] ?? GLYPHS.gear}</svg>`;
}
