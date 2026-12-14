#!/usr/bin/env node
/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * motorsports.mjs: the SPORTS rack's MOTORSPORT column (user, 2026-12-12: "what motor sports should be in this
 * comprehensive sports list", "explain the audio for each", "add each of these accordingly"): one placement a
 * motorsport, its patch list from how it is mic'd.
 *
 * Function: writes Places/<KEY>/sports.<key>.json for every motorsport below and puts MOTORSPORT and their keys in
 *           index.json. A field is a track topology (a road circuit, a street circuit, an oval, a stage, a drag strip,
 *           a water course, a stadium of dirt) drawn in metres, its sixteen marks on that track, then the talent and the
 *           competitors (FIELD OF PLAY: each car, bike or boat's team radio, rally's driver and co-driver intercom).
 *
 *   circuit   OPEN WHEEL, ENDURANCE, MOTO ROAD, KARTING, DRIFTING: kerb boundaries on the apexes, shotguns on the
 *             braking zones, a spaced pair over the grid, the pit wall and the pit box (the wheel guns), on-boards
 *   street    ELECTRIC, TIME ATTACK: the same between concrete walls (no exhaust: gearbox whine, tyre scrub, brakes)
 *   oval      STOCK CAR, SPEEDWAY: spaced pairs high on the catch fence for the pack's Doppler, wall boundaries for the
 *             pressure wave, the spotters' stand
 *   stage     RALLY, RALLYCROSS, HILLCLIMB, OFF-ROAD, SNOWCROSS, TRIAL: standalone recorders at the hairpins, splashes
 *             and jumps, relayed by the helicopter; the co-driver's pace notes off the helmet intercom
 *   strip     DRAG RACE: padded dynamics behind blast shields at the tree, along the quarter mile, the burnout box
 *   water     POWERBOAT, JET SKI: hydrophones and sealed shotguns on the turn buoys, the chase boat and helicopter
 *   dirt      MOTOCROSS, SUPERCROSS: parabolics following riders, the whoops and the triple, the start gate
 *
 * Reads:   nothing (the fields are here)
 * Writes:  Places/<KEY>/sports.<key>.json, index.json (sports.columns, sports.order)
 * Status:  in use; then run tools/intercom-shows.mjs (their MOTORSPORT shows) and the XTM's tools/check-places.mjs
 * Rerun:   when a motorsport is added or its patch changes
 * Needs:   node 18+
 * Usage:   node tools/motorsports.mjs [--dry-run]
 * Related: tools/intercom-shows.mjs (the MOTORSPORT show: race control, pit lane, spotters, team radio, helicopter)
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const DRY = process.argv.includes('--dry-run');
const r3 = (v) => Math.round(v * 1000) / 1000;

// ── the microphones (the catalogue's words, check-places.mjs MICS) ──
const MIC = {
  S: ['Shotgun', 'super-cardioid'], A: ['Ambience condenser', 'cardioid'], B: ['Boundary', 'half-cardioid'],
  P: ['Parabolic dish', 'narrow'], L: ['Radio lavalier', 'omni'], R: ['Line in (radio / comms)', '—'],
  D: ['Instrument dynamic', 'cardioid'], H: ['Hydrophone', 'omni'], M: ['Measurement condenser', 'omni'],
};

// ── the track: a polyline in pan units (x across, y ahead), a point a fraction along it, offset beside it ──
function along(pts, t, off = 0, closed = false) {
  const P = closed ? [...pts, pts[0]] : pts;
  const seg = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1]));
  let d = t * seg.reduce((a, b) => a + b, 0), i = 0;
  while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
  const [a, b] = [P[i], P[i + 1]], k = seg[i] ? d / seg[i] : 0;
  const nx = -(b[1] - a[1]) / (seg[i] || 1), ny = (b[0] - a[0]) / (seg[i] || 1);
  return [r3(a[0] + (b[0] - a[0]) * k + nx * off), r3(a[1] + (b[1] - a[1]) * k + ny * off)];
}

/** the topologies: the drawing (metres, half H) and sixteen mark places, then eight for the competitors */
const TOPO = {
  circuit: {
    pts: [[-0.72, -0.42], [0.55, -0.42], [0.78, -0.22], [0.72, 0.18], [0.38, 0.32], [0.12, 0.12], [-0.12, 0.48], [-0.48, 0.68], [-0.8, 0.38], [-0.82, -0.12]],
    closed: true, ts: [0.03, 0.11, 0.19, 0.26, 0.33, 0.4, 0.48, 0.56, 0.64, 0.72, 0.8, 0.9], off: 0.07,
    fixed: [[-0.15, -0.6], [0.15, -0.6], [-0.3, 0.12], [0.05, 0.86]],
  },
  oval: {
    ring: (i) => { const a = Math.PI * 2 * (i / 12) - Math.PI / 2; return [r3(Math.cos(a) * 0.86), r3(0.15 + Math.sin(a) * 0.5)]; },
    fixed: [[-0.32, -0.25], [0.32, -0.25], [0, 0.15], [0.5, 0.8]],
  },
  stage: {
    pts: [[-0.88, -0.5], [-0.5, -0.28], [-0.62, 0.08], [-0.22, 0.24], [0.08, 0.0], [0.42, 0.18], [0.28, 0.52], [0.66, 0.6], [0.86, 0.3]],
    closed: false, ts: [0.02, 0.1, 0.18, 0.26, 0.34, 0.42, 0.5, 0.58, 0.66, 0.75, 0.84, 0.95], off: 0.07,
    fixed: [[-0.22, -0.68], [0.22, -0.68], [0.55, -0.3], [-0.1, 0.88]],
  },
  strip: {
    marks: [[-0.14, -0.62], [0.14, -0.62], [-0.14, -0.45], [0.14, -0.45], [-0.14, -0.25], [0.14, -0.25], [-0.14, 0.0], [0.14, 0.0],
      [-0.14, 0.3], [0.14, 0.3], [-0.14, 0.6], [0.14, 0.6]],
    fixed: [[-0.3, -0.8], [0.3, -0.8], [0.42, -0.4], [-0.45, 0.05]],
  },
};
TOPO.street = TOPO.circuit;
TOPO.water = TOPO.oval;
TOPO.dirt = TOPO.stage;

function marksOf(topo) {
  const T = TOPO[topo];
  if (T.ring) return [...Array.from({ length: 12 }, (_, i) => T.ring(i)), ...T.fixed];
  if (T.marks) return [...T.marks, ...T.fixed];
  return [...T.ts.map((t) => along(T.pts, t, T.off, T.closed)), ...T.fixed];
}
/** where the competitors stand: on the track itself */
function racersOf(topo, n) {
  const T = TOPO[topo];
  if (T.ring) return Array.from({ length: n }, (_, i) => { const a = Math.PI * 2 * ((i + 0.5) / n) - Math.PI / 2; return [r3(Math.cos(a) * 0.68), r3(0.15 + Math.sin(a) * 0.36)]; });
  if (T.marks) return Array.from({ length: n }, (_, i) => [i % 2 ? 0.05 : -0.05, r3(-0.55 + Math.floor(i / 2) * 0.08)]);
  return Array.from({ length: n }, (_, i) => along(T.pts, 0.05 + (i / n) * 0.9, 0, T.closed));
}

// ── the drawing ──
const C = {
  grass: '#3d7a46', asphalt: '#3b3d42', kerb: '#d8433a', sand: '#c9a66b', gravel: '#9b8f7a', forest: '#2b4a32',
  rock: '#7c7f84', snow: '#e8eef3', water: '#2f6f9f', dirt: '#8a5a34', concrete: '#b8bcc2', white: '#f4f4f4',
};
const S = (h) => (p) => [r3(p[0] * h[0]), r3(p[1] * h[1])];
function floorOf(topo, h, look) {
  const sc = S(h), F = [];
  const ground = { circuit: C.grass, street: C.concrete, oval: C.grass, stage: C.forest, strip: C.grass, water: C.water, dirt: C.grass }[topo];
  F.push({ t: 'rect', at: [0, 0], size: [h[0] * 2.05, h[1] * 2.05], fill: look.ground ?? ground });
  const T = TOPO[topo];
  if (T.pts) {
    const pts = T.pts.map(sc), w = Math.max(h[0], h[1]) * (look.width ?? 0.05);
    F.push({ t: 'path', pts, width: w, fill: look.road ?? (topo === 'dirt' ? C.dirt : topo === 'stage' ? C.gravel : C.asphalt), close: T.closed });
    if (topo === 'street') F.push({ t: 'wall', pts: T.pts.map((p) => sc([p[0] * 1.08, p[1] * 1.08])), h: 1.2, fill: C.concrete, stroke: '@edge' });
    if (topo === 'circuit') F.push({ t: 'line', pts, stroke: C.kerb, w: 1, close: T.closed, smooth: false });
    // the pit lane and the garages beside the start straight (a circuit); the service park (a stage)
    if (T.closed) {
      F.push({ t: 'rect', at: sc([0, -0.52]), size: [h[0] * 1.0, h[1] * 0.03], fill: C.asphalt });
      F.push({ t: 'box', at: sc([0, -0.58]), size: [h[0] * 1.0, h[1] * 0.04], h: 4, fill: '@board', stroke: '@edge' });
      F.push({ t: 'text', at: sc([0, -0.49]), s: 'PIT LANE', size: h[0] * 0.035, fill: C.white });
      F.push({ t: 'box', at: sc([-0.1, -0.3]), size: [h[0] * 0.5, h[1] * 0.05], h: 8, fill: '@seat', stroke: '@edge' });
      F.push({ t: 'line', pts: [sc([0.0, -0.46]), sc([0.0, -0.38])], stroke: C.white, w: 2 });
    } else {
      F.push({ t: 'rect', at: sc([0, -0.7]), size: [h[0] * 0.7, h[1] * 0.1], fill: '#55585e' });
      F.push({ t: 'text', at: sc([0, -0.78]), s: topo === 'dirt' ? 'PADDOCK' : 'SERVICE PARK', size: h[0] * 0.035, fill: C.white });
      F.push({ t: 'text', at: sc(T.pts[0]), s: 'START', size: h[0] * 0.035, fill: C.white });
      F.push({ t: 'text', at: sc(T.pts.at(-1)), s: 'FINISH', size: h[0] * 0.035, fill: C.white });
    }
  }
  if (topo === 'oval' || topo === 'water') {
    const straight = h[0] * 0.8, r = h[1] * 0.3, width = h[1] * 0.08;
    if (topo === 'oval') F.push({ t: 'track', at: sc([0, 0.15]), straight, r, width, fill: look.road ?? C.asphalt, infield: C.grass, along: 'x' });
    else for (let i = 0; i < 12; i++) { const a = Math.PI * 2 * (i / 12); F.push({ t: 'circle', at: sc([Math.cos(a) * 0.72, 0.15 + Math.sin(a) * 0.4]), r: h[0] * 0.012, fill: '#e8862a' }); }
    F.push({ t: 'box', at: sc([0, -0.5]), size: [h[0] * 1.2, h[1] * 0.06], h: 10, fill: '@seat', stroke: '@edge' });
    F.push({ t: 'text', at: sc([0, 0.15]), s: topo === 'oval' ? 'INFIELD' : 'COURSE', size: h[0] * 0.04, fill: C.white });
  }
  if (topo === 'strip') {
    F.push({ t: 'rect', at: sc([0, 0.05]), size: [h[0] * 0.2, h[1] * 1.5], fill: C.asphalt });
    F.push({ t: 'lanes', at: sc([0, 0.05]), size: [h[0] * 0.2, h[1] * 1.5], n: 2, along: 'z', stroke: C.white });
    F.push({ t: 'wall', pts: [sc([-0.1, -0.7]), sc([-0.1, 0.8])], h: 1, fill: C.concrete, stroke: '@edge' });
    F.push({ t: 'wall', pts: [sc([0.1, -0.7]), sc([0.1, 0.8])], h: 1, fill: C.concrete, stroke: '@edge' });
    F.push({ t: 'box', at: sc([0, -0.55]), size: [h[0] * 0.02, h[1] * 0.02], h: 3, fill: '#e8c23a' });
    F.push({ t: 'text', at: sc([0, -0.72]), s: 'BURNOUT BOX', size: h[0] * 0.03, fill: C.white });
    F.push({ t: 'text', at: sc([0, 0.84]), s: 'FINISH', size: h[0] * 0.03, fill: C.white });
    F.push({ t: 'box', at: sc([-0.4, 0.05]), size: [h[0] * 0.12, h[1] * 1.0], h: 8, fill: '@seat', stroke: '@edge' });
  }
  if (topo === 'dirt') for (const [x, y] of [[-0.4, 0.0], [0.25, 0.1], [0.5, 0.4]]) F.push({ t: 'box', at: sc([x, y]), size: [h[0] * 0.08, h[1] * 0.04], h: 3, fill: C.dirt });
  if (look.stands) for (const x of [-0.8, 0.8]) F.push({ t: 'box', at: sc([x, 0.15]), size: [h[0] * 0.1, h[1] * 0.9], h: 10, fill: '@seat', stroke: '@edge' });
  // the announcer booth behind the listener (pick.ts draws the shapes marked booth)
  F.push({ t: 'box', at: sc([0, -0.92]), size: [h[0] * 0.08, h[1] * 0.03], h: 1.1, fill: '@seat', stroke: '@edge', booth: true });
  F.push({ t: 'text', at: sc([0, -0.96]), s: 'ANNOUNCER BOOTH', size: h[0] * 0.012, booth: true });
  return F;
}

// ── the motorsports: key, name, topology, half (m), what, look, the sixteen [name, mic], the competitors ──
const SPORTS = [
  ['openwheel', 'OPEN WHEEL', 'circuit', [900, 900], 'an open-wheel grand prix circuit: hybrid turbo V6s at 115-130 dB trackside, kerb mics on the apexes, the listener on the pit wall at the start line', {},
    [['T1 BRAKE', 'S'], ['T1 KERB', 'B'], ['T3 APEX', 'S'], ['ESSES', 'S'], ['BACK STR', 'S'], ['HAIRPIN', 'S'], ['HAIRPN K', 'B'], ['CHICANE', 'S'], ['CHIC KRB', 'B'], ['T9 APEX', 'S'], ['LAST T', 'S'], ['GANTRY', 'A'], ['PIT WALL', 'S'], ['PIT BOX', 'B'], ['GRANDST', 'A'], ['HELI', 'R']],
    'CAR', 8, 'Driver'],
  ['electric', 'ELECTRIC', 'street', [700, 700], 'an electric single-seater street race between concrete walls: no exhaust, the gearbox whine, tyre scrub and brakes; the listener in the pit lane', {},
    [['T1 WALL', 'B'], ['T1 BRAKE', 'S'], ['T3', 'S'], ['T4 WALL', 'B'], ['BACK STR', 'S'], ['HAIRPIN', 'S'], ['T7 WALL', 'B'], ['CHICANE', 'S'], ['T9', 'S'], ['T10 WALL', 'B'], ['LAST T', 'S'], ['GANTRY', 'A'], ['PIT WALL', 'S'], ['PIT BOX', 'B'], ['CROWD', 'A'], ['ONBOARD', 'L']],
    'CAR', 8, 'Driver'],
  ['endurance', 'ENDURANCE', 'circuit', [1000, 1000], 'a 24-hour sports car race: classes of V8s, V12s and turbo hybrids together, day into night; the listener on the pit wall', {},
    [['T1 BRAKE', 'S'], ['T1 KERB', 'B'], ['ESSES', 'S'], ['FOREST', 'A'], ['STRAIGHT', 'S'], ['CHICANE', 'S'], ['CHIC KRB', 'B'], ['CORNER', 'S'], ['TUNNEL', 'S'], ['PORSCHE', 'S'], ['LAST T', 'S'], ['GANTRY', 'A'], ['PIT WALL', 'S'], ['PIT BOX', 'B'], ['CAMPSITE', 'A'], ['HELI', 'R']],
    'CAR', 8, 'Driver'],
  ['stockcar', 'STOCK CAR', 'oval', [320, 320], 'a superspeedway oval: forty V8s drafting in a pack at 300 km/h, the Doppler of each pass, spotters on the roof; the listener at the start-finish line', { stands: true },
    [['T1 FENCE', 'A'], ['T1 WALL', 'B'], ['T2 FENCE', 'A'], ['BACK L', 'S'], ['BACK R', 'S'], ['T3 FENCE', 'A'], ['T3 WALL', 'B'], ['T4 FENCE', 'A'], ['FRONT R', 'S'], ['FRONT L', 'S'], ['S/F LINE', 'S'], ['TRIOVAL', 'A'], ['PIT ROAD', 'S'], ['PIT STAL', 'B'], ['INFIELD', 'A'], ['SPOTTERS', 'R']],
    'CAR', 8, 'Driver'],
  ['speedway', 'SPEEDWAY', 'oval', [140, 140], 'a dirt oval: methanol single-cylinder bikes and sprint cars sliding, the clay spraying the catch fence; the listener in the referee\'s box', { road: '#8a5a34', stands: true },
    [['T1 FENCE', 'A'], ['T1 WALL', 'B'], ['T2', 'S'], ['BACK L', 'S'], ['BACK R', 'S'], ['T3 FENCE', 'A'], ['T3 WALL', 'B'], ['T4', 'S'], ['FRONT R', 'S'], ['FRONT L', 'S'], ['TAPE', 'S'], ['CROWD', 'A'], ['PITS', 'S'], ['GATE', 'B'], ['INFIELD', 'A'], ['REF BOX', 'R']],
    'RIDER', 6, 'Rider'],
  ['rally', 'RALLY', 'stage', [3000, 3000], 'a forest rally stage: gravel, anti-lag bangs over 145 dB, standalone recorders at the hairpins and the water splash, relayed by the helicopter; the listener at the stage start', { width: 0.012 },
    [['START', 'S'], ['FLAT 1', 'S'], ['HAIRPN 1', 'S'], ['CREST', 'S'], ['SPLASH', 'S'], ['JUNCTION', 'S'], ['JUMP', 'S'], ['JUMP LND', 'B'], ['HAIRPN 2', 'S'], ['FOREST', 'A'], ['FLYING F', 'S'], ['STOP', 'S'], ['SERVICE', 'A'], ['TYRES', 'B'], ['FANS', 'A'], ['HELI', 'R']],
    'RALLY', 4, 'Crew'],
  ['rallycross', 'RALLYCROSS', 'circuit', [350, 350], 'a rallycross short circuit of tarmac and gravel: five cars side by side off the line, the joker lap, the crowd close; the listener at the start', { road: '#6f6a60', stands: true },
    [['T1 GRAVL', 'S'], ['T1 KERB', 'B'], ['JUMP', 'S'], ['JUMP LND', 'B'], ['JOKER', 'S'], ['GRAVEL', 'S'], ['HAIRPIN', 'S'], ['T5', 'S'], ['TARMAC', 'S'], ['WALL', 'B'], ['LAST T', 'S'], ['START', 'A'], ['GRID', 'S'], ['PADDOCK', 'B'], ['CROWD', 'A'], ['HELI', 'R']],
    'CAR', 5, 'Driver'],
  ['hillclimb', 'HILLCLIMB', 'stage', [2500, 2500], 'a mountain hillclimb, one car at a time against the clock, the switchbacks echoing off the rock; the listener at the start line', { ground: '#5d6a5a', road: '#4a4c50', width: 0.01 },
    [['START', 'S'], ['LAUNCH', 'B'], ['T1', 'S'], ['ESSES', 'S'], ['SWITCH 1', 'S'], ['ROCKFACE', 'A'], ['SWITCH 2', 'S'], ['CLIFF', 'A'], ['SWITCH 3', 'S'], ['RIDGE', 'S'], ['SUMMIT', 'S'], ['FINISH', 'A'], ['PADDOCK', 'A'], ['TIMING', 'B'], ['FANS', 'A'], ['HELI', 'R']],
    'CAR', 4, 'Driver'],
  ['offroad', 'OFF-ROAD', 'stage', [8000, 8000], 'a desert rally raid stage: cars, trucks and bikes across the dunes for hundreds of kilometres, chase trucks and the relay plane; the listener at the bivouac', { ground: '#c9a66b', road: '#a88752', width: 0.006 },
    [['START', 'S'], ['WADI', 'S'], ['DUNE 1', 'S'], ['DUNE 2', 'A'], ['CREST', 'S'], ['WAYPOINT', 'S'], ['CAMEL GR', 'S'], ['ROCKS', 'S'], ['DUNE 3', 'S'], ['DESERT', 'A'], ['REFUEL', 'S'], ['FINISH', 'S'], ['BIVOUAC', 'A'], ['TRUCKS', 'B'], ['CAMP', 'A'], ['PLANE', 'R']],
    'CAR', 6, 'Driver'],
  ['motoroad', 'MOTO ROAD', 'circuit', [900, 900], 'grand prix motorcycle road racing: 16,000 rpm, the riders leaning the pipes away from the barriers, A2s following with parabolics; the listener on the pit wall', {},
    [['T1 PARAB', 'P'], ['T1 KERB', 'B'], ['T3', 'S'], ['ESSES P', 'P'], ['BACK STR', 'S'], ['HAIRPN P', 'P'], ['HAIRPN K', 'B'], ['CHICANE', 'S'], ['T9 PARAB', 'P'], ['T10', 'S'], ['LAST T', 'S'], ['GANTRY', 'A'], ['PIT WALL', 'S'], ['PIT BOX', 'B'], ['GRANDST', 'A'], ['HELI', 'R']],
    'BIKE', 8, 'Rider'],
  ['motocross', 'MOTOCROSS', 'dirt', [250, 250], 'an outdoor motocross track: two-strokes and four-strokes together over the whoops and the triple, roost in the fences; the listener at the start gate', { width: 0.04 },
    [['GATE', 'B'], ['HOLESHOT', 'S'], ['T1 PARAB', 'P'], ['WHOOPS', 'S'], ['TRIPLE', 'S'], ['TRIP LND', 'B'], ['RHYTHM', 'S'], ['BERM', 'S'], ['TABLE', 'S'], ['SAND', 'S'], ['FINISH P', 'P'], ['FINISH', 'S'], ['MECHANIC', 'B'], ['PADDOCK', 'A'], ['HILLSIDE', 'A'], ['HELI', 'R']],
    'BIKE', 8, 'Rider'],
  ['supercross', 'SUPERCROSS', 'dirt', [90, 90], 'supercross on dirt laid in a stadium: tight rhythm lanes, the PA and the crowd bouncing off the roof, hypercardioids close on the track edge; the listener at the start gate', { ground: '#2a2f38', width: 0.05, stands: true },
    [['GATE', 'B'], ['HOLESHOT', 'S'], ['T1', 'S'], ['WHOOPS', 'S'], ['TRIPLE', 'S'], ['TRIP LND', 'B'], ['RHYTHM', 'S'], ['BERM', 'S'], ['ON-OFF', 'S'], ['TUFF BLX', 'S'], ['FINISH P', 'P'], ['FINISH', 'S'], ['MECHANIC', 'B'], ['PA', 'R'], ['BOWL L', 'A'], ['BOWL R', 'A']],
    'BIKE', 8, 'Rider'],
  ['trial', 'TRIAL', 'stage', [120, 120], 'motorcycle trial: one rider at a time picking through rocks and logs without a foot down, every blip of the throttle heard; the listener with the observers', { ground: '#5d6a5a', road: '#7c7f84', width: 0.03 },
    [['SECT 1', 'S'], ['LOG', 'B'], ['ROCK 1', 'S'], ['STEP', 'B'], ['CREEK', 'S'], ['SECT 2', 'S'], ['BOULDER', 'S'], ['ROCK 2', 'B'], ['SECT 3', 'S'], ['WALL', 'S'], ['GULLY', 'S'], ['END GATE', 'S'], ['OBSERVER', 'R'], ['MINDERS', 'A'], ['CROWD', 'A'], ['WOODS', 'A']],
    'RIDER', 4, 'Rider'],
  ['dragrace', 'DRAG RACE', 'strip', [250, 250], 'a quarter-mile drag strip: nitro launches past 150 dB, padded dynamics behind blast shields at the tree, the burnout box; the listener behind the starting line', { stands: false },
    [['BURN L', 'D'], ['BURN R', 'D'], ['TREE L', 'D'], ['TREE R', 'D'], ['60 FT L', 'D'], ['60 FT R', 'D'], ['330 L', 'S'], ['330 R', 'S'], ['1/8 L', 'S'], ['1/8 R', 'S'], ['FINISH L', 'S'], ['FINISH R', 'S'], ['STAGING', 'R'], ['PITS', 'A'], ['TOWER', 'M'], ['GRANDST', 'A']],
    'CAR', 2, 'Driver'],
  ['drifting', 'DRIFTING', 'circuit', [250, 250], 'a drift course: the rev limiter bouncing, tyre smoke, rear bumpers inches off the clipping-point walls; the listener at the judges\' tower', { road: '#3b3d42' },
    [['ENTRY', 'S'], ['CLIP 1', 'B'], ['CLIP 2', 'B'], ['OUTER Z', 'S'], ['TRANS', 'S'], ['CLIP 3', 'B'], ['WALL', 'B'], ['SWEEPER', 'S'], ['CLIP 4', 'B'], ['EXIT', 'S'], ['SMOKE', 'S'], ['START', 'S'], ['JUDGES', 'R'], ['PITS', 'B'], ['CROWD L', 'A'], ['CROWD R', 'A']],
    'CAR', 2, 'Driver'],
  ['karting', 'KARTING', 'circuit', [130, 130], 'a kart circuit: a pack of high-pitched two-strokes, chassis flex and kerb hopping close to the ground; the listener at the start line', { width: 0.05 },
    [['T1', 'S'], ['T1 KERB', 'B'], ['T2', 'S'], ['ESSES', 'S'], ['T4 KERB', 'B'], ['HAIRPIN', 'S'], ['BACK STR', 'S'], ['T7', 'S'], ['T8 KERB', 'B'], ['SWEEPER', 'S'], ['LAST T', 'S'], ['GRID', 'A'], ['PIT WALL', 'S'], ['SCALES', 'B'], ['PADDOCK', 'A'], ['CROWD', 'A']],
    'KART', 8, 'Driver'],
  ['powerboat', 'POWERBOAT', 'water', [800, 800], 'offshore and circuit powerboats: quad engines and hull slap, sealed shotguns on the turn buoys, hydrophones for the props, the chase boat; the listener on the start pontoon', {},
    [['BUOY 1', 'S'], ['HYDRO 1', 'H'], ['BUOY 3', 'S'], ['BUOY 4', 'S'], ['HYDRO 2', 'H'], ['BUOY 6', 'S'], ['BUOY 7', 'S'], ['HYDRO 3', 'H'], ['BUOY 9', 'S'], ['BUOY 10', 'S'], ['BUOY 11', 'S'], ['START', 'A'], ['PONTOON', 'S'], ['CRANES', 'B'], ['SHORE', 'A'], ['CHASE', 'R']],
    'BOAT', 6, 'Driver'],
  ['jetski', 'JET SKI', 'water', [250, 250], 'personal watercraft racing round the buoys close to the beach: jet pumps, the spray and the wake; the listener on the start pontoon', {},
    [['BUOY 1', 'S'], ['HYDRO 1', 'H'], ['BUOY 3', 'S'], ['BUOY 4', 'S'], ['HYDRO 2', 'H'], ['BUOY 6', 'S'], ['BUOY 7', 'S'], ['WAKE', 'S'], ['BUOY 9', 'S'], ['BUOY 10', 'S'], ['BUOY 11', 'S'], ['START', 'A'], ['PONTOON', 'S'], ['BEACH', 'B'], ['SHORE', 'A'], ['CHASE', 'R']],
    'SKI', 8, 'Rider'],
  ['snowcross', 'SNOWCROSS', 'stage', [200, 200], 'snowmobile cross: two-stroke clutches over jumps on a dry, dead acoustic floor of snow, sealed mics against the icing; the listener at the start gate', { ground: '#e8eef3', road: '#cfd8df', width: 0.05 },
    [['GATE', 'B'], ['HOLESHOT', 'S'], ['T1', 'S'], ['MOGULS', 'S'], ['JUMP 1', 'S'], ['JUMP LND', 'B'], ['BERM', 'S'], ['TABLE', 'S'], ['RHYTHM', 'S'], ['JUMP 2', 'S'], ['FINISH P', 'P'], ['FINISH', 'S'], ['PITS', 'B'], ['PADDOCK', 'A'], ['HILLSIDE', 'A'], ['HELI', 'R']],
    'SLED', 8, 'Rider'],
  ['timeattack', 'TIME ATTACK', 'street', [400, 400], 'time attack: one car, one flying lap, aero and turbo at full noise against the clock on a closed course; the listener at the timing line', {},
    [['T1 WALL', 'B'], ['T1 BRAKE', 'S'], ['T3', 'S'], ['T4 WALL', 'B'], ['BACK STR', 'S'], ['HAIRPIN', 'S'], ['T7 WALL', 'B'], ['CHICANE', 'S'], ['T9', 'S'], ['T10 WALL', 'B'], ['LAST T', 'S'], ['TIMING', 'M'], ['PIT WALL', 'S'], ['PIT BOX', 'B'], ['CROWD', 'A'], ['ONBOARD', 'L']],
    'CAR', 1, 'Driver'],
];

const out = [];
for (const [key, name, topo, half, what, look, sixteen, who, n, role] of SPORTS) {
  if (sixteen.length !== 16) throw new Error(`${key}: ${sixteen.length} marks`);
  for (const [nm] of sixteen) if (nm.length > 8) throw new Error(`${key}: ${nm} (8 letters)`);
  const marks = marksOf(topo);
  const patch = sixteen.map(([nm, m], i) => ({ ch: i + 1, name: nm, mic: MIC[m][0], pattern: MIC[m][1], x: marks[i][0], y: marks[i][1] }));
  let ch = 17;
  const talent = [
    ['HOST', 'Host', 'ANNOUNCER BOOTH', 'Commentary headset', 'cardioid', [-0.06, -0.85]],
    ['COMMENT', 'Commentator', 'ANNOUNCER BOOTH', 'Commentary headset', 'cardioid', [0.0, -0.85]],
    ['PIT 1', 'Pit reporter', 'FIELD LEVEL', 'Handheld reporter', 'omni', [-0.3, -0.55]],
    ['PIT 2', 'Pit reporter', 'FIELD LEVEL', 'Handheld reporter', 'omni', [0.3, -0.55]],
  ];
  talent.forEach(([nm, r, at, mic, pat, [x, y]], i) => patch.push({ ch: ch++, name: nm, role: r, at, mic, pattern: pat, x, y, to: 'CONSOLE', box: `M7886 ${i + 1}` }));
  // the competitors: each one's team radio (the broadcast taps it, limited and cleaned up); rally: the crew's
  // helmet intercom, driver and co-driver
  racersOf(topo, n).forEach(([x, y], i) => {
    if (key === 'rally') {
      patch.push({ ch: ch++, name: `DRIVER ${i + 1}`.slice(0, 8), role: 'Driver (helmet intercom)', at: 'FIELD OF PLAY', mic: 'Line in (radio / comms)', pattern: '—', x, y, to: 'CONSOLE' });
      patch.push({ ch: ch++, name: `CODRV ${i + 1}`, role: 'Co-driver, pace notes (helmet intercom)', at: 'FIELD OF PLAY', mic: 'Line in (radio / comms)', pattern: '—', x: r3(x + 0.02), y, to: 'CONSOLE' });
    } else patch.push({ ch: ch++, name: `${who} ${i + 1}`, role: `${role}, team radio`, at: 'FIELD OF PLAY', mic: 'Line in (radio / comms)', pattern: '—', x, y, to: 'CONSOLE' });
  });
  const d = { key, name, rack: 'sports', col: 'MOTORSPORT', what, half, near: 20, late: false, ...(topo === 'stage' && half[0] > 1000 ? { cam: 0.8 } : {}), patch, floor: floorOf(topo, half, look) };
  out.push(key);
  if (!DRY) {
    // keep a show written before (intercom-shows.mjs writes it as the last field)
    let keep;
    try { keep = JSON.parse(readFileSync(`Places/${key.toUpperCase()}/sports.${key}.json`, 'utf8')).intercom; } catch { /* new */ }
    mkdirSync(`Places/${key.toUpperCase()}`, { recursive: true });
    writeFileSync(`Places/${key.toUpperCase()}/sports.${key}.json`, JSON.stringify(keep ? { ...d, intercom: keep } : d, null, 1) + '\n');
  }
}
const ix = JSON.parse(readFileSync('index.json', 'utf8'));
if (!ix.sports.columns.includes('MOTORSPORT')) ix.sports.columns.splice(ix.sports.columns.indexOf('HISTORIC'), 0, 'MOTORSPORT');
const hist = ix.sports.order.findIndex((k) => k === 'pelota');
ix.sports.order = ix.sports.order.filter((k) => !out.includes(k));
ix.sports.order.splice(hist >= 0 ? ix.sports.order.indexOf('pelota') : ix.sports.order.length, 0, ...out);
if (!DRY) writeFileSync('index.json', JSON.stringify(ix, null, 1) + '\n');
console.log(`${out.length} motorsports${DRY ? ' (dry run)' : ''}: ${out.join(' ')}`);
