// The ten ladder opponents: who they are, how well they play and which cards they start with.
export const RIVALS = [
  { name: 'Pim', mask: 'plain', color: '#8fc7a8', level: 1, style: 'random', start: [], line: 'First night on stage.' },
  { name: 'Dorrit', mask: 'cat', color: '#c9a2e8', level: 1, style: 'movement', start: ['light_feet'], line: 'Never where you left her.' },
  { name: 'Old Bram', mask: 'ram', color: '#c8b18a', level: 2, style: 'defence', start: [], line: 'Slow, wide and patient.' },
  { name: 'Vesper', mask: 'moon', color: '#9db7ff', level: 2, style: 'shots', start: ['corkscrew'], line: 'Her shots wander. They still arrive.' },
  { name: 'The Usher', mask: 'owl', color: '#7fd1c7', level: 3, style: 'defence', start: [], line: 'Hands your shots straight back.' },
  { name: 'Marrow', mask: 'bone', color: '#e6e0d2', level: 3, style: 'shots', start: ['slow_burn'], line: 'Leaves you smouldering.' },
  { name: 'Fennel', mask: 'fox', color: '#ffb36b', level: 4, style: 'combos', start: [], line: 'Plans two cards ahead.' },
  { name: 'Baroness Quill', mask: 'bird', color: '#f09ac0', level: 4, style: 'combos', start: ['rubber_rounds'], line: 'Every wall works for her.' },
  { name: 'Jester Null', mask: 'jester', color: '#b6e36c', level: 5, style: 'arena', start: [], line: 'Changes the stage under your feet.' },
  { name: 'The Director', mask: 'crown', color: '#5ec8ff', level: 5, style: 'combos', start: ['quick_wrist'], line: 'Wrote the ending already.' },
];
export const BOT_LOOK = ['plain', 'cat', 'moon', 'fox', 'crown'];
