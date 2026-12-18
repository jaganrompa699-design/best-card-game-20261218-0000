// Card faces, card backs, suit glyphs and creature portraits — all drawn
// with canvas paths, no image files. Each suit has a colour and a shape.
import { KEYWORD_LABEL, SUITS } from './cards.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function suitGlyph(ctx, suit, cx, cy, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.14);
  ctx.beginPath();
  if (suit === 'ember') { // flame triangle
    ctx.moveTo(cx, cy - size);
    ctx.quadraticCurveTo(cx + size * 0.85, cy + size * 0.35, cx + size * 0.45, cy + size * 0.85);
    ctx.quadraticCurveTo(cx, cy + size * 0.45, cx - size * 0.45, cy + size * 0.85);
    ctx.quadraticCurveTo(cx - size * 0.85, cy + size * 0.35, cx, cy - size);
    ctx.fill();
  } else if (suit === 'tide') { // droplet
    ctx.moveTo(cx, cy - size);
    ctx.quadraticCurveTo(cx + size * 0.8, cy + size * 0.25, cx + size * 0.55, cy + size * 0.65);
    ctx.quadraticCurveTo(cx + size * 0.3, cy + size, cx, cy + size);
    ctx.quadraticCurveTo(cx - size * 0.3, cy + size, cx - size * 0.55, cy + size * 0.65);
    ctx.quadraticCurveTo(cx - size * 0.8, cy + size * 0.25, cx, cy - size);
    ctx.fill();
  } else if (suit === 'thorn') { // leaf
    ctx.moveTo(cx - size * 0.7, cy + size * 0.8);
    ctx.quadraticCurveTo(cx - size * 0.75, cy - size * 0.7, cx + size * 0.75, cy - size * 0.85);
    ctx.quadraticCurveTo(cx + size * 0.8, cy + size * 0.65, cx - size * 0.7, cy + size * 0.8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.55, cy + size * 0.65);
    ctx.quadraticCurveTo(cx, cy, cx + size * 0.55, cy - size * 0.65);
    ctx.stroke();
  } else { // star diamond
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx + size * 0.32, cy - size * 0.32);
    ctx.lineTo(cx + size, cy);
    ctx.lineTo(cx + size * 0.32, cy + size * 0.32);
    ctx.lineTo(cx, cy + size);
    ctx.lineTo(cx - size * 0.32, cy + size * 0.32);
    ctx.lineTo(cx - size, cy);
    ctx.lineTo(cx - size * 0.32, cy - size * 0.32);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function hashCode(s) {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

// A stylised creature portrait: body, ears/horns, eyes and suit markings,
// varied deterministically by card id so every creature looks its own.
export function creaturePortrait(ctx, card, x, y, w, h) {
  const suit = SUITS[card.suit];
  const seed = hashCode(card.id);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, suit.dark);
  grad.addColorStop(1, '#0b1c22');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  // backdrop rays / bubbles / leaves / stars by suit
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 9; i += 1) {
    const px = x + ((seed >> (i % 8)) % 97) / 97 * w + (i * 37) % Math.max(10, w - 20);
    const py = y + ((i * 53 + seed) % Math.max(10, h - 12));
    suitGlyph(ctx, card.suit, px % (x + w), py, 4 + (i % 3) * 2, suit.pale);
  }
  ctx.globalAlpha = 1;
  const cx = x + w / 2;
  const cy = y + h * 0.58;
  const r = Math.min(w, h) * 0.34;
  // ears / horns / fins
  ctx.fillStyle = suit.color;
  const ear = seed % 3;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    if (ear === 0) { // pointed ears
      ctx.moveTo(cx + dir * r * 0.55, cy - r * 0.7);
      ctx.lineTo(cx + dir * r * 1.05, cy - r * 1.45);
      ctx.lineTo(cx + dir * r * 0.95, cy - r * 0.25);
    } else if (ear === 1) { // curved horns
      ctx.moveTo(cx + dir * r * 0.6, cy - r * 0.75);
      ctx.quadraticCurveTo(cx + dir * r * 1.5, cy - r * 1.2, cx + dir * r * 1.25, cy - r * 0.1);
      ctx.quadraticCurveTo(cx + dir * r * 0.95, cy - r * 0.55, cx + dir * r * 0.75, cy - r * 0.35);
    } else { // fins / wings
      ctx.moveTo(cx + dir * r * 0.7, cy - r * 0.2);
      ctx.quadraticCurveTo(cx + dir * r * 1.7, cy - r * 0.9, cx + dir * r * 1.55, cy + r * 0.55);
      ctx.quadraticCurveTo(cx + dir * r * 1.0, cy + r * 0.35, cx + dir * r * 0.7, cy + r * 0.45);
    }
    ctx.closePath(); ctx.fill();
  }
  // body / head
  const bodyGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.2, cx, cy, r * 1.25);
  bodyGrad.addColorStop(0, suit.pale);
  bodyGrad.addColorStop(0.55, suit.color);
  bodyGrad.addColorStop(1, suit.dark);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.92, r * 1.02, 0, 0, Math.PI * 2);
  ctx.fill();
  // belly marking
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.45, r * 0.45, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  suitGlyph(ctx, card.suit, cx, cy + r * 0.42, r * 0.3, suit.dark);
  // eyes
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(cx + dir * r * 0.36, cy - r * 0.28, r * 0.17, r * 0.21, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14202a';
    ctx.beginPath(); ctx.ellipse(cx + dir * r * 0.36, cy - r * 0.24, r * 0.085, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx + dir * r * 0.33, cy - r * 0.32, r * 0.035, 0, Math.PI * 2); ctx.fill();
  }
  suitGlyph(ctx, card.suit, cx, cy - r * 1.18, r * 0.34, suit.pale);
  // mouth: fangs for ember/star, gentle curve otherwise
  ctx.strokeStyle = 'rgba(10,20,26,0.8)';
  ctx.lineWidth = Math.max(1.5, r * 0.06);
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.02, r * 0.3, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  if (card.suit === 'ember' || card.suit === 'star') {
    ctx.fillStyle = '#ffffff';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * r * 0.22 - r * 0.06, cy + r * 0.16);
      ctx.lineTo(cx + dir * r * 0.22 + r * 0.06, cy + r * 0.16);
      ctx.lineTo(cx + dir * r * 0.22, cy + r * 0.36);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

export function spellPortrait(ctx, card, x, y, w, h) {
  const suit = SUITS[card.suit];
  const grad = ctx.createRadialGradient(x + w / 2, y + h / 2, 6, x + w / 2, y + h / 2, w * 0.75);
  grad.addColorStop(0, suit.color);
  grad.addColorStop(1, suit.dark);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + w / 2 + Math.cos(a) * w * 0.2, y + h / 2 + Math.sin(a) * h * 0.2);
    ctx.lineTo(x + w / 2 + Math.cos(a) * w * 0.42, y + h / 2 + Math.sin(a) * h * 0.42);
    ctx.stroke();
  }
  suitGlyph(ctx, card.suit, x + w / 2, y + h / 2, Math.min(w, h) * 0.3, '#ffffff');
  ctx.restore();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export function drawCardBack(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#173a4d');
  grad.addColorStop(0.5, '#0d2735');
  grad.addColorStop(1, '#173a4d');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, w * 0.09);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#d9a521';
  ctx.lineWidth = 2;
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, w * 0.07);
  ctx.stroke();
  const cx = x + w / 2;
  const cy = y + h / 2;
  suitGlyph(ctx, 'star', cx, cy, w * 0.2, '#d9a521');
  suitGlyph(ctx, 'ember', cx, cy - h * 0.3, w * 0.09, '#e4572e');
  suitGlyph(ctx, 'tide', cx, cy + h * 0.3, w * 0.09, '#2e86c9');
  suitGlyph(ctx, 'thorn', cx - w * 0.28, cy, w * 0.09, '#3f9e4d');
  suitGlyph(ctx, 'star', cx + w * 0.28, cy, w * 0.09, '#d9a521');
  ctx.restore();
}

// opts: {selected, playable, dim, exhausted, ready, small}
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  const def = card.def;
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.62;
  ctx.shadowColor = opts.selected ? 'rgba(255,210,90,0.9)' : 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = opts.selected ? 22 : 9;
  ctx.shadowOffsetY = 4;
  const face = ctx.createLinearGradient(x, y, x, y + h);
  face.addColorStop(0, '#fdf6e3');
  face.addColorStop(1, suit.pale);
  ctx.fillStyle = face;
  roundRect(ctx, x, y, w, h, w * 0.09);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = opts.selected ? '#ffd95e' : suit.dark;
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  roundRect(ctx, x, y, w, h, w * 0.09);
  ctx.stroke();
  // suit banner
  ctx.fillStyle = suit.color;
  roundRect(ctx, x + 3, y + 3, w - 6, h * 0.16, w * 0.07);
  ctx.fill();
  ctx.fillRect(x + 3, y + h * 0.1, w - 6, h * 0.06);
  // cost gem
  const gemR = w * 0.135;
  ctx.fillStyle = '#123f63';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + gemR + 2, y + gemR + 2, gemR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${gemR * 1.25}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(card.cost), x + gemR + 2, y + gemR + 3);
  // name
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  const nameX = x + gemR * 2 + 6;
  let nameSize = Math.max(11, w * 0.105);
  ctx.font = `800 ${nameSize}px Georgia, serif`;
  while (ctx.measureText(def.name).width > w - gemR * 2 - w * 0.19 && nameSize > 8) {
    nameSize -= 0.5;
    ctx.font = `800 ${nameSize}px Georgia, serif`;
  }
  ctx.fillText(def.name, nameX, y + h * 0.085);
  suitGlyph(ctx, card.suit, x + w - w * 0.11, y + h * 0.08, w * 0.07, '#ffffff');
  // art window
  const artY = y + h * 0.175;
  const artH = h * (opts.small ? 0.46 : 0.4);
  ctx.save();
  roundRect(ctx, x + 6, artY, w - 12, artH, 6);
  ctx.clip();
  if (card.kind === 'creature') creaturePortrait(ctx, card, x + 6, artY, w - 12, artH);
  else spellPortrait(ctx, card, x + 6, artY, w - 12, artH);
  ctx.restore();
  ctx.strokeStyle = suit.dark;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x + 6, artY, w - 12, artH, 6);
  ctx.stroke();
  // type line
  ctx.fillStyle = suit.dark;
  ctx.font = `700 ${Math.max(9, w * 0.082)}px Georgia, serif`;
  ctx.textAlign = 'center';
  const typeText = card.kind === 'creature'
    ? `${suit.name} creature${card.kw.length ? ' · ' + card.kw.map((k) => KEYWORD_LABEL[k]).join(' ') : ''}`
    : `${suit.name} spell`;
  ctx.fillText(typeText, x + w / 2, artY + artH + h * 0.055);
  // rules text
  if (!opts.small) {
    ctx.fillStyle = '#26313a';
    ctx.font = `${Math.max(10, w * 0.088)}px Georgia, serif`;
    const lines = wrapText(ctx, def.text, w - 16);
    lines.forEach((line, i) => ctx.fillText(line, x + w / 2, artY + artH + h * 0.125 + i * h * 0.075));
  }
  // attack / health badges
  if (card.kind === 'creature') {
    const badgeR = w * 0.14;
    const by = y + h - badgeR - 3;
    ctx.fillStyle = '#b3391f';
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + badgeR + 3, by, badgeR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${badgeR * 1.2}px Georgia, serif`;
    ctx.fillText(String(card.atk), x + badgeR + 3, by + 1);
    const hurt = card.hp < card.maxHp;
    ctx.fillStyle = hurt ? '#8c1d1d' : '#1f6b35';
    ctx.beginPath(); ctx.arc(x + w - badgeR - 3, by, badgeR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = hurt ? '#ffd7d7' : '#ffffff';
    ctx.fillText(String(card.hp), x + w - badgeR - 3, by + 1);
  }
  if (opts.exhausted) {
    ctx.fillStyle = 'rgba(10,20,28,0.45)';
    roundRect(ctx, x, y, w, h, w * 0.09);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${w * 0.11}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('RESTING', x + w / 2, y + h * 0.52);
  }
  if (opts.ready) {
    ctx.strokeStyle = '#7ee787';
    ctx.lineWidth = 3;
    roundRect(ctx, x - 2, y - 2, w + 4, h + 4, w * 0.1);
    ctx.stroke();
  }
  ctx.restore();
}
