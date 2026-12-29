#!/usr/bin/env node
/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The names on the set of the M456: in no placement does a name cover another one, and none is cut at the edge.
 *
 * Why: along the front of a set the names of the announcers ran into each other (a fault report, 2026-12-17). The set
 * lays its names out in one place (the XTM's src/modules/venue/set-labels.ts); this test looks at what it wrote.
 *
 * What it does: it serves a built XTM on a random port and opens it in its own headless Chrome, with the Audio Tap
 * blocked. At 1920 x 1100 and 1600 x 900 it shows each venue, each sport and each place, at rest and with DEMO on (a name on
 * every column), reads the texts of the set (canvas.xtmTexts) and compares their boxes. It also wants one length of
 * name for all the turrets (ANNOUNCER n or ANN n), and the whole names in the accessible name of the set.
 *
 * Reads:   the build (--dir), ../index.json
 * Writes:  nothing (a temporary Chrome profile, removed); with --shots FOLDER a picture of each fault
 * Rerun:   safe
 * Needs:   Node 22+, Chrome or Chromium ($CHROME names another); this repository as the submodule of the XTM (Ward-Beck XTM console)
 *
 * Usage (in the XTM):
 *     npx vite build --outDir /tmp/build --emptyOutDir
 *     node SUB MODULE - Placements.WBSps.ca/tools/check-set-labels.mjs --dir /tmp/build
 *     node SUB MODULE - Placements.WBSps.ca/tools/check-set-labels.mjs --dir /tmp/build --only arena,blank --shots /tmp/shots
 *
 * Exit: 0 all good, 1 a name covers another one, 2 a usage or start error.
 * Related: tools/check-looks.mjs of the XTM (its server and its Chrome), TEST.md
 */
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { openLook, serve, startChrome } from '../../tools/check-looks.mjs';

const { values: options } = parseArgs({ options: { dir: { type: 'string' }, only: { type: 'string' }, shots: { type: 'string' }, help: { type: 'boolean', short: 'h' } } });
if (options.help || !options.dir || !existsSync(join(options.dir, 'index.html'))) {
  console.log('usage: node SUB MODULE - Placements.WBSps.ca/tools/check-set-labels.mjs --dir BUILD [--only KEY,KEY] [--shots FOLDER]');
  process.exit(options.help ? 0 : 2);
}
if (options.shots) mkdirSync(options.shots, { recursive: true });
const sleep = (milliseconds) => new Promise((resolveSleep) => setTimeout(resolveSleep, milliseconds));
const SIZES = [{ width: 1920, height: 1100 }, { width: 1600, height: 900 }];
const index = JSON.parse(readFileSync(new URL('../index.json', import.meta.url), 'utf8'));
const only = options.only?.split(',');
/** The name of each placement, by "rack.key". Why: the set must be the one that the test picked. */
const PLACES = new URL('../Places/', import.meta.url);
const names = new Map(readdirSync(PLACES).flatMap((folder) => (folder.startsWith('PLACE.') ? [] : readdirSync(new URL(`${folder}/`, PLACES)).filter((fileName) => /^(sports|places)\..*\.json$/.test(fileName)).map((fileName) => [fileName.slice(0, -5), JSON.parse(readFileSync(new URL(`${folder}/${fileName}`, PLACES), 'utf8')).name]))));
/** Each set: its view, and the field to pick in it. */
const SETS = [
  ...['stage', 'arena', 'stadium', 'studio', 'gathering', 'audience', 'concerthall', 'openfield'].map((view) => ({ view, key: view })),
  ...['sports', 'places'].flatMap((view) => index[view].order.map((field) => ({ view, field, key: field }))),
].filter((set) => !only || only.includes(set.key));

/** Looks at the set of `view`: its size, its texts, its accessible name. Null until it is drawn. */
const LOOK = (view) => `(()=>{const canvas=document.querySelector('#${view}Stage canvas');return canvas?.xtmTexts&&canvas.width>300?{width:canvas.width,height:canvas.height,label:canvas.getAttribute('aria-label')??'',texts:canvas.xtmTexts}:null})()`;

/** Gives the faults of one set. */
function faults({ width, height, label, texts }, view) {
  const bad = [], pixels = (box) => [box.left, box.top, box.right, box.bottom].map(Math.round).join(',');
  texts.forEach((text, textIndex) => {
    if (![text.left, text.top, text.right, text.bottom].every(Number.isFinite)) { bad.push(`"${text.text}" has no place`); return; }
    if (text.left < -1 || text.top < -1 || text.right > width + 1 || text.bottom > height + 1) bad.push(`"${text.text}" is cut at the edge (${pixels(text)} in ${width}x${height})`);
    for (const other of texts.slice(textIndex + 1)) if (text.left + 1 < other.right && other.left + 1 < text.right && text.top + 1 < other.bottom && other.top + 1 < text.bottom) bad.push(`"${text.text}" and "${other.text}" (${pixels(text)} / ${pixels(other)})`);
  });
  if (view === 'stage') return bad; // (no intercom on it)
  const long = texts.filter((text) => text.text.startsWith('ANNOUNCER ') && /\d$/.test(text.text)).length, short = texts.filter((text) => /^ANN \d$/.test(text.text)).length;
  // a label only for a turret inside the window (2026-12-20: labels only for what the window shows): on a long course
  // (road cycling, biathlon, ski mountaineering …) one or two of the 8 turrets are outside it, so up to 8, never none
  if (long + short > 8 || !(long + short) || (long && short)) bad.push(`${long} turrets say ANNOUNCER and ${short} say ANN, want 1 to 8 of one kind`);
  for (let turret = 1; turret <= 8; turret++) if (!label.includes(`ANNOUNCER ${turret}`) || !label.includes(`PANEL ${turret}`)) { bad.push(`the accessible name has no ANNOUNCER ${turret} or PANEL ${turret}`); break; }
  return bad;
}

const server = await serve(resolve(options.dir)), base = `http://127.0.0.1:${server.address().port}/`;
let chrome, failed = 0, looked = 0;
try {
  chrome = await startChrome();
  for (const size of SIZES) {
    const page = await openLook(chrome, base, 'wbs-ca', true, size);
    let at = '';
    for (const { view, field, key } of SETS) {
      try {
        if (view !== at) { await page.open(view); at = view; }
        if (field) await page.run(`document.querySelector('#${view}Stage canvas').xtmTexts=null,window.dispatchEvent(new CustomEvent('xtm-pick',{detail:{view:'${view}',field:'${field}'}}))`);
        for (const demo of [false, true]) {
          await page.run(`(()=>{const button=document.querySelector('#${view}Stage .vn-demo');if(button&&(button.getAttribute('aria-pressed')==='true')!==${demo})button.click()})()`);
          await sleep(250); // (the new set and its names are drawn)
          let look = null;
          for (let attempt = 0; attempt < 100 && !look; attempt++) { look = await page.run(LOOK(view)); if (!look) await sleep(100); }
          const bad = look ? faults(look, view) : ['the set was not drawn'], want = field && names.get(`${view}.${field}`);
          if (look && field && look.label.split('; ')[0] !== want) bad.unshift(`the set is ${look.label.split('; ')[0]}, want ${want}`);
          looked++;
          if (!bad.length) continue;
          failed++;
          console.log(`✘ ${view}${field ? `/${field}` : ''} ${size.width}x${size.height}${demo ? ' DEMO' : ''}: ${bad.length}\n    ${bad.slice(0, 6).join('\n    ')}`);
          if (options.shots) await page.shot(join(options.shots, `${key}-${size.width}${demo ? '-demo' : ''}.png`));
        }
      } catch (lookError) { failed++; console.log(`✘ ${view}${field ? `/${field}` : ''} ${size.width}x${size.height}: ${lookError.message}`); }
    }
    for (const scriptError of new Set(page.errors)) { failed++; console.log(`✘ script error: ${scriptError}`); }
    await page.close();
  }
} finally { await chrome?.close(); server.close(); }
console.log(`${failed ? '✘' : '✔'} names on the set: ${SETS.length} placements, ${looked} looks, ${failed} with a fault`);
process.exit(failed ? 1 : 0);
