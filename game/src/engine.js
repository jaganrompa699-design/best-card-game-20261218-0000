// Duel engine: decks, hands, boards, energy, suit chains, combat, spells.
// Pure state transitions — rendering and input live elsewhere, so the whole
// game can be play-tested headlessly by driving these functions.
import { CARD_BY_ID, DECK_RECIPE } from './cards.js';

export const HERO_LIFE = 24;
export const BOARD_LIMIT = 4;
export const HAND_LIMIT = 7;

let nextUid = 1;
export function makeCard(id) {
  const def = CARD_BY_ID[id];
  return {
    uid: nextUid++, id, def, suit: def.suit, cost: def.cost, kind: def.kind,
    atk: def.atk ?? 0, hp: def.hp ?? 0, maxHp: def.hp ?? 0,
    kw: [...(def.kw ?? [])], ready: false, exhausted: false, bornTurn: 0,
  };
}

export function newDuel(rng, difficulty = 'duelist') {
  const mkSide = (name, title, life) => ({
    name, title, life, maxLife: life, energy: 0, maxEnergy: 0,
    deck: rng.shuffle(DECK_RECIPE).map(makeCard), hand: [], board: [],
    discard: [], fatigue: 0, lastSuit: null, chain: 0,
  });
  const keeperLife = difficulty === 'archkeeper' ? 28 : HERO_LIFE;
  const state = {
    screen: 'title', difficulty, rng, turn: 0, active: 'you', phase: 'title',
    you: mkSide('You', 'Challenger of Four Suits', HERO_LIFE),
    foe: mkSide('The Keeper', 'Warden of the Drowned Table', keeperLife),
    log: [], selectedHand: -1, selectedCreature: null, pendingSpell: null,
    hover: null, winner: null, showHelp: false, message: '',
    stats: { played: 0, damage: 0, bestChain: 0, turns: 0 },
    fx: [], shake: 0, banner: null, aiQueue: [], aiTimer: 0,
  };
  return state;
}

export function logEvent(state, text) {
  state.log.push(text);
  if (state.log.length > 5) state.log.shift();
}

export function drawCards(state, side, n) {
  const p = state[side];
  for (let i = 0; i < n; i += 1) {
    if (p.deck.length === 0) {
      p.fatigue += 1;
      damageHero(state, side, p.fatigue, 'fatigue');
      logEvent(state, `${p.name} draws from an empty deck: ${p.fatigue} fatigue.`);
      continue;
    }
    const card = p.deck.pop();
    if (p.hand.length >= HAND_LIMIT) {
      p.discard.push(card);
      logEvent(state, `${card.def.name} burns — hand is full.`);
    } else p.hand.push(card);
  }
}

export function startDuel(state) {
  state.screen = 'table';
  state.turn = 1;
  drawCards(state, 'you', 4);
  drawCards(state, 'foe', 4);
  beginTurn(state, 'you', true);
  state.banner = { text: 'YOUR TURN', sub: 'Play cards, then attack. Chain one suit for bonuses.', t: 0 };
  logEvent(state, 'The Keeper shuffles. You draw 4. First to 0 life loses.');
}

export function beginTurn(state, side, first = false) {
  const p = state[side];
  state.active = side;
  state.phase = side === 'you' ? 'play' : 'ai';
  p.maxEnergy = Math.min(8, 2 + Math.ceil(state.turn / 1));
  if (side === 'you' && state.turn === 1) p.maxEnergy = 3;
  if (side === 'foe' && state.turn === 1) p.maxEnergy = 3;
  p.energy = p.maxEnergy;
  p.lastSuit = null;
  p.chain = 0;
  for (const c of p.board) { c.ready = true; c.exhausted = false; }
  if (!first) drawCards(state, side, 1);
  checkWinner(state); // fatigue on the draw can end the duel
  state.selectedHand = -1;
  state.selectedCreature = null;
  state.pendingSpell = null;
}

export function chainBonus(state, side, card) {
  const p = state[side];
  return p.lastSuit === card.suit ? p.chain : 0;
}

export function canPlay(state, side, card) {
  const p = state[side];
  if (card.cost > p.energy) return 'Not enough energy.';
  if (card.kind === 'creature' && p.board.length >= BOARD_LIMIT) return 'Your board is full (4).';
  return null;
}

// Plays a card from hand. Targeted spells return 'needs-target' and wait in
// state.pendingSpell until resolveSpell is called with a target.
export function playCard(state, side, handIndex) {
  const p = state[side];
  const card = p.hand[handIndex];
  if (!card) return 'No such card.';
  const why = canPlay(state, side, card);
  if (why) return why;
  if (card.kind === 'spell' && card.def.target === 'ally' && p.board.length === 0) {
    return `${card.def.name} needs one of your creatures on the board.`;
  }
  if (card.kind === 'spell' && card.def.target !== 'none' && side === 'you' && !state.spellTarget) {
    state.pendingSpell = { handIndex, card };
    state.message = `Choose a target for ${card.def.name} (click a creature or a hero).`;
    return 'needs-target';
  }
  p.hand.splice(handIndex, 1);
  p.energy -= card.cost;
  const bonus = chainBonus(state, side, card);
  if (p.lastSuit === card.suit) p.chain += 1; else { p.lastSuit = card.suit; p.chain = 1; }
  if (side === 'you') {
    state.stats.played += 1;
    state.stats.bestChain = Math.max(state.stats.bestChain, p.chain);
  }
  if (card.kind === 'creature') {
    if (bonus > 0) { card.atk += bonus; card.hp += bonus; card.maxHp += bonus; }
    card.ready = card.kw.includes('swift');
    card.exhausted = !card.ready;
    card.bornTurn = state.turn;
    p.board.push(card);
    logEvent(state, `${p.name} plays ${card.def.name} (${card.atk}/${card.hp})${bonus ? ` — suit chain x${p.chain}!` : '.'}`);
    if (card.def.onPlay === 'draw') drawCards(state, side, 1);
    if (card.def.onPlay === 'spark') {
      const other = side === 'you' ? 'foe' : 'you';
      const targets = state[other].board;
      if (targets.length) {
        const t = targets[state.rng.int(targets.length)];
        hurtCreature(state, other, t, 2 + bonus);
        logEvent(state, `${card.def.name} scorches ${t.def.name} for ${2 + bonus}.`);
      } else damageHero(state, other, 2 + bonus, card.def.name);
    }
  } else {
    resolveSpell(state, side, card, bonus, state.spellTarget ?? null);
    state.spellTarget = null;
    p.discard.push(card);
  }
  sweepDead(state);
  checkWinner(state);
  return null;
}

export function resolveSpell(state, side, card, bonus, target) {
  const p = state[side];
  const other = side === 'you' ? 'foe' : 'you';
  const amount = (card.def.amount ?? 0) + bonus;
  const chainNote = bonus ? ` (chain x${p.chain})` : '';
  switch (card.def.effect) {
    case 'bolt':
      logEvent(state, `${p.name} casts ${card.def.name} for ${amount}${chainNote}.`);
      hitTarget(state, other, target, amount, side);
      break;
    case 'siphon':
      logEvent(state, `${p.name} casts ${card.def.name}: ${amount} damage, ${amount} life back${chainNote}.`);
      hitTarget(state, other, target, amount, side);
      healHero(state, side, amount);
      break;
    case 'wave': {
      logEvent(state, `${p.name} casts ${card.def.name} on every enemy creature for ${amount}${chainNote}.`);
      for (const c of [...state[other].board]) hurtCreature(state, other, c, amount);
      if (state[other].board.length === 0) damageHero(state, other, amount, card.def.name);
      break;
    }
    case 'mend':
      healHero(state, side, amount);
      drawCards(state, side, 1);
      logEvent(state, `${p.name} casts ${card.def.name}: +${amount} life, draw 1${chainNote}.`);
      break;
    case 'bark': {
      const t = target && target.creature ? target.creature : p.board[0];
      if (t) {
        t.hp += amount; t.maxHp += amount;
        if (!t.kw.includes('guard')) t.kw.push('guard');
        logEvent(state, `${t.def.name} gains +0/+${amount} and Guard${chainNote}.`);
      }
      break;
    }
    case 'omen':
      drawCards(state, side, 2 + (bonus > 0 ? 1 : 0));
      p.energy = Math.min(10, p.energy + 1);
      logEvent(state, `${p.name} reads the ${card.def.name}: draw ${2 + (bonus > 0 ? 1 : 0)}, +1 energy${chainNote}.`);
      break;
    default:
      logEvent(state, `${p.name} casts ${card.def.name}.`);
  }
}

function hitTarget(state, foeSide, target, amount, casterSide) {
  if (target && target.creature) hurtCreature(state, target.side, target.creature, amount);
  else damageHero(state, foeSide, amount, 'spell', casterSide);
}

export function hurtCreature(state, side, creature, amount) {
  creature.hp -= amount;
  state.fx.push({ kind: 'hit', side, uid: creature.uid, amount, t: 0 });
}

export function damageHero(state, side, amount, source = '', bySide = null) {
  const p = state[side];
  p.life -= amount;
  state.shake = Math.max(state.shake, side === 'you' ? 6 : 4);
  state.fx.push({ kind: 'heroHit', side, amount, t: 0 });
  if (bySide === 'you' || (side === 'foe' && source !== 'fatigue')) state.stats.damage += amount;
}

export function healHero(state, side, amount) {
  const p = state[side];
  p.life = Math.min(p.maxLife, p.life + amount);
  state.fx.push({ kind: 'heal', side, amount, t: 0 });
}

export function sweepDead(state) {
  if (state.selectedCreature && state.selectedCreature.hp <= 0) state.selectedCreature = null;
  for (const side of ['you', 'foe']) {
    const p = state[side];
    const dead = p.board.filter((c) => c.hp <= 0);
    for (const c of dead) logEvent(state, `${c.def.name} falls.`);
    p.board = p.board.filter((c) => c.hp > 0);
    p.discard.push(...dead);
  }
}

export function guardsOf(state, side) {
  return state[side].board.filter((c) => c.kw.includes('guard'));
}

// Attack with a ready creature. target: {creature} or {hero:true}.
export function attack(state, side, attacker, target) {
  const other = side === 'you' ? 'foe' : 'you';
  if (!state[side].board.includes(attacker)) return 'That creature is no longer on the board.';
  if (!attacker.ready || attacker.exhausted) return 'That creature cannot attack yet.';
  const guards = guardsOf(state, other);
  if (guards.length && !(target.creature && guards.includes(target.creature))) {
    return 'A Guard creature must be attacked first.';
  }
  attacker.exhausted = true;
  attacker.ready = false;
  state.fx.push({ kind: 'lunge', side, uid: attacker.uid, t: 0 });
  if (target.hero) {
    damageHero(state, other, attacker.atk, attacker.def.name, side);
    logEvent(state, `${attacker.def.name} strikes ${state[other].name} for ${attacker.atk}.`);
    if (attacker.kw.includes('drain')) healHero(state, side, attacker.atk);
  } else {
    const defender = target.creature;
    hurtCreature(state, other, defender, attacker.atk);
    hurtCreature(state, side, attacker, defender.atk);
    if (attacker.kw.includes('venom') && attacker.atk > 0) defender.hp = Math.min(defender.hp, 0);
    if (defender.kw.includes('venom') && defender.atk > 0) attacker.hp = Math.min(attacker.hp, 0);
    if (attacker.kw.includes('drain')) healHero(state, side, attacker.atk);
    logEvent(state, `${attacker.def.name} (${attacker.atk}) trades with ${defender.def.name} (${defender.atk}).`);
  }
  sweepDead(state);
  checkWinner(state);
  return null;
}

export function endTurn(state) {
  if (state.winner) return;
  if (state.active === 'you') {
    state.stats.turns = state.turn;
    beginTurn(state, 'foe');
    state.banner = { text: "KEEPER'S TURN", sub: 'Watch the chain: same suit twice means a bonus.', t: 0 };
  } else {
    state.turn += 1;
    beginTurn(state, 'you');
    state.banner = { text: 'YOUR TURN', sub: `Turn ${state.turn} — ${state.you.energy} energy.`, t: 0 };
  }
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.foe.life <= 0 && state.you.life > 0) state.winner = 'you';
  else if (state.you.life <= 0) state.winner = 'foe';
  if (state.winner) {
    state.screen = 'end';
    state.phase = 'end';
    logEvent(state, state.winner === 'you' ? 'The Keeper kneels. The table is yours.' : 'The Keeper keeps the table.');
  }
  return state.winner;
}
