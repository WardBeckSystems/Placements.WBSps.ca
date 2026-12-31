#!/usr/bin/env node
/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * intercom-shows.mjs: every placement's intercom show (user, 2026-12-10: "this list of places should each be an
 * intercom show … the intercom simulator that is there to connect to the microcom should have shows … each show should
 * be one of these places. when a place is changed, the show should be loaded up"; a show is "names + routes").
 *
 * Function: writes `intercom` into each Places/<KEY>/*.json: the show for one MICROCOM production (64 ports):
 *   show   the production's name (the place's)
 *   ports  {"1" … "32": [mnemonic (4 letters), role]}: 1-24 the key panels (1 the lead who calls the show, 2-4 the
 *          leads beside them, 5-12 the crew out on the floor, 13-24 the rest), 25-32 the talent on IFB (Interruptible Foldback)
 *   keys   {mnemonic: [mnemonic …]}: who each panel's keys talk and listen to, in key order
 * The XTM (Ward-Beck XTM console) loads it into the MICROCOM production on screen when the place changes (SUB MODULE - COMS.WBSps.ca/web/show.ts).
 *
 * Reads:   Places/<KEY>/<rack>.<key>.json (name, rack, its column `col`, key, patch)
 * Writes:  Places/<KEY>/<rack>.<key>.json, its `intercom` (always the last field; the rest of the file is left as it is);
 *          shows/<view>.json for the sports with racks of their own (no placement file)
 * Status:  in use; edit a show by hand afterwards (a re-run writes it again from these templates: --keep to leave
 *          every file that has one)
 * Rerun:   when a placement is added, or these templates change
 * Needs:   node 18+
 * Usage:   node tools/intercom-shows.mjs [--dry-run] [--keep]
 * Tutorial: a template is 24 panels and 8 talent; a place picks one by its column (FIELDS → the sports broadcast …),
 *          or its own (SHOW[key]); a sport's officials take the word its patch uses (REFEREE, UMPIRE, JUDGE …).
 * Related: SUB MODULE - Placements.WBSps.ca/README.md (the fields), SUB MODULE - COMS.WBSps.ca/Microcom-Simulator (the engine).
 */

import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PLACES_FOLDER = join(ROOT, 'Places'); // a folder per placement: Places/<KEY>/<rack>.<key>.json
const flags = new Set(process.argv.slice(2));
if (flags.has('--help')) { console.log('node tools/intercom-shows.mjs [--dry-run] [--keep]'); process.exit(0); }

/** a run of a kind: CAM1 … CAM8 */
const run = (mnemonic, role, portCount, from = 1) => Array.from({ length: portCount }, (_, portIndex) => [`${mnemonic.slice(0, 4 - String(portIndex + from).length)}${portIndex + from}`, `${role} ${portIndex + from}`]);
/** pad a list to `portCount` with spares */
const fill = (list, portCount, mnemonic = 'SP', role = 'Spare') => {
  const out = list.filter(([firstMnemonic], listIndex) => list.findIndex(([other]) => other === firstMnemonic) === listIndex).slice(0, portCount); // a mnemonic once
  for (let portIndex = out.length; portIndex < portCount; portIndex++) out.push([`${mnemonic}${portIndex + 1}`.slice(0, 4), `${role} ${portIndex + 1}`]);
  return out;
};

// ── the templates: [lead, three beside, eight on the floor, twelve more], eight talent ──
const TV = (crew, more, talent) => ({
  panels: [['DIR', 'Director'], ['PRD', 'Producer'], ['TD', 'Technical Director'], ['A1', 'Audio'], ...crew,
    ...fill(more, 12)],
  ifb: fill(talent, 8, 'TAL', 'Talent'),
});
const TV_MORE = [['AD', 'Assistant Director'], ['FM', 'Floor Manager'], ['A2', 'Audio Assist'], ['GFX', 'Graphics'],
  ['RPL', 'Replay'], ['LD', 'Lighting'], ['SHD', 'Shader'], ['TX', 'Transmission'], ['ENG', 'Engineer'], ['RF', 'RF'],
  ['CAP', 'Captions'], ['MCR', 'Master Control']];
const TV_TALENT = [['HOST', 'Host'], ['CO', 'Co-host'], ['GST1', 'Guest 1'], ['GST2', 'Guest 2'], ['RPT1', 'Reporter 1'],
  ['RPT2', 'Reporter 2'], ['ANN', 'Announcer'], ['WX', 'Weather']];

const LIVE = (more = [], talent = []) => ({
  panels: [['SM', 'Stage Manager'], ['PRD', 'Producer'], ['LX', 'Lighting'], ['FOH', 'Front of House'],
    ...run('FS', 'Follow Spot', 4), ['DKL', 'Deck Left'], ['DKR', 'Deck Right'], ['FLY', 'Fly Rail'], ['ASM', 'Assistant SM'],
    ...fill([...more, ['MON', 'Monitors'], ['VID', 'Video'], ['BACK', 'Backline'], ['RF', 'RF'], ['PYRO', 'Pyro'],
      ['SEC', 'Security'], ['HM', 'House Manager'], ['BO', 'Box Office'], ['CAM', 'Camera'], ['TECH', 'Technician'],
      ['DOOR', 'Doors'], ['MED', 'First Aid']], 12)],
  ifb: fill([...talent, ['MC', 'MC'], ['PERF', 'Performer'], ['ANN', 'Announcer'], ['GST', 'Guest']], 8, 'TAL', 'Talent'),
});

/** the sports broadcast: eight cameras, the field producer, stats, spotter and the officials by the sport's own word */
function SPORT(placement) {
  const names = (placement.patch ?? []).map((patchRow) => String(patchRow.name));
  const official = names.find((name) => /^(REF|REFEREE|UMPIRE|UMP|JUDGE|JURY|MARKER)\b/.test(name))?.replace(/\s*\d+$/, '') ?? 'OFFICIAL';
  const word = { REF: 'Referee', REFEREE: 'Referee', UMPIRE: 'Umpire', UMP: 'Umpire', JUDGE: 'Judges', JUDGES: 'Judges', JURY: 'Jury', MARKER: 'Marker' }[official] ?? 'Officials';
  return TV(run('CAM', 'Camera', 8), [['FP', 'Field Producer'], ['STAT', 'Stats'], ['SPOT', 'Spotter'], ['OFFC', word === 'Officials' ? word : `Officials (${word})`],
    ['RPL', 'Replay'], ['GFX', 'Graphics'], ['TIME', 'Timing'], ['A2', 'Audio Assist'], ['RF', 'RF'], ['TX', 'Transmission'],
    ['PA', 'PA Announcer'], ['SEC', 'Venue Security']],
  [['PBP', 'Play-by-play'], ['CLR', 'Colour'], ['RPT1', 'Field Reporter 1'], ['RPT2', 'Field Reporter 2'], ['HOST', 'Studio Host'],
    ['ANL', 'Analyst'], ['RULE', 'Rules Analyst'], ['ATH', 'Athlete Interview']]);
}

const OPERATIONS = (lead, beside, floor, more = [], talent = []) => ({ panels: [lead, ...beside, ...fill(floor, 8, 'FL', 'Floor'), ...fill(more, 12)], ifb: fill(talent, 8, 'TAL', 'Talent') });

/** a motorsport broadcast (tools/motorsports.mjs): race control, the pit lane, the spotters, team radio, the on-boards
 *  and the helicopter relay beside the cameras; pit reporters and the drivers on IFB */
function MOTOR() {
  return TV(run('CAM', 'Camera', 8), [['RACE', 'Race Control'], ['PIT', 'Pit Lane Producer'], ['SPOT', 'Spotters'], ['TRAD', 'Team Radio'],
    ['ONB', 'On-board Cameras'], ['HELI', 'Helicopter Relay'], ['TIME', 'Timing'], ['RPL', 'Replay'], ['GFX', 'Graphics'], ['A2', 'Audio Assist'],
    ['RF', 'RF'], ['PA', 'PA Announcer']],
  [['PBP', 'Play-by-play'], ['CLR', 'Colour'], ['PIT1', 'Pit Reporter 1'], ['PIT2', 'Pit Reporter 2'], ['HOST', 'Studio Host'],
    ['ANL', 'Analyst'], ['TECH', 'Technical Analyst'], ['DRV', 'Driver Interview']]);
}

/** by column */
const BY_COLUMN = {
  FIELDS: SPORT, INDOOR: SPORT, WATER: SPORT, STREET: SPORT, MOUNTAIN: SPORT, HISTORIC: SPORT, MOTORSPORT: MOTOR,
  BROADCAST: () => TV(run('CAM', 'Camera', 8), TV_MORE, TV_TALENT),
  LIVE: () => LIVE(),
  VENUES: () => LIVE(),
  PUBLIC: () => OPERATIONS(['OPS', 'Operations'], [['SUP', 'Supervisor'], ['SEC', 'Security'], ['INFO', 'Information']],
    run('ZN', 'Zone', 8), [['PA', 'Public Address'], ['MNT', 'Maintenance'], ['CLN', 'Cleaning'], ['MED', 'First Aid'],
      ['FIRE', 'Fire'], ['POL', 'Police'], ['CUST', 'Customer Service'], ['PARK', 'Parking'], ['IT', 'IT'], ['FAC', 'Facilities']],
    [['PA', 'PA Voice']]),
  SAFETY: () => OPERATIONS(['SUP', 'Supervisor'], [['CT1', 'Call Taker 1'], ['CT2', 'Call Taker 2'], ['RAD', 'Radio']],
    run('UNIT', 'Unit', 8), [['TAC1', 'Tactical 1'], ['TAC2', 'Tactical 2'], ['CMD', 'Command'], ['LIAS', 'Liaison'], ['LOG', 'Logistics']]),
  MEDICAL: () => OPERATIONS(['CLIN', 'Clinician'], [['NURS', 'Nurse'], ['TECH', 'Technologist'], ['ADM', 'Admin']],
    run('RM', 'Room', 8), [['LAB', 'Lab'], ['PHRM', 'Pharmacy'], ['RAD', 'Radiology'], ['REC', 'Reception'], ['IT', 'IT']]),
  SCIENCE: () => OPERATIONS(['CTRL', 'Control'], [['OPER', 'Operator'], ['ENG', 'Engineer'], ['SAFE', 'Safety']],
    run('SITE', 'Site', 8), [['MNT', 'Maintenance'], ['DATA', 'Data'], ['LOG', 'Logistics'], ['IT', 'IT']]),
  DEVICES: () => OPERATIONS(['LEAD', 'Test Lead'], [['ENG', 'Audio Engineer'], ['ACST', 'Acoustician'], ['DATA', 'Data']],
    run('QA', 'Tester', 8), [['TALK', 'Talker'], ['LIST', 'Listener'], ['LAB', 'Lab'], ['PROD', 'Product']]),
  MAPS: () => OPERATIONS(['CMD', 'Command'], [['DISP', 'Dispatch'], ['SEC', 'Security'], ['ANL', 'Analyst']],
    run('ZN', 'Zone', 8), [['PATR', 'Patrol'], ['MNT', 'Maintenance'], ['LIAS', 'Liaison'], ['DRON', 'Drone']]),
};

/** election night: the decision desk, results data, the map wall, research, eight remotes; anchor, analysts, panel */
BY_COLUMN.ELECTION = () => TV(run('RMT', 'Remote', 8), [['DEC', 'Decision Desk'], ['DATA', 'Results Data'], ['MAP', 'Map Wall'], ['RSCH', 'Research'],
  ['BOOK', 'Bookings'], ['GFX', 'Graphics'], ['PROM', 'Prompter'], ['MCR', 'Master Control'], ['TX', 'Transmission'], ['A2', 'Audio Assist'], ['FM', 'Floor Manager'], ['SOC', 'Social']],
[['ANCH', 'Anchor'], ['AN1', 'Analyst 1'], ['AN2', 'Analyst 2'], ['PAN1', 'Panel 1'], ['PAN2', 'Panel 2'], ['RPT1', 'Reporter 1'], ['RPT2', 'Reporter 2'], ['MAPT', 'Map Talent']]);

/** The meeting rooms, from one seat to the boardroom: the same people run them. */
const MEETING = OPERATIONS(['HOST', 'Meeting Host'], [['AV', 'Audio Video Technician'], ['IT', 'IT'], ['RECP', 'Reception']],
  [['CHR', 'Chair'], ['PRES', 'Presenter'], ['FAR1', 'Far End 1'], ['FAR2', 'Far End 2'], ['CAM', 'Camera'], ['REC', 'Recording'], ['INT1', 'Interpreter 1'], ['INT2', 'Interpreter 2']],
  [['CAT', 'Catering'], ['SEC', 'Security'], ['FAC', 'Facilities']]);

/** places with their own crew */
const SHOW = {
  runway: () => OPERATIONS(['CALL', 'Show Caller'], [['PRD', 'Producer'], ['A1', 'Audio'], ['LX', 'Lighting']],
    [['DRS1', 'Dresser Lead 1'], ['DRS2', 'Dresser Lead 2'], ['LINE', 'Line-up'], ['HAIR', 'Hair'], ['MKUP', 'Make-up'], ['PIT', 'Photo Pit'], ['VID', 'Video Wall'], ['PB', 'Playback']],
    [['DIR', 'Director'], ['CAM', 'Cameras'], ['STRM', 'Stream'], ['SEC', 'Security'], ['FOH', 'Front of House'], ['PR', 'Press']], [['DSGN', 'Designer'], ['STYL', 'Stylist'], ['HOST', 'Host']]),
  cooking: () => TV(run('CAM', 'Camera', 8), [['STRY', 'Story Producer'], ['BM1', 'Boom 1'], ['BM2', 'Boom 2'], ['ISO', 'ISO Recording'], ['CULI', 'Culinary'], ['PNTY', 'Pantry'], ['TIME', 'Clock'], ['A2', 'Audio Assist'], ['RF', 'RF'], ['FM', 'Floor Manager'], ['MED', 'First Aid'], ['SAFE', 'Safety']],
    [['HOST', 'Host'], ['JDG1', 'Judge 1'], ['JDG2', 'Judge 2'], ['JDG3', 'Judge 3'], ['GST', 'Guest Judge']]),
  gameshow: () => TV(run('CAM', 'Camera', 8), [['S&P', 'Standards Judge'], ['SFX', 'SFX Sampler'], ['SCOR', 'Scoring'], ['BRD', 'Game Board'], ['WRNG', 'Warm-up'], ['AUD', 'Audience'], ['CONT', 'Contestant Coord'], ['A2', 'Audio Assist'], ['RF', 'RF'], ['FM', 'Floor Manager'], ['PA', 'PA Mix'], ['GFX', 'Graphics']],
    [['HOST', 'Host'], ['ANN', 'Announcer'], ['MOD', 'Model'], ['CO', 'Co-host']]),
  intercom: BY_COLUMN.BROADCAST,
  podcast: () => TV(run('CAM', 'Camera', 4).concat([['SW', 'Switcher'], ['STRM', 'Stream'], ['SCRN', 'Call Screener'], ['SOC', 'Social']]),
    [['BOOK', 'Booker'], ['EDIT', 'Editor'], ['RMT', 'Remote Guest']], [['HOST', 'Host'], ['GST1', 'Guest 1'], ['GST2', 'Guest 2'], ['GST3', 'Guest 3']]),
  radiobooth: () => OPERATIONS(['PRD', 'Producer'], [['OP', 'Board Op'], ['NEWS', 'News'], ['SCRN', 'Call Screener']],
    [['TRAF', 'Traffic'], ['WX', 'Weather'], ['SPRT', 'Sports'], ['RMT', 'Remote'], ['NET', 'Network'], ['PLAY', 'Playout'], ['ENG', 'Engineer'], ['WEB', 'Web']],
    [['MCR', 'Master Control'], ['SALE', 'Sales']], [['HOST', 'Host'], ['CO', 'Co-host'], ['GST1', 'Guest 1'], ['GST2', 'Guest 2']]),
  filmset: () => OPERATIONS(['DIR', 'Director'], [['AD1', '1st AD'], ['MIX', 'Sound Mixer'], ['DP', 'Cinematographer']],
    [['CAMA', 'Camera A'], ['CAMB', 'Camera B'], ['BOOM', 'Boom'], ['BM2', 'Boom 2'], ['GAFF', 'Gaffer'], ['GRIP', 'Key Grip'], ['AD2', '2nd AD'], ['UTIL', 'Sound Utility']],
    [['SCPT', 'Script'], ['VTR', 'Video Assist'], ['PROP', 'Props'], ['WARD', 'Wardrobe'], ['MUA', 'Makeup'], ['LOC', 'Locations'], ['SFX', 'Effects'], ['PA', 'PA']],
    [['LAV1', 'Cast 1'], ['LAV2', 'Cast 2'], ['LAV3', 'Cast 3']]),
  mastercontrol: () => OPERATIONS(['MCO', 'MC Operator'], [['SUP', 'Supervisor'], ['NOC', 'Network Ops'], ['QC', 'Quality Control']],
    [['ING', 'Ingest'], ['TRAF', 'Traffic'], ['PLAY', 'Playout'], ['SAT', 'Satellite'], ['FIB', 'Fibre'], ['CAP', 'Captions'], ['GFX', 'Branding'], ['ARCH', 'Archive']],
    [['ENG', 'Engineer'], ['STU1', 'Studio 1'], ['STU2', 'Studio 2'], ['NEWS', 'Newsroom'], ['OB', 'OB Truck'], ['EAS', 'Alerts']], [['CONT', 'Continuity']]),
  obtruck: () => SPORT({ patch: [{ name: 'REF' }] }),
  recordingstudio: () => OPERATIONS(['ENG', 'Engineer'], [['PRD', 'Producer'], ['ASST', 'Assistant'], ['TECH', 'Tech']],
    [['DRUM', 'Drums'], ['BASS', 'Bass'], ['GTR1', 'Guitar 1'], ['GTR2', 'Guitar 2'], ['KEYS', 'Keys'], ['VOX', 'Vocal'], ['HORN', 'Horns'], ['BKV', 'Backing Vocal']],
    [['ART', 'Artist'], ['MGR', 'Manager'], ['FRNT', 'Front Desk']]),
  concert: () => LIVE([['TOUR', 'Tour Manager']], [['VOX', 'Lead Vocal']]),
  theatre: () => LIVE([['MD', 'Music Director'], ['WARD', 'Wardrobe']], [['LAV1', 'Cast 1'], ['LAV2', 'Cast 2']]),
  worship: () => LIVE([['PAST', 'Pastor'], ['MUS', 'Music Lead']], [['PULP', 'Pulpit'], ['CANT', 'Cantor']]),
  stadiumpa: () => LIVE([['GAME', 'Game Ops'], ['BRD', 'Board'], ['DJ', 'DJ']], [['ANN', 'Announcer'], ['SPOT', 'Spotter']]),
  concerthall: () => LIVE([['MD', 'Music Director'], ['LIBR', 'Librarian']], [['COND', 'Conductor'], ['HOST', 'Host']]),
  dispatch: () => OPERATIONS(['SUP', 'Supervisor'], [['CT1', 'Call Taker 1'], ['CT2', 'Call Taker 2'], ['CT3', 'Call Taker 3']],
    [['POL1', 'Police 1'], ['POL2', 'Police 2'], ['FIR1', 'Fire 1'], ['FIR2', 'Fire 2'], ['EMS1', 'EMS 1'], ['EMS2', 'EMS 2'], ['TAC1', 'Tactical 1'], ['TAC2', 'Tactical 2']],
    [['CT4', 'Call Taker 4'], ['WALL', 'Video Wall'], ['IT', 'CAD / IT'], ['MED', 'Medical Director'], ['PIO', 'Public Info']]),
  eoc: () => OPERATIONS(['DIR', 'EOC Director'], [['OPS', 'Operations'], ['PLAN', 'Planning'], ['LOG', 'Logistics']],
    [['POL', 'Police'], ['FIRE', 'Fire'], ['EMS', 'EMS'], ['PW', 'Public Works'], ['HYD', 'Hydro'], ['HLTH', 'Health'], ['TRAN', 'Transit'], ['SCHL', 'Schools']],
    [['FIN', 'Finance'], ['PIO', 'Public Info'], ['LIAS', 'Liaison'], ['SAFE', 'Safety'], ['IT', 'IT'], ['MAYR', 'Mayor']], [['BRF', 'Media Briefing']]),
  atc: () => OPERATIONS(['SUP', 'Supervisor'], [['TWR', 'Tower'], ['GND', 'Ground'], ['CLR', 'Clearance']],
    [['APP', 'Approach'], ['CTR', 'Centre'], ['RAMP', 'Ramp'], ['FIRE', 'Crash Fire'], ['OPS', 'Airport Ops'], ['WX', 'Weather'], ['TECH', 'Tech Ops'], ['ATIS', 'ATIS']],
    [['FLOW', 'Flow'], ['MIL', 'Military'], ['SEC', 'Security']]),
  cockpit: () => OPERATIONS(['CAPT', 'Captain'], [['FO', 'First Officer'], ['OBS', 'Observer'], ['PURS', 'Purser']],
    [['FA1', 'Cabin Crew 1'], ['FA2', 'Cabin Crew 2'], ['FA3', 'Cabin Crew 3'], ['FA4', 'Cabin Crew 4'], ['GND', 'Ground Crew'], ['MX', 'Maintenance'], ['DISP', 'Dispatch'], ['ATC', 'ATC']],
    [['CABN', 'Cabin PA']]),
  shipbridge: () => OPERATIONS(['MSTR', 'Master'], [['OOW', 'Officer of the Watch'], ['HELM', 'Helm'], ['LOOK', 'Lookout']],
    [['ENG', 'Engine Room'], ['CHEN', 'Chief Engineer'], ['BOSN', 'Bosun'], ['BOW', 'Bow'], ['STRN', 'Stern'], ['WNGP', 'Wing Port'], ['WNGS', 'Wing Starboard'], ['RAD', 'Radio']],
    [['PILT', 'Pilot'], ['GALY', 'Galley']]),
  patrolcar: () => OPERATIONS(['DISP', 'Dispatch'], [['UNIT', 'Unit'], ['SGT', 'Sergeant'], ['TAC', 'Tactical']],
    [...run('BK', 'Backup', 4), ['K9', 'K9'], ['AIR', 'Air Unit'], ['TRAF', 'Traffic'], ['CMD', 'Command']]),
  airport: () => OPERATIONS(['OPS', 'Airport Ops'], [['SUP', 'Duty Manager'], ['SEC', 'Security'], ['INFO', 'Information']],
    run('GT', 'Gate', 8), [['BAG', 'Baggage'], ['RAMP', 'Ramp'], ['FIRE', 'Fire'], ['MED', 'First Aid'], ['CUST', 'Customs'], ['CHK', 'Check-in'], ['PA', 'Public Address']]),
  station: () => OPERATIONS(['OPS', 'Station Ops'], [['SUP', 'Supervisor'], ['SEC', 'Security'], ['INFO', 'Information']],
    run('PL', 'Platform', 8), [['CNDR', 'Conductor'], ['DRVR', 'Driver'], ['TKT', 'Tickets'], ['FRGT', 'Freight'], ['PA', 'Public Address']]),
  school: () => OPERATIONS(['OFF', 'Office'], [['PRIN', 'Principal'], ['VP', 'Vice Principal'], ['CUST', 'Custodian']],
    Array.from({ length: 8 }, (_, roomIndex) => [`R${101 + roomIndex}`, `Room ${101 + roomIndex}`]), [['GYM', 'Gym'], ['CAFE', 'Cafeteria'], ['LIB', 'Library'], ['MUS', 'Music'], ['NURS', 'Nurse'], ['YARD', 'Yard']]),
  mall: () => OPERATIONS(['OPS', 'Mall Ops'], [['SUP', 'Supervisor'], ['SEC', 'Security'], ['INFO', 'Information']],
    [['FOOD', 'Food Court'], ['CIN', 'Cinema'], ['ANCN', 'Anchor N'], ['ANCE', 'Anchor E'], ['ANCW', 'Anchor W'], ['ENTS', 'Entry S'], ['PARK', 'Parking'], ['LOAD', 'Loading Dock']],
    [['MNT', 'Maintenance'], ['CLN', 'Cleaning'], ['MED', 'First Aid'], ['PA', 'Public Address']]),
  mars: () => OPERATIONS(['FLT', 'Flight Director'], [['CAPC', 'Capcom'], ['DRV', 'Rover Driver'], ['SCI', 'Science Lead']],
    [['ARM', 'Robotic Arm'], ['MAST', 'Mast Camera'], ['PWR', 'Power'], ['NAV', 'Navigation'], ['TLM', 'Telemetry'], ['DSN', 'Deep Space Network'], ['GEO', 'Geology'], ['ATMO', 'Atmosphere']],
    [['DRON', 'Helicopter'], ['PAO', 'Public Affairs']]),
  harbour: () => OPERATIONS(['HM', 'Harbour Master'], [['VTS', 'Vessel Traffic'], ['PILT', 'Pilot'], ['SEC', 'Port Security']],
    [...run('TUG', 'Tug', 3), ['FRRY', 'Ferry'], ['CRGO', 'Cargo'], ['TANK', 'Tanker'], ['FISH', 'Fishing'], ['CG', 'Coast Guard']]),
  clinic: () => OPERATIONS(['DOC', 'Doctor'], [['NURS', 'Nurse'], ['TECH', 'Technologist'], ['ADM', 'Admin']], run('EX', 'Exam', 8)),
  ultrasound: () => OPERATIONS(['SONO', 'Sonographer'], [['DOC', 'Radiologist'], ['NURS', 'Nurse'], ['ADM', 'Admin']], run('RM', 'Room', 8)),
  speechlab: () => OPERATIONS(['SLP', 'Speech Pathologist'], [['CTRL', 'Control Room'], ['RES', 'Researcher'], ['ADM', 'Admin']], run('BTH', 'Booth', 8)),
  hearingaid: () => OPERATIONS(['AUD', 'Audiologist'], [['TECH', 'Technician'], ['NURS', 'Nurse'], ['ADM', 'Admin']], run('BTH', 'Booth', 8)),
  windfarm: () => OPERATIONS(['CTRL', 'Control'], [['OPER', 'Operator'], ['SUBS', 'Substation'], ['SAFE', 'Safety']], run('WTG', 'Turbine', 8), [['MET', 'Met Mast'], ['GRID', 'Grid'], ['MNT', 'Maintenance']]),
  powerplant: () => OPERATIONS(['CTRL', 'Control Room'], [['SHFT', 'Shift Supervisor'], ['TURB', 'Turbine'], ['SAFE', 'Safety']],
    [['GEN', 'Generator'], ['BOIL', 'Boiler'], ['COND', 'Condenser'], ['FEED', 'Feedwater'], ['XFMR', 'Transformer'], ['LUBE', 'Lube Oil'], ['CRNE', 'Crane'], ['CHEM', 'Chemistry']],
    [['GRID', 'Grid'], ['MNT', 'Maintenance'], ['FIRE', 'Fire']]),
  testmeters: () => OPERATIONS(['LEAD', 'Test Lead'], [['ENG', 'Engineer'], ['CAL', 'Calibration'], ['DATA', 'Data']], run('ARP', 'Test Meter', 8)),
  confsingle: () => MEETING, confdouble: () => MEETING, confmedium: () => MEETING, conflarge: () => MEETING, boardroom: () => MEETING,
  blank: () => ({ panels: fill([], 24, 'P', 'Panel'), ifb: fill([], 8, 'IFB', 'IFB') }),
};

/** who each panel's keys talk to: the lead everyone, the leads each other and the talent, the floor its lead and the
 *  director's second, the rest the leads; the talent's IFB from the lead, the producer and audio */
function keysOf(panels, ifb) {
  const mnemonic = (panelIndex) => panels[panelIndex][0];
  const lead = [0, 1, 2, 3].map(mnemonic), floor = panels.slice(4, 12).map((port) => port[0]), more = panels.slice(12).map((port) => port[0]);
  const talent = ifb.map((port) => port[0]);
  const keys = {};
  keys[mnemonic(0)] = [...lead.slice(1), ...floor, ...more.slice(0, 4), ...talent.slice(0, 4)];
  keys[mnemonic(1)] = [mnemonic(0), mnemonic(2), mnemonic(3), ...talent, ...more.slice(0, 2)];
  keys[mnemonic(2)] = [mnemonic(0), mnemonic(1), mnemonic(3), ...floor];
  keys[mnemonic(3)] = [mnemonic(0), mnemonic(1), mnemonic(2), ...talent, ...more.slice(0, 2)];
  for (const floorMnemonic of floor) keys[floorMnemonic] = [mnemonic(0), mnemonic(2), more[0]];
  for (const moreMnemonic of more) keys[moreMnemonic] = [mnemonic(0), mnemonic(1), mnemonic(2), mnemonic(3), ...more.filter((other) => other !== moreMnemonic).slice(0, 4)];
  return keys;
}

function showOf(placement) {
  const make = SHOW[placement.key] ?? BY_COLUMN[placement.col] ?? (placement.rack === 'venue' ? BY_COLUMN.VENUES : null);
  if (!make) return null;
  const { panels, ifb } = make(placement);
  if (panels.length !== 24 || ifb.length !== 8) throw new Error(`${placement.key}: ${panels.length} panels, ${ifb.length} talent`);
  const all = [...panels, ...ifb].map(([mnemonic, role]) => [String(mnemonic).toUpperCase().slice(0, 4), role]);
  const seen = new Set();
  for (const [mnemonic] of all) { if (seen.has(mnemonic)) throw new Error(`${placement.key}: ${mnemonic} twice in ${all.map((port) => port[0]).join(" ")}`); seen.add(mnemonic); }
  return {
    show: placement.name,
    ports: Object.fromEntries(all.map((port, portIndex) => [String(portIndex + 1), port])),
    keys: keysOf(all.slice(0, 24), all.slice(24)),
  };
}

let wrote = 0, kept = 0;
const FILES = readdirSync(PLACES_FOLDER).filter((folder) => !folder.startsWith('PLACE.')).flatMap((folder) => readdirSync(join(PLACES_FOLDER, folder)).filter((fileName) => /^(venue|sports|places)\..*\.json$/.test(fileName)));
for (const name of FILES.sort()) {
  const path = join(PLACES_FOLDER, name.split('.')[1].toUpperCase(), name);
  let text = readFileSync(path, 'utf8');
  const placement = JSON.parse(text);
  if (placement.intercom && flags.has('--keep')) { kept++; continue; }
  const show = showOf(placement);
  if (!show) { console.warn(`${name}: no template (col ${placement.col})`); continue; }
  // the show always last: a re-run cuts the old one off and writes it again
  const at = text.lastIndexOf(',\n "intercom":');
  if (at >= 0) text = text.slice(0, at) + '\n}\n';
  // one line a port and a key list (a show reads as a crew list)
  const rows = (table) => Object.entries(table).map(([key, value]) => `   ${JSON.stringify(key)}: ${JSON.stringify(value).replace(/","/g, '", "')}`).join(',\n');
  const block = `{\n  "show": ${JSON.stringify(show.show)},\n  "ports": {\n${rows(show.ports)}\n  },\n  "keys": {\n${rows(show.keys)}\n  }\n }`;
  text = text.replace(/\n}\s*$/, `,\n "intercom": ${block}\n}\n`);
  JSON.parse(text); // still a file
  if (!flags.has('--dry-run')) writeFileSync(path, text);
  wrote++;
}
// the sports with racks of their own (PLACE.<NAME>.WBSps.ca), no placement file: their show alone, shows/<view>.json
const OWN = { pingpong: ['PING PONG', 'UMPIRE'], hockey: ['HOCKEY', 'REF'], boxing: ['BOXING', 'REF'], tennis: ['TENNIS', 'UMPIRE'],
  swimming: ['SWIMMING', 'REFEREE'], bobsleigh: ['BOBSLEIGH', ''] };
mkdirSync(join(ROOT, 'shows'), { recursive: true });
for (const [key, [name, official]] of Object.entries(OWN)) {
  const path = join(ROOT, 'shows', `${key}.json`);
  if (flags.has('--keep') && existsSync(path)) { kept++; continue; }
  const show = showOf({ key, name, col: 'INDOOR', rack: 'sports', patch: official ? [{ name: official }] : [] });
  if (!flags.has('--dry-run')) writeFileSync(path, JSON.stringify({ key, name, intercom: show }, null, 1) + '\n');
  wrote++;
}
console.log(`${flags.has('--dry-run') ? 'would write' : 'wrote'} ${wrote} shows${kept ? `, kept ${kept}` : ''}`);
