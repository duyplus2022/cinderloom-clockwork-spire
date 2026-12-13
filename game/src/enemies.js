// The 8 enemy archetypes: 4 normal, 3 elite, 1 boss. Each carries a move pattern;
// combat.js asks for the next intent (telegraphed to the player) and then executes it.
// Move kinds: attack {dmg, hits}, defend {block}, buff {str}, debuff {weak|vuln on player}.

export const ENEMIES = [
  { id: 'rust_sprite', name: 'Rust Sprite', tier: 'normal', hp: [24, 30], hue: '#e07a4a', shape: 'sprite',
    moves: [{ kind: 'attack', dmg: 5 }, { kind: 'attack', dmg: 5 }, { kind: 'buff', str: 1 }] },
  { id: 'cog_rat', name: 'Cog Rat', tier: 'normal', hp: [20, 26], hue: '#b8a06a', shape: 'rat',
    moves: [{ kind: 'attack', dmg: 4, hits: 2 }, { kind: 'attack', dmg: 7 }, { kind: 'attack', dmg: 4, hits: 2 }] },
  { id: 'boiler_imp', name: 'Boiler Imp', tier: 'normal', hp: [28, 34], hue: '#ff9a3c', shape: 'imp',
    moves: [{ kind: 'attack', dmg: 6 }, { kind: 'debuff', weak: 1 }, { kind: 'attack', dmg: 8 }] },
  { id: 'steam_warden', name: 'Steam Warden', tier: 'normal', hp: [38, 46], hue: '#7fd4e8', shape: 'warden',
    moves: [{ kind: 'defend', block: 8 }, { kind: 'attack', dmg: 7 }, { kind: 'attack', dmg: 5, hits: 2 }] },
  { id: 'brass_revenant', name: 'Brass Revenant', tier: 'elite', hp: [62, 72], hue: '#f6c453', shape: 'revenant',
    moves: [{ kind: 'attack', dmg: 10 }, { kind: 'buff', str: 2 }, { kind: 'attack', dmg: 7, hits: 2 }, { kind: 'defend', block: 12 }] },
  { id: 'furnace_golem', name: 'Furnace Golem', tier: 'elite', hp: [78, 88], hue: '#ff6b4a', shape: 'golem',
    moves: [{ kind: 'attack', dmg: 12 }, { kind: 'debuff', vuln: 1 }, { kind: 'attack', dmg: 15 }, { kind: 'defend', block: 10 }] },
  { id: 'chrono_wraith', name: 'Chrono Wraith', tier: 'elite', hp: [56, 64], hue: '#c792ff', shape: 'wraith',
    moves: [{ kind: 'debuff', weak: 2 }, { kind: 'attack', dmg: 9 }, { kind: 'attack', dmg: 5, hits: 3 }, { kind: 'buff', str: 1 }] },
  { id: 'automaton_archon', name: 'The Automaton Archon', tier: 'boss', hp: [150, 150], hue: '#ffd76a', shape: 'archon',
    moves: [
      { kind: 'attack', dmg: 12 }, { kind: 'defend', block: 14 }, { kind: 'attack', dmg: 8, hits: 2 },
      { kind: 'buff', str: 2 }, { kind: 'debuff', vuln: 2 }, { kind: 'attack', dmg: 18 },
    ] },
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

const NORMALS = ENEMIES.filter((e) => e.tier === 'normal');
const ELITES = ENEMIES.filter((e) => e.tier === 'elite');

// Build the encounter for a map node. Floors scale HP slightly so late fights bite.
export function makeEncounter(rng, nodeType, floor) {
  if (nodeType === 'boss') return [spawn(rng, ENEMY_BY_ID.automaton_archon, floor)];
  if (nodeType === 'elite') {
    const elite = spawn(rng, rng.pick(ELITES), floor);
    return rng.chance(0.45) ? [elite, spawn(rng, rng.pick(NORMALS), floor)] : [elite];
  }
  const count = floor <= 2 ? rng.int(1, 2) : rng.int(2, 3);
  const foes = [];
  for (let i = 0; i < count; i++) foes.push(spawn(rng, rng.pick(NORMALS), floor));
  return foes;
}

function spawn(rng, def, floor) {
  // The Archon keeps its printed 150 HP; only regular foes scale with the climb.
  const scale = def.tier === 'boss' ? 1 : 1 + Math.max(0, floor - 1) * 0.06;
  const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * scale);
  return {
    defId: def.id, name: def.name, tier: def.tier, hue: def.hue, shape: def.shape,
    hp, maxHp: hp, block: 0, burn: 0, vuln: 0, weak: 0, str: 0,
    moveIndex: rng.int(0, def.moves.length - 1), alive: true,
  };
}

export function nextMove(enemy) {
  return ENEMY_BY_ID[enemy.defId].moves[enemy.moveIndex % ENEMY_BY_ID[enemy.defId].moves.length];
}

export function intentLabel(move) {
  switch (move.kind) {
    case 'attack': return move.hits > 1 ? `${move.dmg}×${move.hits}` : `${move.dmg}`;
    case 'defend': return `Block ${move.block}`;
    case 'buff': return `+${move.str} Str`;
    case 'debuff': return move.weak ? `Weak ${move.weak}` : `Vuln ${move.vuln}`;
    default: return '?';
  }
}

export function intentKind(move) {
  return move.kind;
}
