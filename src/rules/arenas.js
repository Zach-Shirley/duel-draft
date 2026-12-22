// Arena shapes. World is 1280 x 720. Falling off the bottom costs health and drops you in from the top.
// Solid: {x,y,w,h}. thin: one-way board, shots pass through. hp: breakable.
// move: {dx,dy,period,phase} slides back and forth; turn: {r,period,phase} rides a circle.
export const W = 1280, H = 720;
const s = (x, y, w, h, o = {}) => ({ x, y, w, h, ...o });
const thin = (x, y, w, o = {}) => ({ x, y, w, h: 14, thin: true, ...o });
const mirror = list => list.concat(list.map(r => {
  const m = { ...r, x: W - r.x - r.w };
  if (r.move) m.move = { ...r.move, dx: -(r.move.dx || 0) };
  return m;
}));

export const ARENAS = [
  { id: 'main_stage', name: 'Main Stage', note: 'Open floor with two balconies.',
    solids: [s(170, 580, 940, 60), ...mirror([thin(250, 430, 190)]), thin(540, 310, 200)], spawns: [[290, 540], [990, 540]] },
  { id: 'catwalks', name: 'Catwalks', note: 'Thin boards all the way up. Shots pass through them.',
    solids: [s(440, 610, 400, 50), ...mirror([thin(110, 560, 230), thin(300, 440, 200), thin(90, 320, 210)]), thin(520, 320, 240), thin(560, 190, 160)], spawns: [[200, 520], [1080, 520]] },
  { id: 'lifts', name: 'Lifts', note: 'Two lifts rise and fall in opposite directions.',
    solids: [...mirror([s(70, 560, 260, 60)]), s(400, 470, 130, 26, { move: { dy: -170, period: 6, phase: 0 } }), s(750, 470, 130, 26, { move: { dy: -170, period: 6, phase: 0.5 } }), s(590, 380, 100, 190), ...mirror([thin(120, 390, 150)])], spawns: [[190, 520], [1090, 520]] },
  { id: 'prop_room', name: 'Prop Room', note: 'Stacked crates you can shoot apart.',
    solids: [s(120, 600, 1040, 60), ...mirror([s(420, 540, 60, 60, { hp: 55 }), s(420, 480, 60, 60, { hp: 55 }), s(420, 420, 60, 60, { hp: 55 }), thin(170, 440, 160)]), s(580, 540, 60, 60, { hp: 55 }), s(640, 540, 60, 60, { hp: 55 }), thin(530, 320, 220)], spawns: [[230, 560], [1050, 560]] },
  { id: 'trolley', name: 'Trolley', note: 'A sliding trolley is the only way across.',
    solids: [...mirror([s(60, 540, 290, 70), s(60, 380, 60, 160), thin(210, 380, 150)]), s(420, 540, 180, 30, { move: { dx: 260, period: 5.5, phase: 0 } }), thin(550, 300, 180)], spawns: [[230, 500], [1050, 500]] },
  { id: 'the_well', name: 'The Well', note: 'Tall walls to climb and jump between.',
    solids: [s(200, 620, 880, 50), ...mirror([s(330, 330, 44, 180), s(90, 200, 44, 300)]), s(618, 400, 44, 130), thin(540, 230, 200)], spawns: [[260, 580], [1020, 580]] },
  { id: 'rope_bridge', name: 'Broken Bridge', note: 'The middle breaks away plank by plank.',
    solids: [...mirror([s(40, 520, 260, 90), thin(130, 360, 160)]), ...Array.from({ length: 8 }, (_, i) => s(304 + i * 84, 534, 80, 22, { hp: 42 })), thin(530, 370, 220)], spawns: [[180, 480], [1100, 480]] },
  { id: 'royal_boxes', name: 'Royal Boxes', note: 'High seats on both sides, a low pit in the middle.',
    solids: [...mirror([s(0, 360, 230, 40), s(230, 500, 120, 40), thin(60, 200, 150)]), s(400, 630, 480, 40), s(590, 470, 100, 26)], spawns: [[130, 320], [1150, 320]] },
  { id: 'carousel', name: 'Carousel', note: 'Four platforms ride a slow circle.',
    solids: [...[0, 1, 2, 3].map(i => s(575, 365, 130, 22, { turn: { r: 185, period: 11, phase: i / 4 } })), ...mirror([s(80, 560, 220, 50)]), s(600, 350, 80, 80)], spawns: [[190, 520], [1090, 520]] },
  { id: 'backstage', name: 'Backstage', note: 'A heavy wall splits the stage. Go over or under.',
    solids: [s(120, 620, 1040, 50), s(610, 250, 60, 250), ...mirror([thin(400, 470, 150), thin(200, 340, 170), s(120, 500, 40, 120)])], spawns: [[250, 580], [1030, 580]] },
  { id: 'furnace', name: 'Furnace', note: 'The glowing floor burns and throws you up.',
    solids: [s(420, 640, 440, 40, { hot: true }), ...mirror([s(140, 560, 220, 60), thin(330, 430, 140)]), s(560, 480, 160, 24), thin(540, 310, 200)], spawns: [[240, 520], [1040, 520]] },
  { id: 'crows_nest', name: "Crow's Nest", note: 'A stepped tower. Everyone wants the top.',
    solids: [s(300, 600, 680, 60), s(420, 500, 440, 100), s(530, 400, 220, 100), ...mirror([thin(100, 480, 150), thin(200, 330, 150)]), thin(570, 260, 140)], spawns: [[350, 560], [930, 560]] },
  { id: 'fly_loft', name: 'Fly Loft', note: 'A heavy weight drops through the middle.',
    solids: [...mirror([s(100, 590, 400, 60), thin(150, 440, 180), thin(330, 310, 150)]), s(570, 120, 140, 90, { move: { dy: 400, period: 7, phase: 0 } })], spawns: [[210, 550], [1070, 550]] },
  { id: 'staircase', name: 'Grand Staircase', note: 'High ground on one side. Sides swap every round.',
    solids: [s(90, 620, 260, 60), s(350, 560, 190, 120), s(540, 490, 190, 190), s(730, 420, 190, 260), s(920, 350, 260, 330), thin(180, 420, 220), thin(430, 290, 190), thin(110, 270, 150)], spawns: [[220, 580], [1050, 310]], lopsided: true },
];
export const ARENA = Object.fromEntries(ARENAS.map(a => [a.id, a]));
