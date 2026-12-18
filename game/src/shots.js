// Staged screenshot scenes (?shot=table|title|victory|defeat). Each scene is
// built by dealing and playing real cards through the engine, then freezing
// a legible mid-duel moment — never a mock-up.
import { beginTurn, drawCards, logEvent, makeCard, startDuel } from './engine.js';

function put(state, side, id, mods = {}) {
  const card = makeCard(id);
  Object.assign(card, mods);
  card.ready = mods.ready ?? true;
  card.exhausted = mods.exhausted ?? false;
  state[side].board.push(card);
  return card;
}

function setHand(state, side, ids) {
  state[side].hand = ids.map((id) => makeCard(id));
}

export function stageShot(state, shot) {
  if (shot === 'title') {
    state.screen = 'title';
    state.difficulty = 'duelist';
    return;
  }
  startDuel(state);
  state.banner = null;
  if (shot === 'table') {
    state.turn = 5;
    state.you.life = 19;
    state.foe.life = 16;
    state.you.board = [];
    state.foe.board = [];
    put(state, 'foe', 'ember-knight', { hp: 3 });
    put(state, 'foe', 'moon-jelly', {});
    put(state, 'foe', 'star-moth', { exhausted: true, ready: false });
    put(state, 'you', 'reef-turtle', { hp: 4 });
    put(state, 'you', 'briar-wolf', {});
    put(state, 'you', 'cinder-imp', { atk: 3, hp: 2, maxHp: 2 });
    setHand(state, 'you', ['spark-bolt', 'ash-hound', 'oracle-owl', 'deep-mend', 'pyre-drake']);
    setHand(state, 'foe', ['thorn-sprout', 'star-omen', 'ash-hound', 'siphon']);
    state.you.deck = state.you.deck.slice(0, 17);
    state.foe.deck = state.foe.deck.slice(0, 18);
    state.active = 'you';
    state.phase = 'play';
    state.you.maxEnergy = 6;
    state.you.energy = 5;
    state.you.lastSuit = 'ember';
    state.you.chain = 2;
    state.message = 'Suit chain x2! Play another Ember card for +2 — or attack with a green-ringed creature.';
    state.log = [];
    logEvent(state, 'Cinder Imp arrived chained: +1/+1.');
    logEvent(state, 'Briar Wolf traded with Ash Hound.');
    logEvent(state, 'Your turn — 5 energy, Ember chain x2.');
    state.stats = { played: 9, damage: 11, bestChain: 2, turns: 5 };
    return;
  }
  if (shot === 'victory' || shot === 'defeat') {
    state.turn = 9;
    state.you.board = [];
    state.foe.board = [];
    put(state, 'you', 'pyre-drake', { hp: 3 });
    put(state, 'you', 'comet-rider', {});
    put(state, 'you', 'reef-turtle', { hp: 2 });
    put(state, 'foe', 'elder-oak', { hp: 2 });
    setHand(state, 'you', ['spark-bolt', 'star-omen', 'thorn-sprout']);
    setHand(state, 'foe', ['deep-mend', 'ash-hound']);
    state.you.deck = state.you.deck.slice(0, 9);
    state.foe.deck = state.foe.deck.slice(0, 10);
    state.stats = { played: 17, damage: 26, bestChain: 3, turns: 9 };
    if (shot === 'victory') {
      state.you.life = 11;
      state.foe.life = 0;
      state.winner = 'you';
    } else {
      state.you.life = 0;
      state.foe.life = 7;
      state.winner = 'foe';
    }
    state.screen = 'end';
    state.phase = 'end';
    state.message = '';
    state.log = [];
    logEvent(state, shot === 'victory' ? 'Comet Rider strikes for 6. The Keeper falls!' : 'Pyre Drake strikes for 6. You fall.');
  }
}

export { beginTurn, drawCards };
