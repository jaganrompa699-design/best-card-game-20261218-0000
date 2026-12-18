// Tide & Thorn — entry point: canvas scaling, mouse + keyboard input,
// the AI pacing loop, animation clock, and screenshot staging.
import { aiStep } from './ai.js';
import { isMuted, setMuted, sfx } from './audio.js';
import { attack, endTurn, newDuel, playCard, startDuel } from './engine.js';
import { makeRng, seedFromQuery } from './random.js';
import { H, render, W } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = seedFromQuery();

let state = newDuel(makeRng(seed), 'duelist');
state.time = 0;
state.zones = [];
state.muted = false;
if (shot) stageShot(state, shot);

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = Math.round(W * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(H * scale * (window.devicePixelRatio || 1));
  canvas.style.width = `${Math.round(W * scale)}px`;
  canvas.style.height = `${Math.round(H * scale)}px`;
  canvas.style.left = `${Math.round((window.innerWidth - W * scale) / 2)}px`;
  canvas.style.top = `${Math.round((window.innerHeight - H * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', resize);
resize();

function toGame(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}

function zoneAt(x, y) {
  // Later zones are on top (hand cards overlap left to right).
  for (let i = state.zones.length - 1; i >= 0; i -= 1) {
    const z = state.zones[i];
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
  }
  return null;
}

function freshDuel() {
  const difficulty = state.difficulty;
  seed += 1;
  state = newDuel(makeRng(seed), difficulty);
  state.time = 0;
  state.zones = [];
  state.muted = isMuted();
  startDuel(state);
  sfx.turn();
  announce('Duel started. Your turn.');
}

function toTitle() {
  const difficulty = state.difficulty;
  state = newDuel(makeRng(seed), difficulty);
  state.time = 0;
  state.zones = [];
  state.muted = isMuted();
  announce('Title screen.');
}

function tryPlayHand(index) {
  if (state.screen !== 'table' || state.active !== 'you' || state.winner) return;
  if (state.pendingSpell) {
    state.message = `Choose a target for ${state.pendingSpell.card.def.name} first (Esc cancels).`;
    sfx.error();
    return;
  }
  const card = state.you.hand[index];
  if (!card) return;
  const chainBefore = state.you.chain;
  const result = playCard(state, 'you', index);
  if (result === 'needs-target') {
    sfx.spell();
    announce(state.message);
    return;
  }
  if (result) {
    state.message = result;
    sfx.error();
    announce(result);
    return;
  }
  state.selectedHand = -1;
  state.message = '';
  if (card.kind === 'spell') sfx.spell(); else sfx.play(card.suit);
  if (state.you.chain > chainBefore && state.you.chain >= 2) sfx.chain(state.you.chain);
  announce(`Played ${card.def.name}.`);
  if (state.winner === 'you') sfx.win();
}

function resolvePendingTarget(zone) {
  const pending = state.pendingSpell;
  if (!pending) return false;
  const card = pending.card;
  let target = null;
  if (zone.id === 'creature') target = { side: zone.side, creature: zone.creature };
  else if (zone.id === 'hero') target = { hero: true, side: zone.side };
  else return false;
  if (card.def.target === 'ally' && !(target.creature && target.side === 'you')) {
    state.message = `${card.def.name} needs one of YOUR creatures.`;
    sfx.error();
    return true;
  }
  if (card.def.target === 'any' && target.hero && target.side === 'you') {
    state.message = `${card.def.name} your own face? Choose the Keeper or a creature.`;
    sfx.error();
    return true;
  }
  state.spellTarget = target;
  const index = state.you.hand.indexOf(card);
  state.pendingSpell = null;
  state.message = '';
  // playCard checks pendingSpell for the target prompt; with it cleared and
  // spellTarget set, targeted spells resolve immediately.
  const result = playCard(state, 'you', index);
  state.spellTarget = null;
  if (result && result !== 'needs-target') {
    state.message = result;
    sfx.error();
  } else {
    sfx.spell();
    announce(`Cast ${card.def.name}.`);
    if (state.winner === 'you') sfx.win();
  }
  return true;
}

function handleZone(zone) {
  if (!zone) return;
  if (zone.id === 'play' || zone.id === 'rematch') { freshDuel(); return; }
  if (zone.id === 'menu') { toTitle(); return; }
  if (zone.id === 'help') { state.showHelp = !state.showHelp; sfx.draw(); return; }
  if (zone.id === 'difficulty') { state.difficulty = zone.level; sfx.draw(); return; }
  if (zone.id === 'mute') {
    setMuted(!isMuted());
    state.muted = isMuted();
    return;
  }
  if (state.screen !== 'table' || state.active !== 'you' || state.winner) return;
  if (zone.id === 'endTurn') {
    state.message = '';
    state.selectedCreature = null;
    state.pendingSpell = null;
    endTurn(state);
    state.aiTimer = 0.9;
    sfx.turn();
    announce("Keeper's turn.");
    return;
  }
  if (state.pendingSpell) {
    if (resolvePendingTarget(zone)) return;
    state.pendingSpell = null;
    state.message = 'Spell cancelled.';
    return;
  }
  if (zone.id === 'hand') { tryPlayHand(zone.index); return; }
  if (zone.id === 'creature' && zone.side === 'you') {
    const c = zone.creature;
    if (c.ready && !c.exhausted) {
      state.selectedCreature = state.selectedCreature === c ? null : c;
      state.message = state.selectedCreature
        ? `${c.def.name} ready (${c.atk} ATK) — click an enemy creature or the Keeper.`
        : '';
      sfx.draw();
    } else {
      state.message = `${c.def.name} is resting — it can attack next turn${c.kw.includes('swift') ? '' : ' (Swift creatures attack at once)'}.`;
      sfx.error();
    }
    return;
  }
  if (state.selectedCreature && (zone.id === 'hero' || (zone.id === 'creature' && zone.side === 'foe'))) {
    const attacker = state.selectedCreature;
    const target = zone.id === 'hero'
      ? (zone.side === 'foe' ? { hero: true } : null)
      : { creature: zone.creature };
    if (!target) { state.message = 'Attack the Keeper or an enemy creature.'; sfx.error(); return; }
    const result = attack(state, 'you', attacker, target);
    if (result) { state.message = result; sfx.error(); return; }
    state.selectedCreature = null;
    state.message = '';
    sfx.attack();
    announce(`${attacker.def.name} attacks.`);
    if (state.winner === 'you') sfx.win();
  }
}

canvas.addEventListener('pointermove', (event) => {
  const p = toGame(event);
  state.hover = zoneAt(p.x, p.y);
});
canvas.addEventListener('pointerdown', (event) => {
  const p = toGame(event);
  handleZone(zoneAt(p.x, p.y));
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'm' || event.key === 'M') {
    setMuted(!isMuted());
    state.muted = isMuted();
    return;
  }
  if (state.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) { freshDuel(); return; }
  if (state.screen === 'end' && event.key === 'Enter') { freshDuel(); return; }
  if (event.key === 'Escape') {
    state.pendingSpell = null;
    state.selectedCreature = null;
    state.message = '';
    state.showHelp = false;
    return;
  }
  if (state.screen !== 'table' || state.active !== 'you') return;
  if (event.key >= '1' && event.key <= '7') tryPlayHand(Number(event.key) - 1);
  if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    handleZone({ id: 'endTurn' });
  }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time = (state.time ?? 0) + dt;
  if (state.banner) state.banner.t += dt;
  state.shake = Math.max(0, (state.shake ?? 0) - dt * 22);
  for (const f of state.fx) f.t += dt;
  state.fx = state.fx.filter((f) => f.t < 1.15);
  // Pace the Keeper so every play and attack can be read.
  if (state.screen === 'table' && state.active === 'foe' && !state.winner) {
    state.aiTimer = (state.aiTimer ?? 0) - dt;
    if (state.aiTimer <= 0) {
      const before = state.foe.hand.length + state.foe.board.length;
      const action = aiStep(state);
      state.aiTimer = action === 'end' ? 0.35 : 0.72;
      if (action === 'play') sfx.play(state.foe.lastSuit ?? 'star');
      if (action === 'attack') sfx.attack();
      if (state.foe.hand.length + state.foe.board.length !== before) sfx.draw();
      if (state.active === 'you' && !state.winner) { sfx.turn(); announce('Your turn.'); }
      if (state.winner === 'foe') sfx.lose();
    }
  }
  const scaleX = canvas.width / W;
  const scaleY = canvas.height / H;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  render(ctx, state);
  if (shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Play-test hooks: the real state and actions, for automated verification.
window.__game = {
  get state() { return state; },
  playHand: tryPlayHand,
  clickZone: handleZone,
  freshDuel,
};
