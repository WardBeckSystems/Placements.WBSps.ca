#!/usr/bin/env node
/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * productions.mjs: PLACES for production formats (user, 2026-12-12: the fashion runway, the cooking competition and the
 * game show "add these"; "add election night: city, use Toronto as the example, provincial use Ontario as a starting
 * point, then national, use Canada and all the major capitals").
 *
 * Function: writes Places/<KEY>/places.<key>.json and puts them in index.json:
 *   BROADCAST   RUNWAY (no mics on the models: catwalk-edge boundaries, the photo pit's shotguns, ISO music stems,
 *               the show caller), COOKING (a lav on every cook into an automixer, bench SFX, roaming booms, the
 *               judges), GAME SHOW (podium goosenecks with backup lavs, the audience arrays, the wheel's contact mic,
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
 * Status:  in use; then tools/intercom-shows.mjs and the XTM's tools/check-places.mjs
 * Rerun:   when one of these changes
 * Needs:   node 18+
 * Usage:   node tools/productions.mjs [--dry-run]
 * Related: tools/intercom-shows.mjs (ELECTION: the decision desk, results data, the map wall, eight remotes)
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const DRY = process.argv.includes('--dry-run');
const r3 = (v) => Math.round(v * 1000) / 1000;
const MIC = {
  S: ['Shotgun', 'super-cardioid'], A: ['Ambience condenser', 'cardioid'], B: ['Boundary', 'half-cardioid'],
  L: ['Radio lavalier', 'omni'], R: ['Line in (radio / comms)', '—'], I: ['Line in (DI)', '—'], G: ['Gooseneck condenser', 'cardioid'],
  V: ['Vocal dynamic', 'cardioid'], C: ['Large-diaphragm condenser', 'cardioid'], H: ['Handheld reporter', 'omni'],
};
const row = (ch, [name, m, x, y]) => ({ ch, name, mic: MIC[m][0], pattern: MIC[m][1], x: r3(x), y: r3(y) });

// ── the studio formats (metres; x across, y ahead) ──
const STUDIO = [
  {
    key: 'runway', name: 'RUNWAY', col: 'BROADCAST', half: [22, 22], room: [0.25, 0.5],
    what: 'a fashion runway: house music at 95-105 dB on the risers, no mics on the models, heel clicks off the catwalk edge, shutters in the photo pit; the listener in the photo pit at the foot of the runway',
    marks: [['EDGE L1', 'B', -0.12, -0.4], ['EDGE R1', 'B', 0.12, -0.4], ['EDGE L2', 'B', -0.12, 0.0], ['EDGE R2', 'B', 0.12, 0.0],
      ['EDGE L3', 'B', -0.12, 0.4], ['EDGE R3', 'B', 0.12, 0.4], ['PIT L', 'S', -0.2, -0.72], ['PIT R', 'S', 0.2, -0.72],
      ['FRONT L', 'A', -0.42, -0.2], ['FRONT R', 'A', 0.42, -0.2], ['DESIGNER', 'L', -0.3, 0.86], ['STYLIST', 'L', 0.3, 0.86],
      ['CALLER', 'R', 0.0, 0.92], ['MUSIC L', 'I', -0.62, 0.55], ['MUSIC R', 'I', 0.62, 0.55], ['BACKSTG', 'A', 0.0, 0.78]],
    floor: (h) => [
      { t: 'rect', at: [0, 0], size: [h[0] * 2.05, h[1] * 2.05], fill: '#14151a' },
      { t: 'box', at: [0, -0.02 * h[1]], size: [0.18 * h[0], 1.3 * h[1]], h: 0.8, fill: '#e9e6df', top: '#f4f2ec', stroke: '@edge' },
      ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => ({ t: 'box', at: [s * (0.3 + i * 0.12) * h[0], 0], size: [0.1 * h[0], 1.1 * h[1]], h: 0.4 + i * 0.4, fill: '@seat', stroke: '@edge' }))),
      { t: 'box', at: [0, -0.75 * h[1]], size: [0.5 * h[0], 0.08 * h[1]], h: 0.5, fill: '#2a2d33', stroke: '@edge' },
      { t: 'wall', pts: [[-0.5 * h[0], 0.7 * h[1]], [0.5 * h[0], 0.7 * h[1]]], h: 6, fill: '#202227', stroke: '@edge' },
      { t: 'text', at: [0, -0.86 * h[1]], s: 'PHOTO PIT', size: 1.4 }, { t: 'text', at: [0, 0.8 * h[1]], s: 'BACKSTAGE', size: 1.4 },
      { t: 'text', at: [0, 0.3 * h[1]], s: 'RUNWAY', size: 1.2, fill: '#55585e', y: 0.85 },
    ],
  },
  {
    key: 'cooking', name: 'COOKING', col: 'BROADCAST', half: [28, 28], room: [0.35, 0.6],
    what: 'a cooking competition on a stainless-steel soundstage: range hoods, sizzle and knives, a lav on every cook into the automixer, booms roaming the aisles, judges walking with IFB; the listener at the judges\' table',
    marks: [['COOK 1', 'L', -0.6, 0.6], ['COOK 2', 'L', -0.2, 0.6], ['COOK 3', 'L', 0.2, 0.6], ['COOK 4', 'L', 0.6, 0.6],
      ['COOK 5', 'L', -0.6, 0.2], ['COOK 6', 'L', -0.2, 0.2], ['COOK 7', 'L', 0.2, 0.2], ['COOK 8', 'L', 0.6, 0.2],
      ['BENCH 1', 'B', -0.4, 0.42], ['BENCH 2', 'B', 0.4, 0.42], ['JUDGE 1', 'L', -0.15, -0.45], ['JUDGE 2', 'L', 0.15, -0.45],
      ['BOOM 1', 'S', -0.4, 0.0], ['BOOM 2', 'S', 0.4, 0.0], ['PANTRY', 'A', 0.85, -0.3], ['HOST', 'L', 0.0, -0.2]],
    extra: Array.from({ length: 8 }, (_, i) => ({ name: `COOK ${i + 9}`, role: 'Contestant', x: -0.6 + (i % 4) * 0.4, y: i < 4 ? -0.05 : -0.2 })),
    floor: (h) => [
      { t: 'rect', at: [0, 0], size: [h[0] * 2.05, h[1] * 2.05], fill: '#2c2f34' },
      ...[0.6, 0.2].flatMap((y) => [-0.6, -0.2, 0.2, 0.6].map((x) => ({ t: 'box', at: [x * h[0], (y + 0.08) * h[1]], size: [0.3 * h[0], 0.08 * h[1]], h: 0.9, fill: '#c9ced4', top: '#dfe3e7', stroke: '@edge' }))),
      ...[-0.6, -0.2, 0.2, 0.6].map((x) => ({ t: 'box', at: [x * h[0], 0.82 * h[1]], size: [0.3 * h[0], 0.05 * h[1]], h: 2.6, fill: '#9aa0a8', stroke: '@edge', y: 1.6 })),
      { t: 'box', at: [0, -0.55 * h[1]], size: [0.5 * h[0], 0.08 * h[1]], h: 0.9, fill: '#5a3a22', stroke: '@edge' },
      { t: 'box', at: [0.85 * h[0], -0.3 * h[1]], size: [0.12 * h[0], 0.4 * h[1]], h: 2.4, fill: '@board', stroke: '@edge' },
      { t: 'text', at: [0, -0.68 * h[1]], s: 'JUDGES', size: 1.4 }, { t: 'text', at: [0.85 * h[0], -0.55 * h[1]], s: 'PANTRY', size: 1.4 },
    ],
  },
  {
    key: 'gameshow', name: 'GAME SHOW', col: 'BROADCAST', half: [16, 16], room: [0.2, 0.45],
    what: 'a game show: the host on a handheld, three contestant podiums on goosenecks with backup lavs, an audience on bleachers, the wheel\'s clapper, buzzers and stings fired from the sampler, the zone mix-minus keeping the PA off the podiums; the listener at the host\'s mark',
    marks: [['HOST', 'V', 0.0, 0.0], ['POD 1', 'G', -0.45, 0.45], ['POD 2', 'G', 0.0, 0.52], ['POD 3', 'G', 0.45, 0.45],
      ['LAV 1', 'L', -0.52, 0.38], ['LAV 2', 'L', -0.07, 0.6], ['LAV 3', 'L', 0.52, 0.38], ['AUD L', 'S', -0.5, -0.55],
      ['AUD C', 'S', 0.0, -0.65], ['AUD R', 'S', 0.5, -0.55], ['WHEEL', 'B', 0.4, 0.05], ['BUZZERS', 'I', -0.75, 0.2],
      ['STINGS', 'I', -0.75, 0.0], ['ANNOUNCE', 'C', 0.8, 0.3], ['BOARD', 'I', 0.0, 0.85], ['JUDGE', 'R', 0.8, -0.2]],
    floor: (h) => [
      { t: 'rect', at: [0, 0], size: [h[0] * 2.05, h[1] * 2.05], fill: '#1b1f3a' },
      { t: 'circle', at: [0, 0.1 * h[1]], r: 0.7 * h[0], rz: 0.6 * h[1], fill: '#2a2f6a', stroke: '#e8c23a' },
      ...[-0.45, 0, 0.45].map((x) => ({ t: 'box', at: [x * h[0], (x ? 0.5 : 0.57) * h[1]], size: [0.16 * h[0], 0.08 * h[1]], h: 1.1, fill: '#c8362e', top: '#e8c23a', stroke: '@edge' })),
      { t: 'circle', at: [0.4 * h[0], 0.12 * h[1]], r: 0.12 * h[0], fill: '#e8862a', stroke: '#f4f4f4', y: 0.9 },
      { t: 'wall', pts: [[-0.6 * h[0], 0.9 * h[1]], [0.6 * h[0], 0.9 * h[1]]], h: 4, fill: '#24306e', stroke: '#e8c23a' },
      ...[0, 1, 2].map((i) => ({ t: 'box', at: [0, (-0.6 - i * 0.1) * h[1]], size: [1.3 * h[0], 0.1 * h[1]], h: 0.4 + i * 0.4, fill: '@seat', stroke: '@edge' })),
      { t: 'text', at: [0, 0.95 * h[1]], s: 'GAME BOARD', size: 1, y: 4.2 }, { t: 'text', at: [0, -0.95 * h[1]], s: 'AUDIENCE', size: 1 },
    ],
  },
];

// ── election night: the map round the studio in Toronto ──
/** the map's middle: the middle of the election's places (set per election below) */
let STUDIO_LL = [43.6447, -79.3876];
/** (lat, lon) → pan (x, y): bearing kept, distance on a square root of `reach` metres */
function pan([lat, lon], reach) {
  const k = Math.PI / 180, R = 6371000;
  const e = (lon - STUDIO_LL[1]) * k * R * Math.cos(((lat + STUDIO_LL[0]) / 2) * k), n = (lat - STUDIO_LL[0]) * k * R;
  const d = Math.hypot(e, n);
  if (!d) return [0, 0];
  const r = Math.min(1, Math.sqrt(d / reach)) * 0.94;
  return [r3((e / d) * r), r3((n / d) * r)];
}
const DESK = (ln) => [['ANCHOR', 'L', -0.06, -0.14], ['ANALYST1', 'L', 0.06, -0.14], ['ANALYST2', 'L', 0.18, -0.14], ['RESULTS', 'I', -0.18, -0.14]].slice(0, ln);
/** a coast or lake as a polygon of (lat, lon), drawn on the same map */
const shape = (ll, reach, half, fill, stroke) => ({ t: 'poly', pts: ll.map((p) => pan(p, reach)).map(([x, y]) => [r3(x * half), r3(y * half)]), fill, ...(stroke ? { stroke } : {}) });
const label = (ll, s, reach, half, size) => { const [x, y] = pan(ll, reach); return { t: 'text', at: [r3(x * half), r3((y - 0.05) * half)], s, size }; };

const LAKE_ONT = [[43.62, -79.62], [43.63, -79.47], [43.635, -79.38], [43.66, -79.28], [43.72, -79.18], [43.78, -79.08], [43.85, -78.8], [43.9, -78.4], [43.95, -77.6], [44.05, -76.9], [44.2, -76.4], [43.6, -76.2], [43.3, -77.5], [43.25, -78.6], [43.2, -79.2], [43.25, -79.75], [43.4, -79.75]];
const LAKE_ERIE = [[42.9, -79.0], [42.6, -80.2], [42.55, -81.2], [42.25, -82.4], [41.7, -83.4], [41.4, -82.6], [41.6, -81.3], [42.2, -79.9], [42.8, -78.9]];
const LAKE_HURON = [[43.0, -82.4], [43.6, -81.7], [44.5, -81.4], [45.3, -81.6], [45.9, -80.5], [46.2, -81.6], [46.1, -83.8], [45.2, -83.4], [44.3, -83.3], [43.6, -83.6], [43.0, -82.5]];
const LAKE_SUP = [[46.5, -84.6], [47.0, -84.8], [47.8, -85.3], [48.7, -86.5], [48.4, -89.2], [47.6, -91.0], [46.7, -92.1], [46.6, -90.4], [46.6, -87.4], [46.5, -84.6]];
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
      shape(LAKE_ONT.slice(0, 7), reach, half, '#21557a'), shape([[43.58, -79.64], [43.86, -79.64], [43.86, -79.12], [43.75, -79.12], [43.68, -79.2], [43.63, -79.38], [43.6, -79.55]], reach, half, '#3a4a3a', '#7c8a7a'),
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
    floor: (half, reach) => [shape(LAKE_ONT, reach, half, '#21557a'), shape(LAKE_ERIE, reach, half, '#21557a'), shape(LAKE_HURON, reach, half, '#21557a'),
      shape(LAKE_SUP, reach, half, '#21557a'), shape(HUDSON, reach, half, '#21557a'),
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
      shape(BAFFIN, reach, half, '#21557a'), shape(LAKE_SUP, reach, half, '#21557a'), shape(LAKE_HURON, reach, half, '#21557a'),
      label([45.42, -75.7], 'PARLIAMENT HILL', reach, half, half * 0.025), label([58.5, -86.0], 'HUDSON BAY', reach, half, half * 0.03)],
  },
];

const files = [];
for (const s of STUDIO) {
  const patch = s.marks.map((m, i) => row(i + 1, m));
  (s.extra ?? []).forEach((e, i) => patch.push({ ch: 17 + i, name: e.name, role: e.role, at: 'FIELD OF PLAY', mic: 'Radio lavalier', pattern: 'omni', x: r3(e.x), y: r3(e.y + 0.07), to: 'CONSOLE' }));
  files.push({ key: s.key, name: s.name, rack: 'places', col: s.col, what: s.what, half: s.half, room: s.room, near: 0, late: false, patch, floor: s.floor(s.half) });
}
for (const e of ELECTION) {
  // the map round the middle of its places, as far as the farthest (the desk, the listener, in that middle)
  const lls = e.places.map((p) => p[2]);
  STUDIO_LL = [lls.reduce((a, p) => a + p[0], 0) / lls.length, lls.reduce((a, p) => a + p[1], 0) / lls.length];
  const k = Math.PI / 180;
  e.reach = 1.08 * Math.max(...lls.map(([la, lo]) => 6371000 * Math.hypot((lo - STUDIO_LL[1]) * k * Math.cos(((la + STUDIO_LL[0]) / 2) * k), (la - STUDIO_LL[0]) * k)));
  const half = e.reach * 1.0;
  const marks = [...DESK(e.desk ?? 4), ...e.places.map(([n, m, ll]) => [n, m, ...pan(ll, e.reach)])];
  if (marks.length !== 16) throw new Error(`${e.key}: ${marks.length} marks`);
  // marks that land on one another (a remote beside the studio) pushed apart, a little
  for (let i = 0; i < marks.length; i++) for (let j = 0; j < i; j++) {
    const dx = marks[i][2] - marks[j][2], dy = marks[i][3] - marks[j][3], d = Math.hypot(dx, dy);
    if (d < 0.065) { const k = (0.065 - d) / (d || 1); marks[i][2] += (dx || 0.01) * k; marks[i][3] += (dy || 0.01) * k; }
  }
  const patch = marks.map((m, i) => row(i + 1, m));
  files.push({ key: e.key, name: e.name, rack: 'places', col: 'ELECTION', what: e.what, half: [half, half], late: false,
    patch, floor: [{ t: 'rect', at: [0, 0], size: [half * 2.05, half * 2.05], fill: '#3a4a3a' }, ...e.floor(half, e.reach),
      { t: 'box', at: [0, -0.14 * half], size: [0.42 * half, 0.04 * half], h: half * 0.004, fill: '@board', stroke: '#e8c23a' },
      { t: 'text', at: [0, -0.2 * half], s: 'ELECTION DESK', size: half * 0.025 }] });
}

const ix = JSON.parse(readFileSync('index.json', 'utf8'));
if (!ix.places.columns.includes('ELECTION')) ix.places.columns.splice(ix.places.columns.indexOf('BROADCAST') + 1, 0, 'ELECTION');
const keys = files.map((f) => f.key);
ix.places.order = ix.places.order.filter((k) => !keys.includes(k));
ix.places.order.splice(ix.places.order.indexOf('obtruck') + 1, 0, ...keys);
for (const f of files) {
  let keep;
  try { keep = JSON.parse(readFileSync(`Places/${f.key.toUpperCase()}/places.${f.key}.json`, 'utf8')).intercom; } catch { /* new */ }
  if (!DRY) mkdirSync(`Places/${f.key.toUpperCase()}`, { recursive: true }), writeFileSync(`Places/${f.key.toUpperCase()}/places.${f.key}.json`, JSON.stringify(keep ? { ...f, intercom: keep } : f, null, 1) + '\n');
}
if (!DRY) writeFileSync('index.json', JSON.stringify(ix, null, 1) + '\n');
console.log(`${files.length} places${DRY ? ' (dry run)' : ''}: ${keys.join(' ')}`);
