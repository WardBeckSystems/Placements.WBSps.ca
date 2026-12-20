#!/usr/bin/env node
/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * motorsports.mjs: the SPORTS rack's MOTORSPORT column (user, 2026-12-12: "what motor sports should be in this
 * comprehensive sports list", "explain the audio for each", "add each of these accordingly"): one placement a
 * motorsport, its patch list from how its microphones are placed.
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
 * Status:  in use; then run tools/intercom-shows.mjs (their MOTORSPORT shows) and the XTM's (Ward-Beck XTM console) tools/check-places.mjs
 * Rerun:   when a motorsport is added or its patch changes
 * Needs:   node 18+
 * Usage:   node tools/motorsports.mjs [--dry-run]
 * Related: tools/intercom-shows.mjs (the MOTORSPORT show: race control, pit lane, spotters, team radio, helicopter)
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const DRY = process.argv.includes('--dry-run');
const roundThousandths = (value) => Math.round(value * 1000) / 1000;

// ── the microphones (the catalogue's words, the microphone list of check-places.mjs) ──
const MICROPHONE = {
  S: ['Shotgun', 'super-cardioid'], A: ['Ambience condenser', 'cardioid'], B: ['Boundary', 'half-cardioid'],
  P: ['Parabolic dish', 'narrow'], L: ['Radio lavalier', 'omni'], R: ['Line in (radio / comms)', '—'],
  D: ['Instrument dynamic', 'cardioid'], H: ['Hydrophone', 'omni'], M: ['Measurement condenser', 'omni'],
};

// ── the track: a polyline in pan units (x across, y ahead), a point a fraction along it, offset beside it ──
function along(points, fraction, offset = 0, closed = false) {
  const path = closed ? [...points, points[0]] : points;
  const segments = path.slice(1).map((point, pointIndex) => Math.hypot(point[0] - path[pointIndex][0], point[1] - path[pointIndex][1]));
  let distance = fraction * segments.reduce((total, segment) => total + segment, 0), segmentIndex = 0;
  while (segmentIndex < segments.length - 1 && distance > segments[segmentIndex]) distance -= segments[segmentIndex++];
  const [start, end] = [path[segmentIndex], path[segmentIndex + 1]], share = segments[segmentIndex] ? distance / segments[segmentIndex] : 0;
  const normalAcross = -(end[1] - start[1]) / (segments[segmentIndex] || 1), normalAhead = (end[0] - start[0]) / (segments[segmentIndex] || 1);
  return [roundThousandths(start[0] + (end[0] - start[0]) * share + normalAcross * offset), roundThousandths(start[1] + (end[1] - start[1]) * share + normalAhead * offset)];
}

/** the topologies: the drawing (metres, half the height) and sixteen mark places, then eight for the competitors */
const TOPOLOGIES = {
  circuit: {
    pts: [[-0.72, -0.42], [0.55, -0.42], [0.78, -0.22], [0.72, 0.18], [0.38, 0.32], [0.12, 0.12], [-0.12, 0.48], [-0.48, 0.68], [-0.8, 0.38], [-0.82, -0.12]],
    closed: true, ts: [0.03, 0.11, 0.19, 0.26, 0.33, 0.4, 0.48, 0.56, 0.64, 0.72, 0.8, 0.9], off: 0.07,
    fixed: [[-0.15, -0.6], [0.15, -0.6], [-0.3, 0.12], [0.05, 0.86]],
  },
  oval: {
    ring: (markIndex) => { const angle = Math.PI * 2 * (markIndex / 12) - Math.PI / 2; return [roundThousandths(Math.cos(angle) * 0.86), roundThousandths(0.15 + Math.sin(angle) * 0.5)]; },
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
TOPOLOGIES.street = TOPOLOGIES.circuit;
TOPOLOGIES.water = TOPOLOGIES.oval;
TOPOLOGIES.dirt = TOPOLOGIES.stage;

function marksOf(topologyName) {
  const topology = TOPOLOGIES[topologyName];
  if (topology.ring) return [...Array.from({ length: 12 }, (_, markIndex) => topology.ring(markIndex)), ...topology.fixed];
  if (topology.marks) return [...topology.marks, ...topology.fixed];
  return [...topology.ts.map((fraction) => along(topology.pts, fraction, topology.off, topology.closed)), ...topology.fixed];
}
/** where the competitors stand: on the track itself */
function racersOf(topologyName, racerCount) {
  const topology = TOPOLOGIES[topologyName];
  if (topology.ring) return Array.from({ length: racerCount }, (_, racerIndex) => { const angle = Math.PI * 2 * ((racerIndex + 0.5) / racerCount) - Math.PI / 2; return [roundThousandths(Math.cos(angle) * 0.68), roundThousandths(0.15 + Math.sin(angle) * 0.36)]; });
  if (topology.marks) return Array.from({ length: racerCount }, (_, racerIndex) => [racerIndex % 2 ? 0.05 : -0.05, roundThousandths(-0.55 + Math.floor(racerIndex / 2) * 0.08)]);
  return Array.from({ length: racerCount }, (_, racerIndex) => along(topology.pts, 0.05 + (racerIndex / racerCount) * 0.9, 0, topology.closed));
}

// ── the drawing ──
const COLOURS = {
  grass: '#3d7a46', asphalt: '#3b3d42', kerb: '#d8433a', sand: '#c9a66b', gravel: '#9b8f7a', forest: '#2b4a32',
  rock: '#7c7f84', snow: '#e8eef3', water: '#2f6f9f', dirt: '#8a5a34', concrete: '#b8bcc2', white: '#f4f4f4',
};
const SCALER = (half) => (point) => [roundThousandths(point[0] * half[0]), roundThousandths(point[1] * half[1])];
function floorOf(topologyName, half, look) {
  const scale = SCALER(half), floor = [];
  const ground = { circuit: COLOURS.grass, street: COLOURS.concrete, oval: COLOURS.grass, stage: COLOURS.forest, strip: COLOURS.grass, water: COLOURS.water, dirt: COLOURS.grass }[topologyName];
  floor.push({ t: 'rect', at: [0, 0], size: [half[0] * 2.05, half[1] * 2.05], fill: look.ground ?? ground });
  const topology = TOPOLOGIES[topologyName];
  if (topology.pts) {
    const scaledPoints = topology.pts.map(scale), roadWidth = Math.max(half[0], half[1]) * (look.width ?? 0.05);
    floor.push({ t: 'path', pts: scaledPoints, width: roadWidth, fill: look.road ?? (topologyName === 'dirt' ? COLOURS.dirt : topologyName === 'stage' ? COLOURS.gravel : COLOURS.asphalt), close: topology.closed });
    if (topologyName === 'street') floor.push({ t: 'wall', pts: topology.pts.map((point) => scale([point[0] * 1.08, point[1] * 1.08])), h: 1.2, fill: COLOURS.concrete, stroke: '@edge' });
    if (topologyName === 'circuit') floor.push({ t: 'line', pts: scaledPoints, stroke: COLOURS.kerb, w: 1, close: topology.closed, smooth: false });
    // the pit lane and the garages beside the start straight (a circuit); the service park (a stage)
    if (topology.closed) {
      floor.push({ t: 'rect', at: scale([0, -0.52]), size: [half[0] * 1.0, half[1] * 0.03], fill: COLOURS.asphalt });
      floor.push({ t: 'box', at: scale([0, -0.58]), size: [half[0] * 1.0, half[1] * 0.04], h: 4, fill: '@board', stroke: '@edge' });
      floor.push({ t: 'text', at: scale([0, -0.49]), s: 'PIT LANE', size: half[0] * 0.035, fill: COLOURS.white });
      floor.push({ t: 'box', at: scale([-0.1, -0.3]), size: [half[0] * 0.5, half[1] * 0.05], h: 8, fill: '@seat', stroke: '@edge' });
      floor.push({ t: 'line', pts: [scale([0.0, -0.46]), scale([0.0, -0.38])], stroke: COLOURS.white, w: 2 });
    } else {
      floor.push({ t: 'rect', at: scale([0, -0.7]), size: [half[0] * 0.7, half[1] * 0.1], fill: '#55585e' });
      floor.push({ t: 'text', at: scale([0, -0.78]), s: topologyName === 'dirt' ? 'PADDOCK' : 'SERVICE PARK', size: half[0] * 0.035, fill: COLOURS.white });
      floor.push({ t: 'text', at: scale(topology.pts[0]), s: 'START', size: half[0] * 0.035, fill: COLOURS.white });
      floor.push({ t: 'text', at: scale(topology.pts.at(-1)), s: 'FINISH', size: half[0] * 0.035, fill: COLOURS.white });
    }
  }
  if (topologyName === 'oval' || topologyName === 'water') {
    const straight = half[0] * 0.8, radius = half[1] * 0.3, width = half[1] * 0.08;
    if (topologyName === 'oval') floor.push({ t: 'track', at: scale([0, 0.15]), straight, r: radius, width, fill: look.road ?? COLOURS.asphalt, infield: COLOURS.grass, along: 'x' });
    else for (let buoyIndex = 0; buoyIndex < 12; buoyIndex++) { const angle = Math.PI * 2 * (buoyIndex / 12); floor.push({ t: 'circle', at: scale([Math.cos(angle) * 0.72, 0.15 + Math.sin(angle) * 0.4]), r: half[0] * 0.012, fill: '#e8862a' }); }
    floor.push({ t: 'box', at: scale([0, -0.5]), size: [half[0] * 1.2, half[1] * 0.06], h: 10, fill: '@seat', stroke: '@edge' });
    floor.push({ t: 'text', at: scale([0, 0.15]), s: topologyName === 'oval' ? 'INFIELD' : 'COURSE', size: half[0] * 0.04, fill: COLOURS.white });
  }
  if (topologyName === 'strip') {
    floor.push({ t: 'rect', at: scale([0, 0.05]), size: [half[0] * 0.2, half[1] * 1.5], fill: COLOURS.asphalt });
    floor.push({ t: 'lanes', at: scale([0, 0.05]), size: [half[0] * 0.2, half[1] * 1.5], n: 2, along: 'z', stroke: COLOURS.white });
    floor.push({ t: 'wall', pts: [scale([-0.1, -0.7]), scale([-0.1, 0.8])], h: 1, fill: COLOURS.concrete, stroke: '@edge' });
    floor.push({ t: 'wall', pts: [scale([0.1, -0.7]), scale([0.1, 0.8])], h: 1, fill: COLOURS.concrete, stroke: '@edge' });
    floor.push({ t: 'box', at: scale([0, -0.55]), size: [half[0] * 0.02, half[1] * 0.02], h: 3, fill: '#e8c23a' });
    floor.push({ t: 'text', at: scale([0, -0.72]), s: 'BURNOUT BOX', size: half[0] * 0.03, fill: COLOURS.white });
    floor.push({ t: 'text', at: scale([0, 0.84]), s: 'FINISH', size: half[0] * 0.03, fill: COLOURS.white });
    floor.push({ t: 'box', at: scale([-0.4, 0.05]), size: [half[0] * 0.12, half[1] * 1.0], h: 8, fill: '@seat', stroke: '@edge' });
  }
  if (topologyName === 'dirt') for (const [across, ahead] of [[-0.4, 0.0], [0.25, 0.1], [0.5, 0.4]]) floor.push({ t: 'box', at: scale([across, ahead]), size: [half[0] * 0.08, half[1] * 0.04], h: 3, fill: COLOURS.dirt });
  if (look.stands) for (const across of [-0.8, 0.8]) floor.push({ t: 'box', at: scale([across, 0.15]), size: [half[0] * 0.1, half[1] * 0.9], h: 10, fill: '@seat', stroke: '@edge' });
  // the announcer booth behind the listener (pick.ts draws the shapes marked booth)
  floor.push({ t: 'box', at: scale([0, -0.92]), size: [half[0] * 0.08, half[1] * 0.03], h: 1.1, fill: '@seat', stroke: '@edge', booth: true });
  floor.push({ t: 'text', at: scale([0, -0.96]), s: 'ANNOUNCER BOOTH', size: half[0] * 0.012, booth: true });
  return floor;
}

// ── the motorsports: key, name, topology, half (metres), what, look, the sixteen [name, microphone], the competitors ──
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
for (const [key, name, topologyName, half, what, look, sixteen, who, racerCount, role] of SPORTS) {
  if (sixteen.length !== 16) throw new Error(`${key}: ${sixteen.length} marks`);
  for (const [markName] of sixteen) if (markName.length > 8) throw new Error(`${key}: ${markName} (8 letters)`);
  const marks = marksOf(topologyName);
  const patch = sixteen.map(([markName, microphone], markIndex) => ({ ch: markIndex + 1, name: markName, mic: MICROPHONE[microphone][0], pattern: MICROPHONE[microphone][1], x: marks[markIndex][0], y: marks[markIndex][1] }));
  let channel = 17;
  const talent = [
    ['HOST', 'Host', 'ANNOUNCER BOOTH', 'Commentary headset', 'cardioid', [-0.06, -0.85]],
    ['COMMENT', 'Commentator', 'ANNOUNCER BOOTH', 'Commentary headset', 'cardioid', [0.0, -0.85]],
    ['PIT 1', 'Pit reporter', 'FIELD LEVEL', 'Handheld reporter', 'omni', [-0.3, -0.55]],
    ['PIT 2', 'Pit reporter', 'FIELD LEVEL', 'Handheld reporter', 'omni', [0.3, -0.55]],
  ];
  talent.forEach(([talentName, talentRole, at, microphone, pattern, [across, ahead]], talentIndex) => patch.push({ ch: channel++, name: talentName, role: talentRole, at, mic: microphone, pattern, x: across, y: ahead, to: 'CONSOLE', box: `M7886 ${talentIndex + 1}` }));
  // the competitors: each one's team radio (the broadcast taps it, limited and cleaned up); rally: the crew's
  // helmet intercom, driver and co-driver
  racersOf(topologyName, racerCount).forEach(([across, ahead], racerIndex) => {
    if (key === 'rally') {
      patch.push({ ch: channel++, name: `DRIVER ${racerIndex + 1}`.slice(0, 8), role: 'Driver (helmet intercom)', at: 'FIELD OF PLAY', mic: 'Line in (radio / comms)', pattern: '—', x: across, y: ahead, to: 'CONSOLE' });
      patch.push({ ch: channel++, name: `CODRV ${racerIndex + 1}`, role: 'Co-driver, pace notes (helmet intercom)', at: 'FIELD OF PLAY', mic: 'Line in (radio / comms)', pattern: '—', x: roundThousandths(across + 0.02), y: ahead, to: 'CONSOLE' });
    } else patch.push({ ch: channel++, name: `${who} ${racerIndex + 1}`, role: `${role}, team radio`, at: 'FIELD OF PLAY', mic: 'Line in (radio / comms)', pattern: '—', x: across, y: ahead, to: 'CONSOLE' });
  });
  const placement = { key, name, rack: 'sports', col: 'MOTORSPORT', what, half, near: 20, late: false, ...(topologyName === 'stage' && half[0] > 1000 ? { cam: 0.8 } : {}), patch, floor: floorOf(topologyName, half, look) };
  out.push(key);
  if (!DRY) {
    // keep a show written before (intercom-shows.mjs writes it as the last field)
    let keep;
    try { keep = JSON.parse(readFileSync(`Places/${key.toUpperCase()}/sports.${key}.json`, 'utf8')).intercom; } catch { /* new */ }
    mkdirSync(`Places/${key.toUpperCase()}`, { recursive: true });
    writeFileSync(`Places/${key.toUpperCase()}/sports.${key}.json`, JSON.stringify(keep ? { ...placement, intercom: keep } : placement, null, 1) + '\n');
  }
}
const index = JSON.parse(readFileSync('index.json', 'utf8'));
if (!index.sports.columns.includes('MOTORSPORT')) index.sports.columns.splice(index.sports.columns.indexOf('HISTORIC'), 0, 'MOTORSPORT');
const historicStart = index.sports.order.findIndex((sportKey) => sportKey === 'pelota');
index.sports.order = index.sports.order.filter((sportKey) => !out.includes(sportKey));
index.sports.order.splice(historicStart >= 0 ? index.sports.order.indexOf('pelota') : index.sports.order.length, 0, ...out);
if (!DRY) writeFileSync('index.json', JSON.stringify(index, null, 1) + '\n');
console.log(`${out.length} motorsports${DRY ? ' (dry run)' : ''}: ${out.join(' ')}`);
