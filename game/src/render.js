// Rendering: the drowned table, both hands, both boards, hero plates with
// life and energy, the suit-chain meter, title and win/loss screens.
// Every frame rebuilds state.zones — the click targets main.js reads.
import { drawCard, drawCardBack, roundRect, suitGlyph } from './art.js';
import { CARD_BY_ID, SUITS } from './cards.js';
import { canPlay, makeCard } from './engine.js';

export const W = 1280;
export const H = 720;
const CENTER_X = 640;

function zone(state, id, x, y, w, h, data = {}) {
  state.zones.push({ id, x, y, w, h, ...data });
}

export function drawTableBackground(ctx, state) {
  const grad = ctx.createRadialGradient(CENTER_X, 340, 80, CENTER_X, 360, 760);
  grad.addColorStop(0, '#14532d');
  grad.addColorStop(0.55, '#0d3b2e');
  grad.addColorStop(1, '#06231f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // wooden rim
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 26;
  ctx.strokeRect(0, 0, W, H);
  ctx.strokeStyle = '#d9a521';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, W - 32, H - 32);
  // faint suit pattern on the felt
  ctx.save();
  ctx.globalAlpha = 0.07;
  const suits = Object.keys(SUITS);
  for (let row = 0; row < 6; row += 1) {
    for (let col = 0; col < 10; col += 1) {
      suitGlyph(ctx, suits[(row + col) % 4], 90 + col * 125 + (row % 2) * 55, 80 + row * 115, 17, '#ffffff');
    }
  }
  ctx.restore();
  // drifting motes
  ctx.save();
  const t = state.time ?? 0;
  for (let i = 0; i < 26; i += 1) {
    const x = ((i * 173 + t * (6 + (i % 5) * 3)) % W);
    const y = 40 + ((i * 97) % 640) + Math.sin(t * 0.7 + i) * 7;
    ctx.globalAlpha = 0.12 + (i % 4) * 0.05;
    ctx.fillStyle = ['#ffd95e', '#7ec8f7', '#a7e8a0', '#ffb08a'][i % 4];
    ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // centre line
  ctx.save();
  ctx.strokeStyle = 'rgba(217,165,33,0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(238, 286); ctx.lineTo(1042, 286); ctx.stroke();
  ctx.setLineDash([]);
  suitGlyph(ctx, 'star', CENTER_X, 286, 13, '#d9a521');
  ctx.restore();
}

function heroPlate(ctx, state, side, x, y) {
  const p = state[side];
  const isYou = side === 'you';
  const w = 206;
  const h = 118;
  ctx.save();
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, isYou ? '#1d4e5e' : '#4e1d2e');
  grad.addColorStop(1, '#0b1c22');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  const targetable = state.pendingSpell || state.selectedCreature;
  ctx.strokeStyle = targetable && !isYou ? '#ffd95e' : '#d9a521';
  ctx.lineWidth = targetable && !isYou ? 3.5 : 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  // portrait medallion
  ctx.fillStyle = isYou ? '#2e86c9' : '#8c2b4a';
  ctx.beginPath(); ctx.arc(x + 38, y + 42, 28, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd95e'; ctx.lineWidth = 2.5; ctx.stroke();
  suitGlyph(ctx, isYou ? 'tide' : 'ember', x + 38, y + 42, 15, '#ffffff');
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 19px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(p.name, x + 76, y + 28);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#cfe3ea';
  const title = p.title.length > 27 ? `${p.title.slice(0, 26)}…` : p.title;
  ctx.fillText(title, x + 76, y + 50);
  // life heart + number
  ctx.fillStyle = '#e23b3b';
  ctx.beginPath();
  const hx = x + 34; const hy = y + 88;
  ctx.moveTo(hx, hy + 13);
  ctx.bezierCurveTo(hx - 19, hy - 3, hx - 10, hy - 17, hx, hy - 6);
  ctx.bezierCurveTo(hx + 10, hy - 17, hx + 19, hy - 3, hx, hy + 13);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px Georgia, serif';
  ctx.fillText(`${p.life}`, x + 58, y + 90);
  const lifeW = ctx.measureText(`${p.life}`).width;
  ctx.font = '700 13px Georgia, serif';
  ctx.fillStyle = '#cfe3ea';
  ctx.fillText(`/ ${p.maxLife}`, x + 62 + lifeW, y + 92);
  // life bar
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x + 140, y + 80, 52, 10, 5); ctx.fill();
  ctx.fillStyle = p.life > p.maxLife * 0.35 ? '#57c96b' : '#e23b3b';
  roundRect(ctx, x + 140, y + 80, 52 * Math.max(0, Math.min(1, p.life / p.maxLife)), 10, 5); ctx.fill();
  ctx.restore();
  zone(state, 'hero', x, y, w, h, { side });
}

function energyCrystals(ctx, state, x, y) {
  const p = state.you;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 14px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('ENERGY', x, y);
  for (let i = 0; i < Math.max(p.maxEnergy, 3); i += 1) {
    const cx = x + 12 + i * 24;
    const cy = y + 26;
    ctx.fillStyle = i < p.energy ? '#57b6f7' : 'rgba(255,255,255,0.16)';
    ctx.strokeStyle = i < p.energy ? '#d9f2ff' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 11); ctx.lineTo(cx + 8, cy); ctx.lineTo(cx, cy + 11); ctx.lineTo(cx - 8, cy);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#d9f2ff';
  ctx.font = '900 20px Georgia, serif';
  ctx.fillText(`${p.energy}/${p.maxEnergy}`, x + 12 + Math.max(p.maxEnergy, 3) * 24 + 4, y + 26);
  ctx.restore();
}

function chainMeter(ctx, state, x, y) {
  const p = state.active === 'you' ? state.you : state.foe;
  ctx.save();
  ctx.fillStyle = 'rgba(6,25,32,0.82)';
  roundRect(ctx, x, y, 206, 92, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(217,165,33,0.7)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, 206, 92, 12); ctx.stroke();
  ctx.fillStyle = '#ffd95e';
  ctx.font = '800 14px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('SUIT CHAIN', x + 14, y + 20);
  if (p.lastSuit) {
    suitGlyph(ctx, p.lastSuit, x + 30, y + 54, 15, SUITS[p.lastSuit].color);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px Georgia, serif';
    ctx.fillText(`x${p.chain}`, x + 56, y + 54);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = '#cfe3ea';
    ctx.fillText(p.chain >= 2 ? 'Next same suit: bigger bonus!' : `Play another ${SUITS[p.lastSuit].name} card: +bonus`, x + 14, y + 80);
  } else {
    ctx.fillStyle = '#cfe3ea';
    ctx.font = '13px Georgia, serif';
    ctx.fillText('Play 2+ cards of one suit', x + 14, y + 48);
    ctx.fillText('in a turn for +1/+1 bonuses.', x + 14, y + 68);
  }
  ctx.restore();
}

function deckPile(ctx, state, side, x, y, label) {
  const p = state[side];
  ctx.save();
  if (p.deck.length) drawCardBack(ctx, x, y, 58, 82);
  else {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.setLineDash([5, 5]);
    roundRect(ctx, x, y, 58, 82, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.deck.length), x + 29, y + 96);
  ctx.font = '11px Georgia, serif';
  ctx.fillStyle = '#cfe3ea';
  ctx.fillText(label, x + 29, y + 112);
  ctx.restore();
}

function boardRow(ctx, state, side, cy) {
  const p = state[side];
  const w = 112;
  const h = 152;
  const gap = 18;
  const total = BOARD_SLOTS * w + (BOARD_SLOTS - 1) * gap;
  const startX = CENTER_X - total / 2;
  // empty slots
  for (let i = 0; i < BOARD_SLOTS; i += 1) {
    const x = startX + i * (w + gap);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.setLineDash([6, 6]);
    roundRect(ctx, x, cy - h / 2, w, h, 10); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  p.board.forEach((card, i) => {
    const x = startX + i * (w + gap);
    let dy = 0;
    const lunge = state.fx.find((f) => f.kind === 'lunge' && f.uid === card.uid);
    if (lunge) dy = Math.sin(Math.min(1, lunge.t * 3) * Math.PI) * (side === 'you' ? -26 : 26);
    const selected = state.selectedCreature === card;
    drawCard(ctx, card, x, cy - h / 2 + dy, w, h, {
      small: true, selected,
      exhausted: side === 'you' && card.exhausted && state.active === 'you',
      ready: side === 'you' && card.ready && !card.exhausted && state.active === 'you' && !state.winner,
    });
    zone(state, 'creature', x, cy - h / 2, w, h, { side, creature: card });
  });
  // row label
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'center';
  if (side === 'you') ctx.fillText('YOUR CREATURES — green ring = can attack', CENTER_X, cy - h / 2 - 9);
  ctx.restore();
}
const BOARD_SLOTS = 4;

function foeHand(ctx, state) {
  const n = state.foe.hand.length;
  const w = 62;
  const h = 88;
  const spread = Math.min(46, 560 / Math.max(1, n));
  const startX = CENTER_X - ((n - 1) * spread + w) / 2;
  for (let i = 0; i < n; i += 1) {
    const rot = (i - (n - 1) / 2) * 0.045;
    ctx.save();
    ctx.translate(startX + i * spread + w / 2, 58);
    ctx.rotate(rot);
    drawCardBack(ctx, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`KEEPER'S HAND · ${n} cards`, CENTER_X, 110);
  ctx.restore();
}

function playerHand(ctx, state) {
  const hand = state.you.hand;
  const n = hand.length;
  if (!n) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '700 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Your hand is empty — end the turn to draw.', CENTER_X, 580);
    ctx.restore();
    return;
  }
  const w = 128;
  const h = 176;
  const spread = Math.min(118, 790 / n);
  const startX = CENTER_X - ((n - 1) * spread + w) / 2;
  hand.forEach((card, i) => {
    const hovered = state.hover && state.hover.id === 'hand' && state.hover.index === i;
    const selected = state.selectedHand === i || (state.pendingSpell && state.pendingSpell.handIndex === i);
    const lift = hovered || selected ? -26 : 0;
    const rot = (i - (n - 1) / 2) * 0.03;
    const x = startX + i * spread;
    const y = 468 + lift + Math.abs(i - (n - 1) / 2) * 5;
    const playable = state.active === 'you' && !canPlay(state, 'you', card);
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(rot);
    drawCard(ctx, card, -w / 2, -h / 2, w, h, { selected, dim: state.active === 'you' && !playable && !selected });
    if (playable && state.active === 'you') {
      ctx.strokeStyle = 'rgba(126,231,135,0.95)';
      ctx.lineWidth = 3;
      roundRect(ctx, -w / 2 - 2, -h / 2 - 2, w + 4, h + 4, 12);
      ctx.stroke();
    }
    ctx.restore();
    zone(state, 'hand', x, y, w, h, { index: i, card });
    // keyboard number
    ctx.save();
    ctx.fillStyle = 'rgba(6,25,32,0.85)';
    ctx.beginPath(); ctx.arc(x + w / 2, y + h - 11, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd95e';
    ctx.font = '800 12px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), x + w / 2, y + h - 10);
    ctx.restore();
  });
}

function button(ctx, state, id, x, y, w, h, label, opts = {}) {
  const hovered = state.hover && state.hover.id === id;
  ctx.save();
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.primary) { grad.addColorStop(0, hovered ? '#f2b63c' : '#d9a521'); grad.addColorStop(1, '#9a6f0e'); }
  else { grad.addColorStop(0, hovered ? '#2a5a6e' : '#1d4252'); grad.addColorStop(1, '#102c38'); }
  ctx.fillStyle = grad;
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = opts.primary ? '#ffe9a8' : 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = opts.primary ? '#2a1d02' : '#ffffff';
  ctx.font = `900 ${opts.fontSize ?? 19}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  zone(state, id, x, y, w, h, opts.data ?? {});
}

function logPanel(ctx, state, x, y) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,25,32,0.82)';
  roundRect(ctx, x, y, 206, 150, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(217,165,33,0.55)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, 206, 150, 12); ctx.stroke();
  ctx.fillStyle = '#ffd95e';
  ctx.font = '800 13px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText('DUEL LOG', x + 12, y + 10);
  ctx.fillStyle = '#e8f2f5';
  ctx.font = '11.5px Georgia, serif';
  let ly = y + 32;
  for (const line of state.log.slice(-5)) {
    const words = line.split(' ');
    let cur = '';
    for (const word of words) {
      if (ctx.measureText(`${cur} ${word}`).width > 182 && cur) {
        ctx.fillText(cur, x + 12, ly); ly += 14; cur = word;
        if (ly > y + 138) break;
      } else cur = cur ? `${cur} ${word}` : word;
    }
    if (cur && ly <= y + 138) { ctx.fillText(cur, x + 12, ly); ly += 16; }
    if (ly > y + 138) break;
  }
  ctx.restore();
}

function floaters(ctx, state) {
  // Damage / heal numbers float from hero plates and creatures.
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of state.fx) {
    if (f.kind === 'lunge') continue;
    const rise = f.t * 46;
    const alpha = Math.max(0, 1 - f.t * 0.9);
    ctx.globalAlpha = alpha;
    let x = CENTER_X;
    let y = 300;
    if (f.kind === 'heroHit' || f.kind === 'heal') {
      x = f.side === 'you' ? 130 : 130;
      y = (f.side === 'you' ? 560 : 92) - rise;
    } else if (f.uid) {
      const side = f.side;
      const idx = state[side].board.findIndex((c) => c.uid === f.uid);
      if (idx >= 0) {
        const total = 4 * 112 + 3 * 18;
        x = CENTER_X - total / 2 + idx * 130 + 56;
        y = (side === 'foe' ? 192 : 380) - rise;
      }
    }
    ctx.font = '900 30px Georgia, serif';
    ctx.fillStyle = f.kind === 'heal' ? '#57e389' : '#ff5a4e';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    const label = f.kind === 'heal' ? `+${f.amount}` : `-${f.amount}`;
    ctx.strokeText(label, x, y);
    ctx.fillText(label, x, y);
  }
  ctx.restore();
}

export function renderTable(ctx, state) {
  state.zones = [];
  ctx.save();
  if (state.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawTableBackground(ctx, state);
  heroPlate(ctx, state, 'foe', 24, 24);
  heroPlate(ctx, state, 'you', 24, 532);
  chainMeter(ctx, state, 24, 170);
  energyCrystals(ctx, state, 24, 452);
  deckPile(ctx, state, 'foe', 1062, 24, "KEEPER'S DECK");
  deckPile(ctx, state, 'you', 1142, 24, 'YOUR DECK');
  logPanel(ctx, state, 1050, 170);
  foeHand(ctx, state);
  boardRow(ctx, state, 'foe', 192);
  boardRow(ctx, state, 'you', 380);
  playerHand(ctx, state);
  // turn + message strip
  ctx.save();
  ctx.fillStyle = 'rgba(6,25,32,0.88)';
  roundRect(ctx, 250, 664, 780, 40, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(217,165,33,0.6)'; ctx.lineWidth = 1.5;
  roundRect(ctx, 250, 664, 780, 40, 10); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const hint = state.message
    || (state.active === 'you'
      ? `Turn ${state.turn} · Click a glowing card to play it · Click a ready creature, then a target · Space ends turn`
      : "Keeper's turn — watch its suit chain…");
  ctx.fillText(hint, CENTER_X, 685);
  ctx.restore();
  if (state.active === 'you' && !state.winner) {
    button(ctx, state, 'endTurn', 1050, 560, 206, 58, 'END TURN ▸', { primary: true, fontSize: 21 });
  } else {
    button(ctx, state, 'waiting', 1050, 560, 206, 58, state.winner ? 'DUEL OVER' : 'KEEPER…', { fontSize: 19 });
  }
  button(ctx, state, 'mute', 1050, 630, 98, 40, state.muted ? 'SOUND OFF' : 'SOUND ON', { fontSize: 13 });
  button(ctx, state, 'menu', 1158, 630, 98, 40, 'MENU', { fontSize: 14 });
  floaters(ctx, state);
  if (state.banner && state.banner.t < 1.6) {
    const a = state.banner.t < 0.2 ? state.banner.t / 0.2 : Math.max(0, 1 - (state.banner.t - 1.1) / 0.5);
    ctx.save();
    ctx.globalAlpha = Math.min(1, a);
    ctx.fillStyle = 'rgba(6,25,32,0.82)';
    roundRect(ctx, CENTER_X - 300, 250, 600, 76, 16); ctx.fill();
    ctx.strokeStyle = '#d9a521'; ctx.lineWidth = 2;
    roundRect(ctx, CENTER_X - 300, 250, 600, 76, 16); ctx.stroke();
    ctx.fillStyle = '#ffd95e';
    ctx.font = '900 34px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(state.banner.text, CENTER_X, 278);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px Georgia, serif';
    ctx.fillText(state.banner.sub, CENTER_X, 306);
    ctx.restore();
  }
  ctx.restore();
}

export function renderTitle(ctx, state) {
  state.zones = [];
  drawTableBackground(ctx, state);
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // fanned hero cards behind the title
  const heroes = ['pyre-drake', 'storm-serpent', 'elder-oak', 'comet-rider'];
  heroes.forEach((id, i) => {
    const card = makeCard(id);
    const x = CENTER_X + (i - 1.5) * 168;
    ctx.save();
    ctx.translate(x, 468);
    ctx.rotate((i - 1.5) * 0.09);
    drawCard(ctx, card, -82, -118, 164, 236, {});
    ctx.restore();
  });
  ctx.fillStyle = 'rgba(4,18,24,0.55)';
  roundRect(ctx, 190, 44, 900, 218, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(217,165,33,0.8)'; ctx.lineWidth = 2;
  roundRect(ctx, 190, 44, 900, 218, 22); ctx.stroke();
  ctx.fillStyle = '#ffd95e';
  ctx.font = '900 76px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  ctx.fillText('TIDE & THORN', CENTER_X, 118);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('A duel of four suits — Ember · Tide · Thorn · Star', CENTER_X, 172);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#cfe3ea';
  ctx.fillText('Chain one suit for bonuses. Guard the line. Bring the Keeper from 24 life to 0.', CENTER_X, 204);
  // suit legend
  Object.entries(SUITS).forEach(([key, suit], i) => {
    const x = CENTER_X + (i - 1.5) * 190;
    suitGlyph(ctx, key, x - 52, 238, 12, suit.color);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${suit.name} — ${suit.motto}`, x - 34, 239);
    ctx.textAlign = 'center';
  });
  ctx.restore();
  button(ctx, state, 'play', CENTER_X - 150, 612, 300, 62, '▶  START THE DUEL', { primary: true, fontSize: 23 });
  const levels = [['keeper', 'KEEPER · gentle'], ['duelist', 'DUELIST · fair'], ['archkeeper', 'ARCHKEEPER · 28 life']];
  levels.forEach(([id, label], i) => {
    const x = CENTER_X + (i - 1) * 232 - 108;
    button(ctx, state, 'difficulty', x, 292, 216, 42, label, {
      fontSize: 14, primary: state.difficulty === id, data: { level: id },
    });
  });
  button(ctx, state, 'help', CENTER_X - 90, 684, 180, 30, state.showHelp ? 'HIDE RULES' : 'HOW TO PLAY', { fontSize: 13 });
  if (state.showHelp) {
    ctx.save();
    ctx.fillStyle = 'rgba(4,18,24,0.94)';
    roundRect(ctx, 290, 120, 700, 470, 18); ctx.fill();
    ctx.strokeStyle = '#d9a521'; ctx.lineWidth = 2;
    roundRect(ctx, 290, 120, 700, 470, 18); ctx.stroke();
    ctx.fillStyle = '#ffd95e';
    ctx.font = '900 28px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('HOW TO PLAY', CENTER_X, 158);
    ctx.fillStyle = '#eef6f8';
    ctx.font = '16.5px Georgia, serif';
    ctx.textAlign = 'left';
    const lines = [
      '• You and the Keeper start at 24 life with the same 30-card deck.',
      '• Each turn: draw 1, energy refills and grows (max 8).',
      '• Click a glowing hand card to play it. Spells ask for a target.',
      '• SUIT CHAIN: play 2+ cards of one suit in a turn — each extra',
      '   card gets +1/+1 (creatures) or +1 effect (spells). Plan your hand!',
      '• Click a ready creature (green ring), then an enemy or the Keeper.',
      '• GUARD must be attacked first · SWIFT attacks at once ·',
      '   DRAIN heals you · VENOM destroys what it wounds.',
      '• Board holds 4 creatures. Empty deck = growing fatigue damage.',
      '• Keys: 1–7 play a card · Space ends turn · Esc cancels · M mutes.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 340, 202 + i * 34));
    ctx.restore();
  }
}

export function renderEnd(ctx, state) {
  renderTable(ctx, state);
  const won = state.winner === 'you';
  ctx.save();
  ctx.fillStyle = won ? 'rgba(20,60,30,0.72)' : 'rgba(50,10,18,0.74)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(4,18,24,0.94)';
  roundRect(ctx, 330, 130, 620, 440, 22); ctx.fill();
  ctx.strokeStyle = won ? '#7ee787' : '#ff7a6e';
  ctx.lineWidth = 3;
  roundRect(ctx, 330, 130, 620, 440, 22); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  suitGlyph(ctx, won ? 'star' : 'ember', CENTER_X, 196, 30, won ? '#ffd95e' : '#e4572e');
  ctx.fillStyle = won ? '#7ee787' : '#ff7a6e';
  ctx.font = '900 62px Georgia, serif';
  ctx.fillText(won ? 'VICTORY!' : 'DEFEAT', CENTER_X, 262);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText(won
    ? 'The Keeper kneels. The drowned table is yours.'
    : 'The Keeper keeps the table — this time.', CENTER_X, 312);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#cfe3ea';
  ctx.fillText(`Final life — You ${Math.max(0, state.you.life)} · Keeper ${Math.max(0, state.foe.life)}`, CENTER_X, 352);
  const stats = [
    ['Turns', state.turn],
    ['Cards played', state.stats.played],
    ['Damage dealt', state.stats.damage],
    ['Best suit chain', `x${Math.max(1, state.stats.bestChain)}`],
  ];
  stats.forEach(([label, value], i) => {
    const x = CENTER_X + (i - 1.5) * 140;
    ctx.fillStyle = '#ffd95e';
    ctx.font = '900 30px Georgia, serif';
    ctx.fillText(String(value), x, 408);
    ctx.fillStyle = '#cfe3ea';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(label, x, 436);
  });
  ctx.restore();
  button(ctx, state, 'rematch', CENTER_X - 230, 476, 220, 56, '↻ REMATCH', { primary: true, fontSize: 20 });
  button(ctx, state, 'menu', CENTER_X + 10, 476, 220, 56, 'TITLE SCREEN', { fontSize: 18 });
}

export function render(ctx, state) {
  if (state.screen === 'title') renderTitle(ctx, state);
  else if (state.screen === 'end') renderEnd(ctx, state);
  else renderTable(ctx, state);
}

export { CARD_BY_ID };
