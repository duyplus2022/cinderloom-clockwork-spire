// The 25-card pool. Every card is upgradeable at the Clockwork Forge: the `up` block
// overrides cost and/or effect numbers, and the upgraded copy is marked with a "+".
// Effects are plain data interpreted by combat.js:
//   dmg/hits  attack damage (per hit), burn/vuln/weak applied to the target(s)
//   block/plated/str/energy/draw  granted to the player, power installs a persistent power
//   target    'enemy' (chosen), 'all' (every living enemy) or 'self'

export const CARDS = [
  // ---- Attacks ----
  { id: 'ember_strike', name: 'Ember Strike', type: 'Attack', rarity: 'common', cost: 1, target: 'enemy',
    fx: { dmg: 6 }, up: { fx: { dmg: 9 } }, text: 'Deal 6 damage.', upText: 'Deal 9 damage.' },
  { id: 'cinder_jab', name: 'Cinder Jab', type: 'Attack', rarity: 'common', cost: 0, target: 'enemy',
    fx: { dmg: 3 }, up: { fx: { dmg: 5 } }, text: 'Deal 3 damage.', upText: 'Deal 5 damage.' },
  { id: 'furnace_arc', name: 'Furnace Arc', type: 'Attack', rarity: 'common', cost: 1, target: 'enemy',
    fx: { dmg: 4, burn: 2 }, up: { fx: { dmg: 6, burn: 3 } },
    text: 'Deal 4 damage. Apply 2 Burn.', upText: 'Deal 6 damage. Apply 3 Burn.' },
  { id: 'cog_slam', name: 'Cog Slam', type: 'Attack', rarity: 'common', cost: 2, target: 'enemy',
    fx: { dmg: 12 }, up: { fx: { dmg: 16 } }, text: 'Deal 12 damage.', upText: 'Deal 16 damage.' },
  { id: 'spark_volley', name: 'Spark Volley', type: 'Attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    fx: { dmg: 3, hits: 2 }, up: { fx: { dmg: 3, hits: 3 } },
    text: 'Deal 3 damage twice.', upText: 'Deal 3 damage 3 times.' },
  { id: 'molten_lance', name: 'Molten Lance', type: 'Attack', rarity: 'uncommon', cost: 2, target: 'enemy',
    fx: { dmg: 9, vuln: 2 }, up: { fx: { dmg: 12, vuln: 3 } },
    text: 'Deal 9 damage. Apply 2 Vulnerable.', upText: 'Deal 12 damage. Apply 3 Vulnerable.' },
  { id: 'gear_rend', name: 'Gear Rend', type: 'Attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    fx: { dmg: 5, draw: 1 }, up: { fx: { dmg: 7, draw: 1 } },
    text: 'Deal 5 damage. Draw 1 card.', upText: 'Deal 7 damage. Draw 1 card.' },
  { id: 'overheat', name: 'Overheat', type: 'Attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    fx: { dmg: 8, burn: 3 }, exhaust: true, up: { fx: { dmg: 11, burn: 4 } },
    text: 'Deal 8 damage. Apply 3 Burn. Exhaust.', upText: 'Deal 11 damage. Apply 4 Burn. Exhaust.' },
  { id: 'twin_pistons', name: 'Twin Pistons', type: 'Attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    fx: { dmg: 4, hits: 2 }, up: { fx: { dmg: 5, hits: 2 } },
    text: 'Deal 4 damage twice.', upText: 'Deal 5 damage twice.' },
  { id: 'archon_breaker', name: 'Archon Breaker', type: 'Attack', rarity: 'rare', cost: 3, target: 'enemy',
    fx: { dmg: 18, vuln: 1 }, up: { fx: { dmg: 24, vuln: 2 } },
    text: 'Deal 18 damage. Apply 1 Vulnerable.', upText: 'Deal 24 damage. Apply 2 Vulnerable.' },
  // ---- Skills ----
  { id: 'brass_guard', name: 'Brass Guard', type: 'Skill', rarity: 'common', cost: 1, target: 'self',
    fx: { block: 7 }, up: { fx: { block: 10 } }, text: 'Gain 7 Block.', upText: 'Gain 10 Block.' },
  { id: 'plated_vest', name: 'Plated Vest', type: 'Skill', rarity: 'common', cost: 1, target: 'self',
    fx: { plated: 3 }, up: { fx: { plated: 4 } },
    text: 'Gain 3 Plated Armor.', upText: 'Gain 4 Plated Armor.' },
  { id: 'stoke', name: 'Stoke the Boiler', type: 'Skill', rarity: 'common', cost: 0, target: 'self',
    fx: { energy: 1 }, exhaust: true, up: { fx: { energy: 2 } },
    text: 'Gain 1 Energy. Exhaust.', upText: 'Gain 2 Energy. Exhaust.' },
  { id: 'quickdraw', name: 'Quickdraw', type: 'Skill', rarity: 'common', cost: 1, target: 'self',
    fx: { draw: 2 }, up: { fx: { draw: 3 } }, text: 'Draw 2 cards.', upText: 'Draw 3 cards.' },
  { id: 'tempered_stance', name: 'Tempered Stance', type: 'Skill', rarity: 'uncommon', cost: 1, target: 'self',
    fx: { block: 5, str: 1 }, up: { fx: { block: 7, str: 1 } },
    text: 'Gain 5 Block and 1 Strength.', upText: 'Gain 7 Block and 1 Strength.' },
  { id: 'weakening_mist', name: 'Weakening Mist', type: 'Skill', rarity: 'uncommon', cost: 1, target: 'all',
    fx: { weak: 2 }, up: { fx: { weak: 3 } },
    text: 'Apply 2 Weak to ALL enemies.', upText: 'Apply 3 Weak to ALL enemies.' },
  { id: 'cinder_screen', name: 'Cinder Screen', type: 'Skill', rarity: 'common', cost: 1, target: 'self',
    fx: { block: 4, draw: 1 }, up: { fx: { block: 6, draw: 1 } },
    text: 'Gain 4 Block. Draw 1 card.', upText: 'Gain 6 Block. Draw 1 card.' },
  { id: 'recycle', name: 'Recycle Scrap', type: 'Skill', rarity: 'uncommon', cost: 0, target: 'self',
    fx: { draw: 2 }, exhaust: true, up: { fx: { draw: 3 } },
    text: 'Draw 2 cards. Exhaust.', upText: 'Draw 3 cards. Exhaust.' },
  { id: 'fortify', name: 'Fortify', type: 'Skill', rarity: 'uncommon', cost: 2, target: 'self',
    fx: { block: 12 }, up: { fx: { block: 16 } }, text: 'Gain 12 Block.', upText: 'Gain 16 Block.' },
  { id: 'kindle', name: 'Kindle', type: 'Skill', rarity: 'common', cost: 1, target: 'enemy',
    fx: { burn: 4 }, up: { fx: { burn: 6 } }, text: 'Apply 4 Burn.', upText: 'Apply 6 Burn.' },
  // ---- Powers ----
  { id: 'furnace_heart', name: 'Furnace Heart', type: 'Power', rarity: 'rare', cost: 2, target: 'self',
    fx: { power: 'furnace', powerAmt: 1 }, up: { fx: { power: 'furnace', powerAmt: 2 } },
    text: 'At the start of your turn, apply 1 Burn to ALL enemies.',
    upText: 'At the start of your turn, apply 2 Burn to ALL enemies.' },
  { id: 'brass_exoskeleton', name: 'Brass Exoskeleton', type: 'Power', rarity: 'rare', cost: 2, target: 'self',
    fx: { power: 'exo', powerAmt: 4 }, up: { fx: { power: 'exo', powerAmt: 6 } },
    text: 'Gain 4 Plated Armor.', upText: 'Gain 6 Plated Armor.' },
  { id: 'overclock', name: 'Overclock', type: 'Power', rarity: 'rare', cost: 1, target: 'self',
    fx: { power: 'overclock', powerAmt: 1 }, up: { cost: 0 },
    text: 'Gain 1 extra Energy each turn.', upText: 'Gain 1 extra Energy each turn.' },
  { id: 'ember_aura', name: 'Ember Aura', type: 'Power', rarity: 'uncommon', cost: 2, target: 'self',
    fx: { power: 'aura', powerAmt: 2 }, up: { fx: { power: 'aura', powerAmt: 3 } },
    text: 'Gain 2 Strength.', upText: 'Gain 3 Strength.' },
  { id: 'chrono_loop', name: 'Chrono Loop', type: 'Power', rarity: 'rare', cost: 2, target: 'self',
    fx: { power: 'loop', powerAmt: 1 }, up: { cost: 1 },
    text: 'Draw 1 extra card each turn.', upText: 'Draw 1 extra card each turn.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike',
  'brass_guard', 'brass_guard', 'brass_guard', 'brass_guard',
  'furnace_arc', 'kindle',
];

// A deck entry is {id, up}. resolve() merges the upgrade into a playable card view.
export function resolveCard(entry) {
  const base = CARD_BY_ID[entry.id];
  if (!entry.up) return { ...base, fx: { ...base.fx }, up: false };
  const up = base.up ?? {};
  return {
    ...base,
    cost: up.cost ?? base.cost,
    fx: { ...base.fx, ...(up.fx ?? {}) },
    text: base.upText ?? base.text,
    up: true,
  };
}

// Short keyword chips shown under the type line (Exhaust, Burn, multi-hit, ...).
export function cardKeywords(card) {
  const words = [];
  if (card.exhaust) words.push('Exhaust');
  if (card.fx.burn) words.push('Burn');
  if (card.fx.hits > 1) words.push('Multi-hit');
  if (card.fx.plated) words.push('Plated');
  if (card.fx.power) words.push('Power');
  if (card.target === 'all') words.push('All foes');
  return words;
}

export function cardTitle(entry) {
  const c = CARD_BY_ID[entry.id];
  return entry.up ? `${c.name}+` : c.name;
}

const RARITY_WEIGHT = { common: 10, uncommon: 5, rare: 2 };

// Draw `n` distinct draft choices from the pool.
export function draftChoices(rng, n = 3) {
  const pool = [];
  for (const c of CARDS) {
    for (let i = 0; i < RARITY_WEIGHT[c.rarity]; i++) pool.push(c.id);
  }
  const picked = new Set();
  let guard = 0;
  while (picked.size < n && guard++ < 200) picked.add(rng.pick(pool));
  return [...picked].map((id) => ({ id, up: false }));
}

export function shopCardPrice(card) {
  return card.rarity === 'rare' ? 150 : card.rarity === 'uncommon' ? 95 : 55;
}

// ---- Procedural SVG art: a small clockwork emblem per card, seeded by the card id. ----
const TYPE_HUE = { Attack: '#ff7a3c', Skill: '#38d9e8', Power: '#c792ff' };

function hashId(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (Math.imul(h, 31) + id.charCodeAt(i)) >>> 0;
  return h;
}

function gear(cx, cy, r, teeth, color, opacity) {
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const a2 = a + Math.PI / teeth;
    const x1 = cx + Math.cos(a) * r, y1 = cy + Math.sin(a) * r;
    const x2 = cx + Math.cos(a2) * r, y2 = cy + Math.sin(a2) * r;
    d += `M${cx} ${cy} L${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} Z `;
  }
  return `<path d="${d}" fill="${color}" opacity="${opacity}"/><circle cx="${cx}" cy="${cy}" r="${(r * 0.62).toFixed(1)}" fill="none" stroke="${color}" stroke-width="3" opacity="${opacity}"/><circle cx="${cx}" cy="${cy}" r="${(r * 0.22).toFixed(1)}" fill="${color}" opacity="${opacity}"/>`;
}

export function cardArt(card) {
  const h = hashId(card.id);
  const color = TYPE_HUE[card.type];
  const teeth = 6 + (h % 5);
  const r = 26 + (h % 9);
  const flame = card.fx.burn || card.id.includes('ember') || card.id.includes('cinder') || card.id.includes('furnace');
  const flamePath = flame
    ? `<path d="M60 18 C70 34 82 40 82 56 A22 22 0 1 1 38 56 C38 44 46 38 50 28 C54 38 58 40 60 18 Z" fill="#ffb03a" opacity="0.9"/><path d="M60 44 C66 52 70 56 70 63 A10 10 0 1 1 50 63 C50 55 56 52 60 44 Z" fill="#ffe9a8"/>`
    : '';
  const bolt = card.fx.energy || card.fx.power === 'overclock'
    ? `<path d="M66 14 L44 52 L58 52 L50 78 L78 38 L63 38 Z" fill="#ffe45e" opacity="0.95"/>`
    : '';
  const shield = card.fx.block || card.fx.plated
    ? `<path d="M60 16 L84 26 V50 C84 66 74 76 60 84 C46 76 36 66 36 50 V26 Z" fill="none" stroke="${color}" stroke-width="5" opacity="0.9"/>`
    : '';
  return `<svg viewBox="0 0 120 96" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${card.name} art">
    <rect width="120" height="96" fill="#14101f"/>
    ${gear(30, 70, 20, 8, '#5a4a2f', 0.55)}
    ${gear(94, 24, 15, 7, '#5a4a2f', 0.45)}
    ${gear(60, 48, r, teeth, color, 0.85)}
    ${shield}${flamePath}${bolt}
  </svg>`;
}
