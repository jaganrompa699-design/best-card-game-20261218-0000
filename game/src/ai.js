// The Keeper's brain: readable, counterable choices. It chains suits when it
// can, removes your biggest threat with spells, respects Guard, takes lethal,
// and trades only when the trade favours it — so you can plan around it.
import { attack, canPlay, endTurn, guardsOf, playCard } from './engine.js';

function cardValue(card) {
  if (card.kind === 'creature') return card.atk * 1.4 + card.hp + (card.kw.includes('guard') ? 1.5 : 0) + (card.kw.includes('swift') ? 1 : 0);
  return card.cost * 1.6;
}

// One AI action per call; main.js paces them so the player can follow.
export function aiStep(state) {
  if (state.winner || state.active !== 'foe') return 'done';
  const foe = state.foe;
  const you = state.you;
  const sloppy = state.difficulty === 'keeper' && state.rng.next() < 0.3;

  // 1. Lethal: send everything at your face.
  const ready = foe.board.filter((c) => c.ready && !c.exhausted);
  const faceDamage = ready.reduce((s, c) => s + c.atk, 0);
  if (!sloppy && guardsOf(state, 'you').length === 0 && faceDamage >= you.life && ready.length) {
    attack(state, 'foe', ready[0], { hero: true });
    return 'attack';
  }

  // 2. Play the best affordable card, preferring a suit chain.
  const playable = foe.hand
    .map((card, i) => ({ card, i }))
    .filter(({ card }) => !canPlay(state, 'foe', card));
  if (playable.length) {
    playable.sort((a, b) => {
      const chainA = a.card.suit === foe.lastSuit ? 3 : 0;
      const chainB = b.card.suit === foe.lastSuit ? 3 : 0;
      return (cardValue(b.card) + chainB) - (cardValue(a.card) + chainA);
    });
    const pick = sloppy ? playable[playable.length - 1] : playable[0];
    const { card, i } = pick;
    if (card.kind === 'spell' && card.def.target === 'any') {
      const threats = [...you.board].sort((a, b) => b.atk - a.atk);
      const killable = threats.find((c) => c.hp <= (card.def.amount ?? 0));
      if (killable) state.spellTarget = { side: 'you', creature: killable };
      else if (you.life <= (card.def.amount ?? 0)) state.spellTarget = { hero: true };
      else if (threats.length && threats[0].atk >= 4) state.spellTarget = { side: 'you', creature: threats[0] };
      else if (card.def.effect === 'bolt' && foe.energy > card.cost + 1) {
        // Hold removal for a real threat; play something else if possible.
        const other = playable.find((p) => p.card !== card);
        if (other) { playCard(state, 'foe', other.i); return 'play'; }
        state.spellTarget = { hero: true };
      } else state.spellTarget = { hero: true };
    }
    if (card.kind === 'spell' && card.def.target === 'ally') {
      const ally = [...foe.board].sort((a, b) => b.atk - a.atk)[0];
      if (!ally) {
        const other = playable.find((p) => p.card !== card);
        if (other) { playCard(state, 'foe', other.i); return 'play'; }
        // No ally to buff: fall through to attacks instead of wasting it.
        return aiAttack(state, ready, sloppy);
      }
      state.spellTarget = { side: 'foe', creature: ally };
    }
    if (card.kind === 'spell' && card.def.effect === 'wave' && you.board.length === 0 && foe.energy > card.cost) {
      const other = playable.find((p) => p.card !== card && p.card.kind === 'creature');
      if (other) { playCard(state, 'foe', other.i); return 'play'; }
    }
    playCard(state, 'foe', i);
    return 'play';
  }

  // 3. Attack.
  return aiAttack(state, ready, sloppy);
}

function aiAttack(state, ready, sloppy) {
  const you = state.you;
  if (!ready.length) { endTurn(state); return 'end'; }
  const attacker = ready[0];
  const guards = guardsOf(state, 'you');
  if (guards.length) {
    const target = [...guards].sort((a, b) => a.hp - b.hp)[0];
    attack(state, 'foe', attacker, { creature: target });
    return 'attack';
  }
  if (!sloppy) {
    // Favourable trade: kill a bigger creature and survive, or kill for free.
    const trade = you.board.find((c) => c.hp <= attacker.atk && c.atk >= attacker.atk && attacker.hp > c.atk);
    if (trade) { attack(state, 'foe', attacker, { creature: trade }); return 'attack'; }
    // Remove a drain/venom threat before it snowballs.
    const threat = you.board.find((c) => (c.kw.includes('drain') || c.kw.includes('venom')) && c.hp <= attacker.atk);
    if (threat) { attack(state, 'foe', attacker, { creature: threat }); return 'attack'; }
  }
  attack(state, 'foe', attacker, { hero: true });
  return 'attack';
}

export function aiTakeTurn(state, maxSteps = 40) {
  let steps = 0;
  while (state.active === 'foe' && !state.winner && steps < maxSteps) {
    if (aiStep(state) === 'end') break;
    steps += 1;
  }
  if (state.active === 'foe' && !state.winner) endTurn(state);
  return steps;
}
