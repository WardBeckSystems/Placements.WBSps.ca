#!/usr/bin/env node
/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * conference-rooms.mjs: the meeting rooms of PLACES ▸ WORKPLACES (user, 2026-12-31: "for places I would like to add
 * conference rooms. Single Double Medium Large then a board room with a big table").
 *
 * Function: writes Places/<KEY>/places.<key>.json and puts them in index.json, after OFFICE:
 *   the conference rooms SINGLE (one person at a desk), DOUBLE (two, face to face), MEDIUM (eight) and LARGE (sixteen),
 *   and BOARDROOM (twenty-two at one table of 12 metres, a gooseneck microphone for each two seats)
 * Each room is drawn in metres with the listener in its middle; the screen is on the far wall.
 *
 * Reads:   the intercom of a file that is there already (it stays)
 * Writes:  Places/<KEY>/places.<key>.json, index.json (places.order)
 * Status:  in use; then tools/intercom-shows.mjs --keep and the XTM's (Ward-Beck XTM console) tools/check-places.mjs
 * Rerun:   when a room changes
 * Needs:   node 18+
 * Usage:   node tools/conference-rooms.mjs [--dry-run]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const DRY_RUN = process.argv.includes('--dry-run');
const MICROPHONES = {
  boundary: ['Boundary', 'half-cardioid'], gooseneck: ['Gooseneck condenser', 'cardioid'], ceiling: ['Small-diaphragm condenser', 'cardioid'],
  lavalier: ['Radio lavalier', 'omni'], room: ['Ambience condenser', 'cardioid'], line: ['Line in (DI)', '—'], call: ['Line in (radio / comms)', '—'],
};
const roundHundredths = (value) => Math.round(value * 100) / 100, roundThousandths = (value) => Math.round(value * 1000) / 1000;

/** `count` places along a table of `length` metres, the far one first. */
const along = (count, length) => Array.from({ length: count }, (_, place) => roundHundredths(length * (0.5 - (place + 0.5) / count)));
const chair = (across, ahead, height) => ({ t: 'box', at: [roundHundredths(across), roundHundredths(ahead)], size: [0.5, 0.5], h: height, fill: '@seat', stroke: '@edge' });

/** The floor of a room: carpet, far wall with its screen, door, the table and a chair at each seat. Sizes are [across, ahead] in metres. */
function floorOf({ size: [width, depth], table: [tableWidth, tableLength], screen, chairs, label }) {
  // Why: the map is as large for a small room as for a hall, and a desk of true height would hide its room
  const drawnHeight = (metres) => roundHundredths(metres * Math.min(1, depth / 9));
  return [
    { t: 'rect', at: [0, 0], size: [width, depth], fill: '#8d9298', stroke: '@edge' },
    { t: 'wall', pts: [[-width / 2, depth / 2], [width / 2, depth / 2]], h: drawnHeight(2.7), fill: '#c9c4ba', stroke: '@edge' },
    { t: 'box', at: [0, roundHundredths(depth / 2 - 0.1)], size: [screen, 0.1], h: drawnHeight(1 + screen * 0.3), fill: '#1b1d20', stroke: '@edge' },
    { t: 'line', pts: [[width / 2, roundHundredths(-depth / 2 + 0.2)], [width / 2, roundHundredths(-depth / 2 + 1.1)]], stroke: '#e8c23a' },
    { t: 'box', at: [0, 0], size: [tableWidth, tableLength], h: drawnHeight(0.75), fill: '#4a3426', top: '#6b4a34', stroke: '@edge' },
    ...chairs.map(([across, ahead]) => chair(across, ahead, drawnHeight(0.45))),
    { t: 'text', at: [0, roundHundredths(-depth / 2 - 0.35 * Math.sqrt(depth / 3))], s: label, size: roundHundredths(depth * 0.05) },
  ];
}
/** The chairs at both long sides of a table, and at its ends. */
const bothSides = (seats, [tableWidth, tableLength], ends = 0) => [...[-1, 1].flatMap((side) => along(seats, tableLength).map((ahead) => [side * (tableWidth / 2 + 0.4), ahead])),
  ...[1, -1].slice(0, ends).map((end) => [0, end * (tableLength / 2 + 0.4)])];

const BOARD_TABLE = [2.4, 12], BOARD_SEATS = along(5, 12);
/** The rooms. A microphone is [name, kind, across, ahead], in metres from the middle of the room. */
const ROOMS = [
  {
    key: 'confsingle', name: 'CONF SINGLE', room: [0.02, 0.12], size: [2, 2.4], table: [1.4, 0.7], screen: 0.9, chairs: [[0, -0.65]], label: 'SINGLE',
    what: 'a conference room for one: a desk, a screen with its camera and a treated wall, for a call with the far end; the listener in the middle of the room',
    microphones: [['TALKER', 'lavalier', 0, -0.6], ['DESK', 'boundary', 0, 0.12], ['GOOSENCK', 'gooseneck', -0.3, -0.2], ['CEILING', 'ceiling', 0.3, -0.4],
      ['FAR L', 'call', -0.45, 1.05], ['FAR R', 'call', 0.45, 1.05], ['LAPTOP', 'line', 0.4, 0.05], ['PHONE', 'line', -0.55, 0.1],
      ['SCREEN', 'line', 0, 1.1], ['KEYS', 'boundary', 0.1, -0.2], ['CHAIR', 'boundary', 0, -0.95], ['DOOR', 'room', 0.85, -0.6],
      ['VENT', 'room', -0.8, 0.6], ['HALLWAY', 'room', 0.95, -0.2], ['WALL L', 'room', -0.9, 0], ['WALL R', 'room', 0.9, 0.4]],
  },
  {
    key: 'confdouble', name: 'CONF DOUBLE', room: [0.03, 0.15], size: [2.8, 3.2], table: [0.9, 1.2], screen: 1.1, chairs: [[-0.85, 0], [0.85, 0]], label: 'DOUBLE',
    what: 'a conference room for two, face to face over a small table, with a screen at its end; the listener between them',
    microphones: [['LEFT', 'lavalier', -0.85, 0], ['RIGHT', 'lavalier', 0.85, 0], ['TABLE L', 'boundary', -0.3, 0], ['TABLE R', 'boundary', 0.3, 0],
      ['CEILNG L', 'ceiling', -0.6, 0.4], ['CEILNG R', 'ceiling', 0.6, 0.4], ['FAR L', 'call', -0.55, 1.4], ['FAR R', 'call', 0.55, 1.4],
      ['SCREEN', 'line', 0, 1.45], ['LAPTOP L', 'line', -0.3, 0.35], ['LAPTOP R', 'line', 0.3, 0.35], ['PHONE', 'line', 0, -0.45],
      ['DOOR', 'room', 1.1, -1], ['VENT', 'room', -1.1, 0.9], ['HALLWAY', 'room', 0.4, -1.45], ['ROOM', 'room', -0.8, -1.1]],
  },
  {
    key: 'confmedium', name: 'CONF MEDIUM', room: [0.06, 0.22], size: [4.8, 6.4], table: [1.4, 3.4], screen: 1.8, chairs: bothSides(4, [1.4, 3.4]), label: 'MEDIUM',
    what: 'a conference room for eight: four on each side of the table, boundary microphones along it, a ceiling array and a screen on the far wall; the listener in the middle of the table',
    microphones: [...along(4, 3.4).map((ahead, seat) => [`LEFT ${seat + 1}`, 'boundary', -1.1, ahead]), ...along(4, 3.4).map((ahead, seat) => [`RIGHT ${seat + 1}`, 'boundary', 1.1, ahead]),
      ['CEILNG F', 'ceiling', 0, 1], ['CEILNG N', 'ceiling', 0, -1], ['FAR L', 'call', -1, 2.9], ['FAR R', 'call', 1, 2.9],
      ['SCREEN', 'line', 0, 3], ['LAPTOP', 'line', 0, -1.6], ['DOOR', 'room', 2, -2.2], ['ROOM', 'room', -2, -2]],
  },
  {
    key: 'conflarge', name: 'CONF LARGE', room: [0.1, 0.3], size: [6.4, 10], table: [1.8, 6.6], screen: 2.6, chairs: bothSides(8, [1.8, 6.6]), label: 'LARGE',
    what: 'a conference room for sixteen: eight on each side of the table with a boundary microphone for each two, a presenter at the screen and ceiling arrays; the listener in the middle of the table',
    microphones: [...along(4, 6.6).map((ahead, pair) => [`LEFT ${pair + 1}`, 'boundary', -1.3, ahead]), ...along(4, 6.6).map((ahead, pair) => [`RIGHT ${pair + 1}`, 'boundary', 1.3, ahead]),
      ['PRESENT', 'lavalier', -2, 3.9], ['CEILNG F', 'ceiling', 0, 1.8], ['CEILNG N', 'ceiling', 0, -1.8], ['FAR L', 'call', -1.2, 4.7],
      ['FAR R', 'call', 1.2, 4.7], ['LAPTOP', 'line', 0, 3], ['DOOR', 'room', 2.6, -3.6], ['ROOM', 'room', -2.4, -3.4]],
  },
  {
    key: 'boardroom', name: 'BOARDROOM', room: [0.1, 0.35], size: [8.4, 17], table: BOARD_TABLE, screen: 4, chairs: bothSides(10, BOARD_TABLE, 2), label: 'BOARDROOM',
    what: 'a boardroom: one big table of 12 metres for twenty-two, the chair at its far end under the screen, a gooseneck microphone for each two seats and ceiling arrays; the listener in the middle of the table',
    microphones: [['CHAIR', 'gooseneck', 0, 6.4], ...BOARD_SEATS.map((ahead, pair) => [`LEFT ${pair + 1}`, 'gooseneck', -1.6, ahead]), ...BOARD_SEATS.map((ahead, pair) => [`RIGHT ${pair + 1}`, 'gooseneck', 1.6, ahead]),
      ['FOOT', 'gooseneck', 0, -6.4], ['CEILNG F', 'ceiling', 0, 3], ['CEILNG N', 'ceiling', 0, -3], ['FAR END', 'call', 0, 8.1], ['DOOR', 'room', 3.2, -6]],
  },
];

const index = JSON.parse(readFileSync('index.json', 'utf8')), keys = ROOMS.map((room) => room.key);
for (const { microphones, ...room } of ROOMS) {
  if (microphones.length !== 16) throw new Error(`${room.key}: ${microphones.length} microphones (16)`);
  // the drawn circle goes a little past the walls
  const half = room.size.map((length) => roundHundredths(length * 0.56));
  const patch = microphones.map(([name, kind, across, ahead], place) => ({ ch: place + 1, name, mic: MICROPHONES[kind][0], pattern: MICROPHONES[kind][1], x: roundThousandths(across / half[0]), y: roundThousandths(ahead / half[1]) }));
  const folder = `Places/${room.key.toUpperCase()}`, file = `${folder}/places.${room.key}.json`;
  let kept = {};
  try { kept = { intercom: JSON.parse(readFileSync(file, 'utf8')).intercom }; } catch { /* a new room: tools/intercom-shows.mjs gives it its intercom */ }
  const place = { key: room.key, name: room.name, rack: 'places', col: 'WORKPLACES', what: room.what, half, room: room.room, hall: true, patch, floor: floorOf(room), ...kept };
  if (!DRY_RUN) { mkdirSync(folder, { recursive: true }); writeFileSync(file, `${JSON.stringify(place, null, 1)}\n`); }
}
index.places.order = index.places.order.filter((placeKey) => !keys.includes(placeKey));
index.places.order.splice(index.places.order.indexOf('office') + 1, 0, ...keys);
if (!DRY_RUN) writeFileSync('index.json', `${JSON.stringify(index, null, 1)}\n`);
console.log(`${keys.length} rooms${DRY_RUN ? ' (dry run)' : ''}: ${keys.join(' ')}`);
