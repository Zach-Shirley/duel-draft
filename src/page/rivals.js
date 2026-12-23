// The ten ladder opponents: who they are, how well they play and which cards they start with.
export const RIVALS = [
  { name: 'Pim', mask: 'plain', color: '#8fc7a8', level: 0, target: 3, style: 'random', start: [], line: 'First night on stage.' },
  { name: 'Dorrit', mask: 'cat', color: '#c9a2e8', level: 0, target: 3, style: 'movement', start: ['light_feet'], line: 'Never where you left her.' },
  { name: 'Old Bram', mask: 'ram', color: '#c8b18a', level: 1, style: 'defence', start: [], line: 'Slow, wide and patient.' },
  { name: 'Vesper', mask: 'moon', color: '#9db7ff', level: 1, style: 'shots', start: ['corkscrew'], line: 'Her shots wander. They still arrive.' },
  { name: 'The Usher', mask: 'owl', color: '#7fd1c7', level: 2, style: 'defence', start: [], line: 'Hands your shots straight back.' },
  { name: 'Marrow', mask: 'bone', color: '#e6e0d2', level: 2, style: 'defence', start: ['slow_burn'], line: 'Leaves you smouldering.' },
  { name: 'Fennel', mask: 'fox', color: '#ffb36b', level: 3, style: 'combos', start: [], line: 'Plans two cards ahead.' },
  { name: 'Baroness Quill', mask: 'bird', color: '#f09ac0', level: 4, style: 'combos', start: ['rubber_rounds'], line: 'Every wall works for her.' },
  { name: 'Jester Null', mask: 'jester', color: '#b6e36c', level: 4, style: 'arena', start: [], line: 'Changes the stage under your feet.' },
  { name: 'The Director', mask: 'crown', color: '#5ec8ff', level: 5, style: 'combos', start: [], line: 'Wrote the ending already.' },
];
export const BOT_LOOK = ['ram', 'plain', 'cat', 'moon', 'fox', 'crown'];
