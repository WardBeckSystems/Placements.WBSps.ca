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
 * Writes:  nothing (a temporary Chrome profile, removed); with --shots DIR a picture of each fault
 * Rerun:   safe
 * Needs:   Node 22+, Chrome or Chromium ($CHROME names another); this repo as the submodule of the XTM
 *
 * Usage (in the XTM):
 *     npx vite build --outDir /tmp/build --emptyOutDir
 *     node Placements.WBSps.ca/tools/check-set-labels.mjs --dir /tmp/build
 *     node Placements.WBSps.ca/tools/check-set-labels.mjs --dir /tmp/build --only arena,blank --shots /tmp/shots
 *
 * Exit: 0 all good, 1 a name covers another one, 2 a usage or start error.
 * Related: tools/check-looks.mjs of the XTM (its server and its Chrome), TEST.md
 */
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { openLook, serve, startChrome } from '../../tools/check-looks.mjs';

const { values: o } = parseArgs({ options: { dir: { type: 'string' }, only: { type: 'string' }, shots: { type: 'string' }, help: { type: 'boolean', short: 'h' } } });
if (o.help || !o.dir || !existsSync(join(o.dir, 'index.html'))) {
  console.log('usage: node Placements.WBSps.ca/tools/check-set-labels.mjs --dir BUILD [--only KEY,KEY] [--shots DIR]');
  process.exit(o.help ? 0 : 2);
}
if (o.shots) mkdirSync(o.shots, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = [{ width: 1920, height: 1100 }, { width: 1600, height: 900 }];
const index = JSON.parse(readFileSync(new URL('../index.json', import.meta.url), 'utf8'));
const only = o.only?.split(',');
/** The name of each placement, by "rack.key". Why: the set must be the one that the test picked. */
const PLACES = new URL('../Places/', import.meta.url);
const names = new Map(readdirSync(PLACES).flatMap((d) => (d.startsWith('PLACE.') ? [] : readdirSync(new URL(`${d}/`, PLACES)).filter((f) => /^(sports|places)\..*\.json$/.test(f)).map((f) => [f.slice(0, -5), JSON.parse(readFileSync(new URL(`${d}/${f}`, PLACES), 'utf8')).name]))));
/** Each set: its view, and the field to pick in it. */
const SETS = [
  ...['stage', 'arena', 'stadium', 'studio', 'gathering', 'audience', 'concerthall', 'openfield'].map((view) => ({ view, key: view })),
  ...['sports', 'places'].flatMap((view) => index[view].order.map((field) => ({ view, field, key: field }))),
].filter((s) => !only || only.includes(s.key));

/** Looks at the set of `view`: its size, its texts, its accessible name. Null until it is drawn. */
const LOOK = (view) => `(()=>{const c=document.querySelector('#${view}Stage canvas');return c?.xtmTexts&&c.width>300?{w:c.width,h:c.height,label:c.getAttribute('aria-label')??'',t:c.xtmTexts}:null})()`;

/** Gives the faults of one set. */
function faults({ w, h, label, t }, view) {
  const bad = [], px = (b) => [b.x0, b.y0, b.x1, b.y1].map(Math.round).join(',');
  t.forEach((a, i) => {
    if (![a.x0, a.y0, a.x1, a.y1].every(Number.isFinite)) { bad.push(`"${a.s}" has no place`); return; }
    if (a.x0 < -1 || a.y0 < -1 || a.x1 > w + 1 || a.y1 > h + 1) bad.push(`"${a.s}" is cut at the edge (${px(a)} in ${w}x${h})`);
    for (const b of t.slice(i + 1)) if (a.x0 + 1 < b.x1 && b.x0 + 1 < a.x1 && a.y0 + 1 < b.y1 && b.y0 + 1 < a.y1) bad.push(`"${a.s}" and "${b.s}" (${px(a)} / ${px(b)})`);
  });
  if (view === 'stage') return bad; // (no intercom on it)
  const long = t.filter((x) => x.s.startsWith('ANNOUNCER ') && /\d$/.test(x.s)).length, short = t.filter((x) => /^ANN \d$/.test(x.s)).length;
  if (long + short !== 8 || (long && short)) bad.push(`${long} turrets say ANNOUNCER and ${short} say ANN, want 8 of one kind`);
  for (let n = 1; n <= 8; n++) if (!label.includes(`ANNOUNCER ${n}`) || !label.includes(`PANEL ${n}`)) { bad.push(`the accessible name has no ANNOUNCER ${n} or PANEL ${n}`); break; }
  return bad;
}

const server = await serve(resolve(o.dir)), base = `http://127.0.0.1:${server.address().port}/`;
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
          await page.run(`(()=>{const b=document.querySelector('#${view}Stage .vn-demo');if(b&&(b.getAttribute('aria-pressed')==='true')!==${demo})b.click()})()`);
          await sleep(250); // (the new set and its names are drawn)
          let s = null;
          for (let i = 0; i < 100 && !s; i++) { s = await page.run(LOOK(view)); if (!s) await sleep(100); }
          const bad = s ? faults(s, view) : ['the set was not drawn'], want = field && names.get(`${view}.${field}`);
          if (s && field && s.label.split('; ')[0] !== want) bad.unshift(`the set is ${s.label.split('; ')[0]}, want ${want}`);
          looked++;
          if (!bad.length) continue;
          failed++;
          console.log(`✘ ${view}${field ? `/${field}` : ''} ${size.width}x${size.height}${demo ? ' DEMO' : ''}: ${bad.length}\n    ${bad.slice(0, 6).join('\n    ')}`);
          if (o.shots) await page.shot(join(o.shots, `${key}-${size.width}${demo ? '-demo' : ''}.png`));
        }
      } catch (e) { failed++; console.log(`✘ ${view}${field ? `/${field}` : ''} ${size.width}x${size.height}: ${e.message}`); }
    }
    for (const e of new Set(page.errors)) { failed++; console.log(`✘ script error: ${e}`); }
    await page.close();
  }
} finally { await chrome?.close(); server.close(); }
console.log(`${failed ? '✘' : '✔'} names on the set: ${SETS.length} placements, ${looked} looks, ${failed} with a fault`);
process.exit(failed ? 1 : 0);
