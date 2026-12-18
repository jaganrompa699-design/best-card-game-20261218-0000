// The four suits of Tide & Thorn. Colour AND shape tell them apart, so a
// card reads at thumbnail size and for colour-blind players alike.
export const SUITS = {
  ember: { name: 'Ember', glyph: 'triangle', color: '#e4572e', dark: '#7c2410', pale: '#ffd9c4', motto: 'Burn first.' },
  tide: { name: 'Tide', glyph: 'droplet', color: '#2e86c9', dark: '#123f63', pale: '#cfe9fb', motto: 'Flow around.' },
  thorn: { name: 'Thorn', glyph: 'leaf', color: '#3f9e4d', dark: '#17451f', pale: '#d7f2d2', motto: 'Root and hold.' },
  star: { name: 'Star', glyph: 'diamond', color: '#d9a521', dark: '#6b4d08', pale: '#fbeec2', motto: 'See further.' },
};

// kind: 'creature' | 'spell'. kw: guard | swift | drain | venom.
// effect names are resolved by the engine: bolt, wave, mend, bark, omen, siphon.
export const CARDS = [
  { id: 'cinder-imp', name: 'Cinder Imp', suit: 'ember', cost: 1, kind: 'creature', atk: 2, hp: 1, kw: ['swift'], text: 'Swift. Ready at once.' },
  { id: 'ash-hound', name: 'Ash Hound', suit: 'ember', cost: 2, kind: 'creature', atk: 3, hp: 2, kw: [], text: 'It smells fear.' },
  { id: 'ember-knight', name: 'Ember Knight', suit: 'ember', cost: 4, kind: 'creature', atk: 4, hp: 4, kw: ['guard'], text: 'Guard. Must be attacked first.' },
  { id: 'pyre-drake', name: 'Pyre Drake', suit: 'ember', cost: 6, kind: 'creature', atk: 6, hp: 5, kw: [], onPlay: 'spark', text: 'Arrival: 2 damage to a foe.' },
  { id: 'spark-bolt', name: 'Spark Bolt', suit: 'ember', cost: 2, kind: 'spell', effect: 'bolt', amount: 3, target: 'any', text: 'Deal 3 damage to any target.' },
  { id: 'wildfire', name: 'Wildfire', suit: 'ember', cost: 4, kind: 'spell', effect: 'wave', amount: 2, target: 'none', text: '2 damage to all enemy creatures (or the Keeper if none).' },

  { id: 'tide-sprite', name: 'Tide Sprite', suit: 'tide', cost: 1, kind: 'creature', atk: 1, hp: 2, kw: [], onPlay: 'draw', text: 'Arrival: draw a card.' },
  { id: 'reef-turtle', name: 'Reef Turtle', suit: 'tide', cost: 3, kind: 'creature', atk: 2, hp: 5, kw: ['guard'], text: 'Guard. A living wall.' },
  { id: 'storm-serpent', name: 'Storm Serpent', suit: 'tide', cost: 5, kind: 'creature', atk: 5, hp: 5, kw: ['swift'], text: 'Swift. Strikes from the deep.' },
  { id: 'moon-jelly', name: 'Moon Jelly', suit: 'tide', cost: 2, kind: 'creature', atk: 2, hp: 3, kw: ['drain'], text: 'Drain. Its damage heals you.' },
  { id: 'riptide', name: 'Riptide', suit: 'tide', cost: 3, kind: 'spell', effect: 'wave', amount: 2, target: 'none', text: '2 damage to all enemy creatures (or the Keeper if none).' },
  { id: 'deep-mend', name: 'Deep Mend', suit: 'tide', cost: 2, kind: 'spell', effect: 'mend', amount: 5, target: 'none', text: 'Restore 5 life. Draw a card.' },

  { id: 'thorn-sprout', name: 'Thorn Sprout', suit: 'thorn', cost: 1, kind: 'creature', atk: 1, hp: 3, kw: ['guard'], text: 'Guard. Small, stubborn.' },
  { id: 'briar-wolf', name: 'Briar Wolf', suit: 'thorn', cost: 3, kind: 'creature', atk: 4, hp: 3, kw: [], text: 'The forest hunts back.' },
  { id: 'elder-oak', name: 'Elder Oak', suit: 'thorn', cost: 6, kind: 'creature', atk: 4, hp: 8, kw: ['guard'], text: 'Guard. Older than the duel.' },
  { id: 'venom-fern', name: 'Venom Fern', suit: 'thorn', cost: 2, kind: 'creature', atk: 1, hp: 2, kw: ['venom'], text: 'Venom. Destroys what it wounds.' },
  { id: 'barkskin', name: 'Barkskin', suit: 'thorn', cost: 1, kind: 'spell', effect: 'bark', amount: 3, target: 'ally', text: 'Give a creature +0/+3 and Guard.' },
  { id: 'overgrowth', name: 'Overgrowth', suit: 'thorn', cost: 3, kind: 'spell', effect: 'mend', amount: 4, target: 'none', text: 'Restore 4 life. Draw a card.' },

  { id: 'star-moth', name: 'Star Moth', suit: 'star', cost: 2, kind: 'creature', atk: 2, hp: 2, kw: ['swift'], text: 'Swift. Drawn to bright duels.' },
  { id: 'oracle-owl', name: 'Oracle Owl', suit: 'star', cost: 3, kind: 'creature', atk: 2, hp: 4, kw: [], onPlay: 'draw', text: 'Arrival: draw a card.' },
  { id: 'comet-rider', name: 'Comet Rider', suit: 'star', cost: 5, kind: 'creature', atk: 6, hp: 4, kw: ['swift'], text: 'Swift. Here, then gone.' },
  { id: 'dusk-vampire', name: 'Dusk Vampire', suit: 'star', cost: 4, kind: 'creature', atk: 3, hp: 4, kw: ['drain'], text: 'Drain. Its damage heals you.' },
  { id: 'star-omen', name: 'Star Omen', suit: 'star', cost: 2, kind: 'spell', effect: 'omen', amount: 2, target: 'none', text: 'Draw 2 cards. Gain 1 energy.' },
  { id: 'siphon', name: 'Siphon', suit: 'star', cost: 3, kind: 'spell', effect: 'siphon', amount: 3, target: 'any', text: 'Deal 3 damage. Restore 3 life.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// One shared 30-card recipe for both duelists: fair, readable, and every
// suit appears at least six times, so suit chains are a plan, not an accident.
// Verified by simulation: a greedy player wins about half its duels against
// the middle difficulty, and every simulated duel reaches a winner.
export const DECK_RECIPE = [
  'cinder-imp', 'cinder-imp', 'ash-hound', 'ash-hound', 'ember-knight', 'pyre-drake', 'spark-bolt', 'wildfire',
  'tide-sprite', 'tide-sprite', 'reef-turtle', 'storm-serpent', 'moon-jelly', 'riptide', 'deep-mend',
  'thorn-sprout', 'thorn-sprout', 'briar-wolf', 'elder-oak', 'venom-fern', 'barkskin', 'overgrowth',
  'star-moth', 'star-moth', 'oracle-owl', 'comet-rider', 'dusk-vampire', 'star-omen', 'siphon', 'spark-bolt',
];

export const KEYWORD_LABEL = {
  guard: 'GUARD', swift: 'SWIFT', drain: 'DRAIN', venom: 'VENOM',
};
