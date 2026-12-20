#!/usr/bin/env node
/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * productions.mjs: PLACES for production formats (user, 2026-12-12: the fashion runway, the cooking competition and the
 * game show "add these"; "add election night: city, use Toronto as the example, provincial use Ontario as a starting
 * point, then national, use Canada and all the major capitals").
 *
 * Function: writes Places/<KEY>/places.<key>.json and puts them in index.json:
 *   BROADCAST   RUNWAY (no microphones on the models: catwalk-edge boundaries, the photo pit's shotguns, isolated music stems,
 *               the show caller), COOKING (a lavalier on every cook into an automixer, bench sound effects, roaming booms, the
 *               judges), GAME SHOW (podium goosenecks with backup lavaliers, the audience arrays, the wheel's contact microphone,
 *               triggered buzzers and stings, the standards judge)
 *   ELECTION    ELECTION CITY (Toronto), ELECTION ONT (Ontario), ELECTION CAN (Canada: Ottawa and every provincial
 *               and territorial capital): the election desk at the listener, the remotes where they really are
 *
 * The election maps are real places: latitude and longitude round the middle of the election's places (the desk, the
 * listener, stands there), distance drawn on a square root (bearing kept, the near spread out and the far drawn in) so
 * Hamilton and Iqaluit both fit one circle.
 *
 * Reads:   nothing (the places are here)
 * Writes:  Places/<KEY>/places.<key>.json, index.json (places.columns, places.order)
 * Status:  in use; then tools/intercom-shows.mjs and the XTM's (Ward-Beck XTM console) tools/check-places.mjs
 * Rerun:   when one of these changes
 * Needs:   node 18+
 * Usage:   node tools/productions.mjs [--dry-run]
 * Related: tools/intercom-shows.mjs (ELECTION: the decision desk, results data, the map wall, eight remotes)
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const DRY = process.argv.includes('--dry-run');
const roundThousandths = (value) => Math.round(value * 1000) / 1000;
const MICROPHONE = {
  S: ['Shotgun', 'super-cardioid'], A: ['Ambience condenser', 'cardioid'], B: ['Boundary', 'half-cardioid'],
  L: ['Radio lavalier', 'omni'], R: ['Line in (radio / comms)', '—'], I: ['Line in (DI)', '—'], G: ['Gooseneck condenser', 'cardioid'],
  V: ['Vocal dynamic', 'cardioid'], C: ['Large-diaphragm condenser', 'cardioid'], H: ['Handheld reporter', 'omni'],
};
const row = (channel, [name, microphone, across, ahead]) => ({ ch: channel, name, mic: MICROPHONE[microphone][0], pattern: MICROPHONE[microphone][1], x: roundThousandths(across), y: roundThousandths(ahead) });

// ── the studio formats (metres; x across, y ahead) ──
const STUDIO = [
  {
    key: 'runway', name: 'RUNWAY', col: 'BROADCAST', half: [22, 22], room: [0.25, 0.5],
    what: 'a fashion runway: house music at 95-105 dB on the risers, no mics on the models, heel clicks off the catwalk edge, shutters in the photo pit; the listener in the photo pit at the foot of the runway',
    marks: [['EDGE L1', 'B', -0.12, -0.4], ['EDGE R1', 'B', 0.12, -0.4], ['EDGE L2', 'B', -0.12, 0.0], ['EDGE R2', 'B', 0.12, 0.0],
      ['EDGE L3', 'B', -0.12, 0.4], ['EDGE R3', 'B', 0.12, 0.4], ['PIT L', 'S', -0.2, -0.72], ['PIT R', 'S', 0.2, -0.72],
      ['FRONT L', 'A', -0.42, -0.2], ['FRONT R', 'A', 0.42, -0.2], ['DESIGNER', 'L', -0.3, 0.86], ['STYLIST', 'L', 0.3, 0.86],
      ['CALLER', 'R', 0.0, 0.92], ['MUSIC L', 'I', -0.62, 0.55], ['MUSIC R', 'I', 0.62, 0.55], ['BACKSTG', 'A', 0.0, 0.78]],
    floor: (half) => [
      { t: 'rect', at: [0, 0], size: [half[0] * 2.05, half[1] * 2.05], fill: '#14151a' },
      { t: 'box', at: [0, -0.02 * half[1]], size: [0.18 * half[0], 1.3 * half[1]], h: 0.8, fill: '#e9e6df', top: '#f4f2ec', stroke: '@edge' },
      ...[-1, 1].flatMap((side) => [0, 1, 2].map((riser) => ({ t: 'box', at: [side * (0.3 + riser * 0.12) * half[0], 0], size: [0.1 * half[0], 1.1 * half[1]], h: 0.4 + riser * 0.4, fill: '@seat', stroke: '@edge' }))),
      { t: 'box', at: [0, -0.75 * half[1]], size: [0.5 * half[0], 0.08 * half[1]], h: 0.5, fill: '#2a2d33', stroke: '@edge' },
      { t: 'wall', pts: [[-0.5 * half[0], 0.7 * half[1]], [0.5 * half[0], 0.7 * half[1]]], h: 6, fill: '#202227', stroke: '@edge' },
      { t: 'text', at: [0, -0.86 * half[1]], s: 'PHOTO PIT', size: 1.4 }, { t: 'text', at: [0, 0.8 * half[1]], s: 'BACKSTAGE', size: 1.4 },
      { t: 'text', at: [0, 0.3 * half[1]], s: 'RUNWAY', size: 1.2, fill: '#55585e', y: 0.85 },
    ],
  },
  {
    key: 'cooking', name: 'COOKING', col: 'BROADCAST', half: [28, 28], room: [0.35, 0.6],
    what: 'a cooking competition on a stainless-steel soundstage: range hoods, sizzle and knives, a lav on every cook into the automixer, booms roaming the aisles, judges walking with IFB; the listener at the judges\' table',
    marks: [['COOK 1', 'L', -0.6, 0.6], ['COOK 2', 'L', -0.2, 0.6], ['COOK 3', 'L', 0.2, 0.6], ['COOK 4', 'L', 0.6, 0.6],
      ['COOK 5', 'L', -0.6, 0.2], ['COOK 6', 'L', -0.2, 0.2], ['COOK 7', 'L', 0.2, 0.2], ['COOK 8', 'L', 0.6, 0.2],
      ['BENCH 1', 'B', -0.4, 0.42], ['BENCH 2', 'B', 0.4, 0.42], ['JUDGE 1', 'L', -0.15, -0.45], ['JUDGE 2', 'L', 0.15, -0.45],
      ['BOOM 1', 'S', -0.4, 0.0], ['BOOM 2', 'S', 0.4, 0.0], ['PANTRY', 'A', 0.85, -0.3], ['HOST', 'L', 0.0, -0.2]],
    extra: Array.from({ length: 8 }, (_, cookIndex) => ({ name: `COOK ${cookIndex + 9}`, role: 'Contestant', x: -0.6 + (cookIndex % 4) * 0.4, y: cookIndex < 4 ? -0.05 : -0.2 })),
    floor: (half) => [
      { t: 'rect', at: [0, 0], size: [half[0] * 2.05, half[1] * 2.05], fill: '#2c2f34' },
      ...[0.6, 0.2].flatMap((ahead) => [-0.6, -0.2, 0.2, 0.6].map((across) => ({ t: 'box', at: [across * half[0], (ahead + 0.08) * half[1]], size: [0.3 * half[0], 0.08 * half[1]], h: 0.9, fill: '#c9ced4', top: '#dfe3e7', stroke: '@edge' }))),
      ...[-0.6, -0.2, 0.2, 0.6].map((across) => ({ t: 'box', at: [across * half[0], 0.82 * half[1]], size: [0.3 * half[0], 0.05 * half[1]], h: 2.6, fill: '#9aa0a8', stroke: '@edge', y: 1.6 })),
      { t: 'box', at: [0, -0.55 * half[1]], size: [0.5 * half[0], 0.08 * half[1]], h: 0.9, fill: '#5a3a22', stroke: '@edge' },
      { t: 'box', at: [0.85 * half[0], -0.3 * half[1]], size: [0.12 * half[0], 0.4 * half[1]], h: 2.4, fill: '@board', stroke: '@edge' },
      { t: 'text', at: [0, -0.68 * half[1]], s: 'JUDGES', size: 1.4 }, { t: 'text', at: [0.85 * half[0], -0.55 * half[1]], s: 'PANTRY', size: 1.4 },
    ],
  },
  {
    key: 'gameshow', name: 'GAME SHOW', col: 'BROADCAST', half: [16, 16], room: [0.2, 0.45],
    what: 'a game show: the host on a handheld, three contestant podiums on goosenecks with backup lavs, an audience on bleachers, the wheel\'s clapper, buzzers and stings fired from the sampler, the zone mix-minus keeping the PA off the podiums; the listener at the host\'s mark',
    marks: [['HOST', 'V', 0.0, 0.0], ['POD 1', 'G', -0.45, 0.45], ['POD 2', 'G', 0.0, 0.52], ['POD 3', 'G', 0.45, 0.45],
      ['LAV 1', 'L', -0.52, 0.38], ['LAV 2', 'L', -0.07, 0.6], ['LAV 3', 'L', 0.52, 0.38], ['AUD L', 'S', -0.5, -0.55],
      ['AUD C', 'S', 0.0, -0.65], ['AUD R', 'S', 0.5, -0.55], ['WHEEL', 'B', 0.4, 0.05], ['BUZZERS', 'I', -0.75, 0.2],
      ['STINGS', 'I', -0.75, 0.0], ['ANNOUNCE', 'C', 0.8, 0.3], ['BOARD', 'I', 0.0, 0.85], ['JUDGE', 'R', 0.8, -0.2]],
    floor: (half) => [
      { t: 'rect', at: [0, 0], size: [half[0] * 2.05, half[1] * 2.05], fill: '#1b1f3a' },
      { t: 'circle', at: [0, 0.1 * half[1]], r: 0.7 * half[0], rz: 0.6 * half[1], fill: '#2a2f6a', stroke: '#e8c23a' },
      ...[-0.45, 0, 0.45].map((across) => ({ t: 'box', at: [across * half[0], (across ? 0.5 : 0.57) * half[1]], size: [0.16 * half[0], 0.08 * half[1]], h: 1.1, fill: '#c8362e', top: '#e8c23a', stroke: '@edge' })),
      { t: 'circle', at: [0.4 * half[0], 0.12 * half[1]], r: 0.12 * half[0], fill: '#e8862a', stroke: '#f4f4f4', y: 0.9 },
      { t: 'wall', pts: [[-0.6 * half[0], 0.9 * half[1]], [0.6 * half[0], 0.9 * half[1]]], h: 4, fill: '#24306e', stroke: '#e8c23a' },
      ...[0, 1, 2].map((bleacherRow) => ({ t: 'box', at: [0, (-0.6 - bleacherRow * 0.1) * half[1]], size: [1.3 * half[0], 0.1 * half[1]], h: 0.4 + bleacherRow * 0.4, fill: '@seat', stroke: '@edge' })),
      { t: 'text', at: [0, 0.95 * half[1]], s: 'GAME BOARD', size: 1, y: 4.2 }, { t: 'text', at: [0, -0.95 * half[1]], s: 'AUDIENCE', size: 1 },
    ],
  },
];

// ── election night: the map round the studio in Toronto ──
/** the map's middle: the middle of the election's places (set per election below) */
let STUDIO_LATITUDE_LONGITUDE = [43.6447, -79.3876];
/** (latitude, longitude) → pan (across, ahead): bearing kept, distance on a square root of `reach` metres */
function pan([latitude, longitude], reach) {
  const radiansPerDegree = Math.PI / 180, EARTH_RADIUS = 6371000;
  const east = (longitude - STUDIO_LATITUDE_LONGITUDE[1]) * radiansPerDegree * EARTH_RADIUS * Math.cos(((latitude + STUDIO_LATITUDE_LONGITUDE[0]) / 2) * radiansPerDegree), north = (latitude - STUDIO_LATITUDE_LONGITUDE[0]) * radiansPerDegree * EARTH_RADIUS;
  const distance = Math.hypot(east, north);
  if (!distance) return [0, 0];
  const radius = Math.min(1, Math.sqrt(distance / reach)) * 0.94;
  return [roundThousandths((east / distance) * radius), roundThousandths((north / distance) * radius)];
}
const DESK = (seatCount) => [['ANCHOR', 'L', -0.06, -0.14], ['ANALYST1', 'L', 0.06, -0.14], ['ANALYST2', 'L', 0.18, -0.14], ['RESULTS', 'I', -0.18, -0.14]].slice(0, seatCount);
/** a coast or lake as a polygon of (latitude, longitude), drawn on the same map */
const shape = (coordinates, reach, half, fill, stroke) => ({ t: 'poly', pts: coordinates.map((coordinate) => pan(coordinate, reach)).map(([across, ahead]) => [roundThousandths(across * half), roundThousandths(ahead * half)]), fill, ...(stroke ? { stroke } : {}) });
const label = (coordinate, text, reach, half, size) => { const [across, ahead] = pan(coordinate, reach); return { t: 'text', at: [roundThousandths(across * half), roundThousandths((ahead - 0.05) * half)], s: text, size }; };

const LAKE_ONTARIO = [[43.62, -79.62], [43.63, -79.47], [43.635, -79.38], [43.66, -79.28], [43.72, -79.18], [43.78, -79.08], [43.85, -78.8], [43.9, -78.4], [43.95, -77.6], [44.05, -76.9], [44.2, -76.4], [43.6, -76.2], [43.3, -77.5], [43.25, -78.6], [43.2, -79.2], [43.25, -79.75], [43.4, -79.75]];
const LAKE_ERIE = [[42.9, -79.0], [42.6, -80.2], [42.55, -81.2], [42.25, -82.4], [41.7, -83.4], [41.4, -82.6], [41.6, -81.3], [42.2, -79.9], [42.8, -78.9]];
const LAKE_HURON = [[43.0, -82.4], [43.6, -81.7], [44.5, -81.4], [45.3, -81.6], [45.9, -80.5], [46.2, -81.6], [46.1, -83.8], [45.2, -83.4], [44.3, -83.3], [43.6, -83.6], [43.0, -82.5]];
const LAKE_SUPERIOR = [[46.5, -84.6], [47.0, -84.8], [47.8, -85.3], [48.7, -86.5], [48.4, -89.2], [47.6, -91.0], [46.7, -92.1], [46.6, -90.4], [46.6, -87.4], [46.5, -84.6]];
const HUDSON = [[51.3, -80.5], [54.0, -82.0], [55.3, -85.0], [57.0, -88.5], [58.8, -94.2], [61.0, -94.5], [63.5, -90.5], [62.6, -80.0], [60.0, -77.5], [55.3, -77.5], [52.5, -79.0]];
const ATLANTIC = [[60.0, -64.0], [55.0, -59.0], [52.0, -55.5], [47.6, -52.6], [46.6, -53.0], [47.0, -60.0], [45.0, -61.0], [43.5, -65.7], [44.5, -66.5], [40.0, -66.0], [40.0, -50.0], [62.0, -50.0]];
const PACIFIC = [[48.3, -123.0], [48.5, -124.8], [50.8, -128.4], [54.2, -133.0], [57.0, -136.5], [59.5, -140.0], [60.0, -146.0], [45.0, -146.0], [45.0, -124.5]];
const BAFFIN = [[73.5, -80.0], [70.0, -68.0], [66.5, -61.5], [63.7, -65.0], [62.0, -66.0], [64.0, -72.0], [66.5, -73.5], [69.0, -78.0], [72.0, -86.0]];

const ELECTION = [
  {
    key: 'electcity', name: 'ELECTION CTY', reach: 30000,
    what: 'municipal election night in Toronto: the election desk in the broadcast centre downtown, city hall\'s results, the mayoral candidates\' headquarters and reporters across the city, each a remote where it really is',
    places: [['CITY HAL', 'R', [43.6534, -79.3841]], ['HQ A', 'R', [43.6629, -79.4302]], ['HQ A CRD', 'A', [43.668, -79.442]], ['HQ B', 'R', [43.6766, -79.3510]],
      ['HQ B CRD', 'A', [43.684, -79.338]], ['HQ C', 'R', [43.7615, -79.4111]], ['ETOBICOK', 'H', [43.6205, -79.5132]], ['N YORK', 'H', [43.7700, -79.4130]],
      ['SCARBORO', 'H', [43.7764, -79.2318]], ['E YORK', 'H', [43.6910, -79.3277]], ['POLLS', 'S', [43.7000, -79.4800]], ['ISLAND', 'A', [43.6230, -79.3750]]],
    floor: (half, reach) => [shape([[43.6, -79.66], [43.6, -78.9], [43.3, -78.9], [43.3, -79.66]].concat(), reach, half, '#21557a'),
      shape(LAKE_ONTARIO.slice(0, 7), reach, half, '#21557a'), shape([[43.58, -79.64], [43.86, -79.64], [43.86, -79.12], [43.75, -79.12], [43.68, -79.2], [43.63, -79.38], [43.6, -79.55]], reach, half, '#3a4a3a', '#7c8a7a'),
      label([43.6534, -79.3841], 'CITY HALL', reach, half, half * 0.03), label([43.77, -79.41], 'NORTH YORK', reach, half, half * 0.03),
      label([43.776, -79.23], 'SCARBOROUGH', reach, half, half * 0.03), label([43.62, -79.51], 'ETOBICOKE', reach, half, half * 0.03),
      label([43.55, -79.38], 'LAKE ONTARIO', reach, half, half * 0.035)],
  },
  {
    key: 'electprov', name: 'ELECTION ONT', reach: 1100000,
    what: 'provincial election night in Ontario: the election desk in Toronto, the legislature at Queen\'s Park, the party headquarters, and the remotes in the cities across the province where they really are (the map round the middle of the places, distance on a square root)',
    places: [['QUEENSPK', 'R', [43.6623, -79.3916]], ['HQ A', 'R', [43.70, -79.52]], ['HQ B', 'R', [43.80, -79.25]], ['HQ C', 'R', [43.59, -79.65]],
      ['OTTAWA', 'H', [45.4215, -75.6972]], ['HAMILTON', 'H', [43.2557, -79.8711]], ['LONDON', 'H', [42.9849, -81.2453]], ['WINDSOR', 'H', [42.3149, -83.0364]],
      ['SUDBURY', 'H', [46.4917, -80.9930]], ['THUNDER', 'H', [48.3809, -89.2477]], ['KINGSTON', 'H', [44.2312, -76.4860]], ['KITCHENR', 'H', [43.4516, -80.4925]]],
    floor: (half, reach) => [shape(LAKE_ONTARIO, reach, half, '#21557a'), shape(LAKE_ERIE, reach, half, '#21557a'), shape(LAKE_HURON, reach, half, '#21557a'),
      shape(LAKE_SUPERIOR, reach, half, '#21557a'), shape(HUDSON, reach, half, '#21557a'),
      label([48.38, -89.25], 'THUNDER BAY', reach, half, half * 0.03), label([45.42, -75.7], 'OTTAWA', reach, half, half * 0.03),
      label([46.49, -80.99], 'SUDBURY', reach, half, half * 0.03), label([43.25, -77.8], 'LAKE ONTARIO', reach, half, half * 0.025)],
  },
  {
    key: 'electnat', name: 'ELECTION CAN', reach: 4300000,
    what: 'federal election night in Canada: the national desk in Toronto, Parliament Hill in Ottawa, and a remote in every provincial and territorial capital where it really is (the map round the middle of the places, distance on a square root)',
    desk: 2,
    places: [['OTTAWA', 'R', [45.4236, -75.7009]], ['TORONTO', 'H', [43.6629, -79.3957]], ['QUEBEC', 'H', [46.8139, -71.2080]], ['VICTORIA', 'H', [48.4284, -123.3656]],
      ['EDMONTON', 'H', [53.5461, -113.4938]], ['REGINA', 'H', [50.4452, -104.6189]], ['WINNIPEG', 'H', [49.8951, -97.1384]], ['FREDERIC', 'H', [45.9636, -66.6431]],
      ['HALIFAX', 'H', [44.6488, -63.5752]], ['CHARLOTT', 'H', [46.2382, -63.1311]], ['ST JOHNS', 'H', [47.5615, -52.7126]], ['WHITEHRS', 'H', [60.7212, -135.0568]],
      ['YELLOWKN', 'H', [62.4540, -114.3718]], ['IQALUIT', 'H', [63.7467, -68.5170]]],
    floor: (half, reach) => [shape(HUDSON, reach, half, '#21557a'), shape(ATLANTIC, reach, half, '#21557a'), shape(PACIFIC, reach, half, '#21557a'),
      shape(BAFFIN, reach, half, '#21557a'), shape(LAKE_SUPERIOR, reach, half, '#21557a'), shape(LAKE_HURON, reach, half, '#21557a'),
      label([45.42, -75.7], 'PARLIAMENT HILL', reach, half, half * 0.025), label([58.5, -86.0], 'HUDSON BAY', reach, half, half * 0.03)],
  },
];

const files = [];
for (const studio of STUDIO) {
  const patch = studio.marks.map((mark, markIndex) => row(markIndex + 1, mark));
  (studio.extra ?? []).forEach((extra, extraIndex) => patch.push({ ch: 17 + extraIndex, name: extra.name, role: extra.role, at: 'FIELD OF PLAY', mic: 'Radio lavalier', pattern: 'omni', x: roundThousandths(extra.x), y: roundThousandths(extra.y + 0.07), to: 'CONSOLE' }));
  files.push({ key: studio.key, name: studio.name, rack: 'places', col: studio.col, what: studio.what, half: studio.half, room: studio.room, near: 0, late: false, patch, floor: studio.floor(studio.half) });
}
for (const election of ELECTION) {
  // the map round the middle of its places, as far as the farthest (the desk, the listener, in that middle)
  const coordinates = election.places.map((place) => place[2]);
  STUDIO_LATITUDE_LONGITUDE = [coordinates.reduce((total, coordinate) => total + coordinate[0], 0) / coordinates.length, coordinates.reduce((total, coordinate) => total + coordinate[1], 0) / coordinates.length];
  const radiansPerDegree = Math.PI / 180;
  election.reach = 1.08 * Math.max(...coordinates.map(([latitude, longitude]) => 6371000 * Math.hypot((longitude - STUDIO_LATITUDE_LONGITUDE[1]) * radiansPerDegree * Math.cos(((latitude + STUDIO_LATITUDE_LONGITUDE[0]) / 2) * radiansPerDegree), (latitude - STUDIO_LATITUDE_LONGITUDE[0]) * radiansPerDegree)));
  const half = election.reach * 1.0;
  const marks = [...DESK(election.desk ?? 4), ...election.places.map(([markName, microphone, coordinate]) => [markName, microphone, ...pan(coordinate, election.reach)])];
  if (marks.length !== 16) throw new Error(`${election.key}: ${marks.length} marks`);
  // marks that land on one another (a remote beside the studio) pushed apart, a little
  for (let markIndex = 0; markIndex < marks.length; markIndex++) for (let otherIndex = 0; otherIndex < markIndex; otherIndex++) {
    const deltaAcross = marks[markIndex][2] - marks[otherIndex][2], deltaAhead = marks[markIndex][3] - marks[otherIndex][3], distance = Math.hypot(deltaAcross, deltaAhead);
    if (distance < 0.065) { const push = (0.065 - distance) / (distance || 1); marks[markIndex][2] += (deltaAcross || 0.01) * push; marks[markIndex][3] += (deltaAhead || 0.01) * push; }
  }
  const patch = marks.map((mark, markIndex) => row(markIndex + 1, mark));
  files.push({ key: election.key, name: election.name, rack: 'places', col: 'ELECTION', what: election.what, half: [half, half], late: false,
    patch, floor: [{ t: 'rect', at: [0, 0], size: [half * 2.05, half * 2.05], fill: '#3a4a3a' }, ...election.floor(half, election.reach),
      { t: 'box', at: [0, -0.14 * half], size: [0.42 * half, 0.04 * half], h: half * 0.004, fill: '@board', stroke: '#e8c23a' },
      { t: 'text', at: [0, -0.2 * half], s: 'ELECTION DESK', size: half * 0.025 }] });
}

const index = JSON.parse(readFileSync('index.json', 'utf8'));
if (!index.places.columns.includes('ELECTION')) index.places.columns.splice(index.places.columns.indexOf('BROADCAST') + 1, 0, 'ELECTION');
const keys = files.map((file) => file.key);
index.places.order = index.places.order.filter((placeKey) => !keys.includes(placeKey));
index.places.order.splice(index.places.order.indexOf('obtruck') + 1, 0, ...keys);
for (const file of files) {
  let keep;
  try { keep = JSON.parse(readFileSync(`Places/${file.key.toUpperCase()}/places.${file.key}.json`, 'utf8')).intercom; } catch { /* new */ }
  if (!DRY) mkdirSync(`Places/${file.key.toUpperCase()}`, { recursive: true }), writeFileSync(`Places/${file.key.toUpperCase()}/places.${file.key}.json`, JSON.stringify(keep ? { ...file, intercom: keep } : file, null, 1) + '\n');
}
if (!DRY) writeFileSync('index.json', JSON.stringify(index, null, 1) + '\n');
console.log(`${files.length} places${DRY ? ' (dry run)' : ''}: ${keys.join(' ')}`);
