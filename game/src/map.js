// The 10-floor branching spire. Each floor holds 3–4 nodes laid out on columns;
// edges connect a node to the nearest one or two nodes on the next floor, so every
// route is a real choice and the whole map is reachable from the entrance row.

export const NODE_TYPES = {
  combat: { label: 'Combat', icon: '⚔', color: '#ff7a3c' },
  elite: { label: 'Elite', icon: '☠', color: '#ff4d6d' },
  forge: { label: 'Clockwork Forge', icon: '⚒', color: '#f6c453' },
  merchant: { label: 'Brasswright Merchant', icon: '⚖', color: '#ffe45e' },
  shrine: { label: 'Relic Shrine', icon: '✦', color: '#c792ff' },
  boss: { label: 'The Automaton Archon', icon: '♛', color: '#ffd76a' },
};

const FLOORS = 10;

function rollType(rng, floor) {
  if (floor === 1) return 'combat';
  const roll = rng.float();
  // The floor below the Archon leans toward forges so a battered run can recover.
  if (floor === 9 && roll < 0.38) return 'forge';
  if (floor >= 3 && roll < 0.16) return 'elite';
  if (roll < 0.30) return 'forge';
  if (roll < 0.42) return 'merchant';
  if (roll < 0.52) return 'shrine';
  return 'combat';
}

export function generateMap(rng) {
  const floors = [];
  for (let f = 1; f <= FLOORS; f++) {
    if (f === FLOORS) {
      floors.push([{ id: `f${f}n0`, floor: f, col: 1.5, type: 'boss', next: [] }]);
      continue;
    }
    const count = rng.int(3, 4);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      nodes.push({
        id: `f${f}n${i}`,
        floor: f,
        col: count === 1 ? 1.5 : (i * 3) / (count - 1),
        type: rollType(rng, f),
        next: [],
      });
    }
    floors.push(nodes);
  }

  // Guarantee one merchant and one forge in the middle floors so every run can shop/temper.
  const mid = floors.slice(3, 7).flat();
  if (!mid.some((n) => n.type === 'merchant')) rng.pick(mid).type = 'merchant';
  if (!mid.some((n) => n.type === 'forge')) rng.pick(mid.filter((n) => n.type === 'combat')).type = 'forge';

  // Wire edges: each node links to the nearest next-floor node, plus a second when close.
  for (let f = 0; f < FLOORS - 1; f++) {
    const here = floors[f];
    const above = floors[f + 1];
    for (const node of here) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(sorted[0].id);
      if (sorted[1] && Math.abs(sorted[1].col - node.col) <= 1.6 && rng.chance(0.6)) {
        node.next.push(sorted[1].id);
      }
    }
    // Any orphan above gets adopted by its nearest node below.
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.id))) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        nearest.next.push(up.id);
      }
    }
  }

  const byId = {};
  for (const floor of floors) for (const node of floor) byId[node.id] = node;
  return { floors, byId, totalFloors: FLOORS };
}

// Nodes the player may travel to: floor 1 at the start, then the current node's edges.
export function reachableNodes(map, currentId) {
  if (!currentId) return map.floors[0].map((n) => n.id);
  return map.byId[currentId].next.slice();
}
