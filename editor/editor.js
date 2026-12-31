/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The placements' online browser and editor (user, 2026-12-09: "a tool in here that is an online editor and browser
 * of these"). The repository's own Pages site: every placement file (Places/<KEY>/*.json, in index.json's order), its floor drawn
 * from above in metres, its patch list beside it.
 *
 *   browse   the racks across the top, the columns down the left, a search over names and channels (#<file> in the URL (Uniform Resource Locator))
 *   edit     any cell of the patch list; drag a mark on the plan to move it; + CHANNEL; JSON (JavaScript Object Notation) edits the whole file
 *   check    the same rules as XTM (Ward-Beck XTM console) tools/check-places.mjs, live: 16 positions, known microphones, the talent's turrets in order
 *   keep     edits are drafts in this browser until DOWNLOAD (the file) or COMMIT (to GitHub, with your own token:
 *            a fine-grained token with Contents read/write on this repository, kept until this browser tab closes: access-token.js)
 */

import { forgetOldToken, forgetToken, keepToken, readToken } from './access-token.js';

const REPOSITORY = 'WardBeckSystems/Placements.WBSps.ca';
const MICROPHONES = ['Shotgun', 'Ambience condenser', 'Radio lavalier', 'Boundary', 'MEMS capsule', 'Desk dynamic', 'Line in (DI)',
  'Line in (radio / comms)', 'Small-diaphragm condenser', 'Measurement condenser', 'Vocal dynamic', 'Large-diaphragm condenser',
  'Hydrophone', 'Instrument dynamic', 'Parabolic dish', 'Infrasound sensor', 'Commentary headset', 'Handheld reporter', 'Gooseneck condenser'];
const PATTERNS = ['omni', 'cardioid', 'super-cardioid', 'half-cardioid', 'narrow', '—'];
const AT = ['', 'ANNOUNCER BOOTH', 'FIELD LEVEL', 'FIELD OF PLAY', 'ON THE WALL', 'ON A STAND', 'OVER THE FAR END'];
/** the set's paints (@name) as the XTM's light theme has them */
const PAINT = { screen: '#fff', floor: '#e9e6dd', board: '#b9b4a6', edge: '#55524a', drop: '#00000022', ink: '#1d1f24', legend: '#6d6a62',
  live: '#d94a1a', pick: '#d94a1a', off: '#aaa', spk: '#333', field: '#cfe3c8', seat: '#9aa3ad', glass: '#bcd7e688' };
const MARK = { pos: '#ffffff', 'ANNOUNCER BOOTH': '#f2c230', 'FIELD LEVEL': '#f29a30', 'FIELD OF PLAY': '#7fb3e6', 'ON THE WALL': '#e6d27f', 'ON A STAND': '#e6d27f', 'OVER THE FAR END': '#e6d27f' };

const $ = (selector) => document.querySelector(selector);
const files = new Map();      // name → { data, original (text), originalCompact (once compared) }
let index, rack = 'sports', current = '', selected = -1, raw = false;

const paint = (paintName, fallback = 'none') => (paintName ? (paintName.startsWith('@') ? PAINT[paintName.slice(1)] ?? '#999' : paintName) : fallback);
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const text = (data) => JSON.stringify(data, null, 1) + '\n';
const draftKey = (fileName) => `placements.draft.${fileName}`;
const status = (message) => { $('#status').textContent = message; };

// ───────────── load ─────────────

async function load() {
  index = await (await fetch('index.json', { cache: 'no-store' })).json();
  const names = [...index.sports.order.map((key) => `sports.${key}.json`), ...index.places.order.map((key) => `places.${key}.json`), ...index.venues.map((key) => `venue.${key}.json`)];
  status(`loading ${names.length} …`);
  await Promise.all(names.map(async (fileName) => {
    const fileText = await (await fetch(`Places/${fileName.split('.')[1].toUpperCase()}/${fileName}`, { cache: 'no-store' })).text();
    const draft = localStorage.getItem(draftKey(fileName));
    files.set(fileName, { data: JSON.parse(draft ?? fileText), original: fileText });
  }));
  status('');
  $('#racks').innerHTML = ['sports', 'places', 'venues'].map((rackName) => `<button data-r="${rackName}">${rackName.toUpperCase()}</button>`).join('');
  $('#racks').onclick = (clickEvent) => { const rackName = clickEvent.target.dataset?.r; if (rackName) { rack = rackName; list(); } };
  const hashName = decodeURIComponent(location.hash.slice(1));
  if (files.has(hashName)) { rack = hashName.startsWith('venue.') ? 'venues' : hashName.split('.')[0]; open(hashName); } else { list(); open(firstOf(rack)); }
}

const firstOf = (rackName) => (rackName === 'venues' ? `venue.${index.venues[0]}.json` : `${rackName}.${index[rackName].order[0]}.json`);
const dirty = (fileName) => { const file = files.get(fileName); file.originalCompact ??= JSON.stringify(JSON.parse(file.original)); return JSON.stringify(file.data) !== file.originalCompact; };

// ───────────── the list ─────────────

function list() {
  document.querySelectorAll('#racks button').forEach((button) => button.classList.toggle('on', button.dataset.r === rack));
  const query = $('#find').value.trim().toUpperCase();
  const hit = (fileName) => { if (!query) return true; const data = files.get(fileName).data; return `${data.key} ${data.name}`.toUpperCase().includes(query) || data.patch.some((patchRow) => `${patchRow.name} ${patchRow.mic} ${patchRow.role ?? ''}`.toUpperCase().includes(query)); };
  let html = '';
  const link = (fileName) => `<a data-f="${escapeHtml(fileName)}" class="${fileName === current ? 'on' : ''}${dirty(fileName) ? ' dirty' : ''}">${escapeHtml(files.get(fileName).data.name ?? files.get(fileName).data.key)}</a>`;
  if (rack === 'venues') html = index.venues.map((key) => `venue.${key}.json`).filter(hit).map(link).join('');
  else for (const column of index[rack].columns) {
    const fileNames = index[rack].order.map((key) => `${rack}.${key}.json`).filter((fileName) => files.get(fileName)?.data.col === column && hit(fileName));
    if (fileNames.length) html += `<h4>${escapeHtml(column)}</h4>` + fileNames.map(link).join('');
  }
  $('#list').innerHTML = html || '<h4>NOTHING FOUND</h4>';
}
$('#list').onclick = (clickEvent) => { const fileName = clickEvent.target.dataset?.f; if (fileName) open(fileName); };
$('#find').oninput = list;

function open(fileName) {
  if (!files.has(fileName)) return;
  current = fileName; selected = -1; history.replaceState(null, '', `#${fileName}`);
  list(); draw(); table(); check();
  const data = files.get(fileName).data;
  $('#what').textContent = `${fileName} · ${data.what ?? ''}`;
}

// ───────────── the plan ─────────────

let view = null;
const metres = (data, patchRow) => (data.half ? [patchRow.x * data.half[0], patchRow.y * data.half[1]] : [patchRow.x * 10, patchRow.y * 10]);

function shape(floorShape) {
  // The floor comes from a placement file, a draft or the JSON box: a "number" there can be any text, so each value that goes into markup as it is gets escaped.
  const fill = escapeHtml(paint(floorShape.fill)), stroke = escapeHtml(paint(floorShape.stroke)), strokeWidth = escapeHtml(floorShape.w ?? 0.6);
  const points = (pointList) => pointList.map(([across, ahead]) => `${escapeHtml(across)},${-ahead}`).join(' ');
  switch (floorShape.t) {
    case 'rect': case 'box': return `<rect x="${floorShape.at[0] - floorShape.size[0] / 2}" y="${-floorShape.at[1] - floorShape.size[1] / 2}" width="${escapeHtml(floorShape.size[0])}" height="${escapeHtml(floorShape.size[1])}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" vector-effect="non-scaling-stroke"/>`;
    case 'poly': return `<polygon points="${points(floorShape.pts)}" fill="${fill}" stroke="${stroke}" vector-effect="non-scaling-stroke"/>`;
    case 'line': return `<poly${floorShape.close ? 'gon' : 'line'} points="${points(floorShape.pts)}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" vector-effect="non-scaling-stroke"/>`;
    case 'wall': return `<polyline points="${points(floorShape.pts)}" fill="none" stroke="${stroke === 'none' ? fill : stroke}" stroke-width="3" vector-effect="non-scaling-stroke"/>`;
    case 'path': return `<polyline points="${points(floorShape.pts)}" fill="none" stroke="${fill}" stroke-width="${escapeHtml(floorShape.width)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'circle': return `<ellipse cx="${escapeHtml(floorShape.at[0])}" cy="${-floorShape.at[1]}" rx="${escapeHtml(floorShape.r)}" ry="${escapeHtml(floorShape.rz ?? floorShape.r)}" fill="${fill}" stroke="${stroke}" vector-effect="non-scaling-stroke"/>`;
    case 'track': {
      const outerRadius = floorShape.r + floorShape.width, along = floorShape.along ?? 'x', roundedRectangle = (radius) => (along === 'x'
        ? `<rect x="${floorShape.at[0] - floorShape.straight / 2 - radius}" y="${-floorShape.at[1] - radius}" width="${escapeHtml(floorShape.straight + 2 * radius)}" height="${2 * radius}" rx="${escapeHtml(radius)}"`
        : `<rect x="${floorShape.at[0] - radius}" y="${-floorShape.at[1] - floorShape.straight / 2 - radius}" width="${2 * radius}" height="${escapeHtml(floorShape.straight + 2 * radius)}" rx="${escapeHtml(radius)}"`);
      return `${roundedRectangle(outerRadius)} fill="${fill}"/>${roundedRectangle(floorShape.r)} fill="${escapeHtml(paint(floorShape.infield ?? '@field'))}"/>`;
    }
    case 'lanes': case 'grid': {
      const [across, ahead] = floorShape.at, [width, depth] = floorShape.size; let html = '';
      if (floorShape.t === 'lanes') for (let lane = 1; lane < floorShape.n; lane++) html += floorShape.along === 'x' ? `<line x1="${across - width / 2}" x2="${escapeHtml(across + width / 2)}" y1="${-(ahead - depth / 2 + (depth * lane) / floorShape.n)}" y2="${-(ahead - depth / 2 + (depth * lane) / floorShape.n)}"/>` : `<line y1="${-ahead - depth / 2}" y2="${-ahead + depth / 2}" x1="${across - width / 2 + (width * lane) / floorShape.n}" x2="${across - width / 2 + (width * lane) / floorShape.n}"/>`;
      else { for (let lineAcross = across - width / 2; lineAcross <= across + width / 2 + 1e-6; lineAcross += floorShape.step) html += `<line x1="${lineAcross}" x2="${lineAcross}" y1="${-ahead - depth / 2}" y2="${-ahead + depth / 2}"/>`; for (let lineAhead = ahead - depth / 2; lineAhead <= ahead + depth / 2 + 1e-6; lineAhead += floorShape.step) html += `<line x1="${across - width / 2}" x2="${escapeHtml(across + width / 2)}" y1="${-lineAhead}" y2="${-lineAhead}"/>`; }
      return `<g stroke="${stroke}" stroke-width="${strokeWidth}" vector-effect="non-scaling-stroke">${html}</g>`;
    }
    case 'stands': return '';
    case 'text': return `<text x="${escapeHtml(floorShape.at[0])}" y="${-floorShape.at[1]}" font-size="${escapeHtml(floorShape.size)}" text-anchor="middle" fill="${escapeHtml(paint(floorShape.fill ?? '@ink'))}">${escapeHtml(floorShape.s)}</text>`;
    default: return '';
  }
}

function draw(keepView = false) {
  const data = files.get(current).data, svg = $('#svg');
  const halfAcross = data.half?.[0] ?? 10, halfAhead = data.half?.[1] ?? 10;
  if (!keepView || !view) {
    // the field and every mark in view
    const points = data.patch.map((patchRow) => metres(data, patchRow));
    const acrosses = [...points.map((point) => point[0]), -halfAcross, halfAcross], aheads = [...points.map((point) => point[1]), -halfAhead * 0.15, halfAhead];
    const pad = Math.max(halfAcross, halfAhead) * 0.08;
    view = [Math.min(...acrosses) - pad, -Math.max(...aheads) - pad, Math.max(...acrosses) - Math.min(...acrosses) + 2 * pad, Math.max(...aheads) - Math.min(...aheads) + 2 * pad];
  }
  svg.setAttribute('viewBox', view.join(' '));
  const radius = Math.max(view[2], view[3]) * 0.011;
  const stands = (data.floor ?? []).filter((floorShape) => floorShape.t === 'stands').map((floorShape) => floorShape.shape === 'oval'
    ? `<ellipse rx="${halfAcross * floorShape.to}" ry="${halfAhead * floorShape.to}" fill="#e3e0d6"/><ellipse rx="${halfAcross * floorShape.from}" ry="${halfAhead * floorShape.from}" fill="#fff"/>`
    : `<rect x="${-halfAcross * floorShape.to}" y="${-halfAhead * floorShape.to}" width="${2 * halfAcross * floorShape.to}" height="${2 * halfAhead * floorShape.to}" fill="#e3e0d6"/><rect x="${-halfAcross * floorShape.from}" y="${-halfAhead * floorShape.from}" width="${2 * halfAcross * floorShape.from}" height="${2 * halfAhead * floorShape.from}" fill="#fff"/>`).join('');
  // the pan's reach (the circle of x² + y² = 1, in metres) and the listener
  const reach = `<ellipse rx="${escapeHtml(halfAcross)}" ry="${escapeHtml(halfAhead)}" fill="none" stroke="#c9c6bd" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>`
    + `<path d="M${-radius * 1.4} ${radius * 1.2} L${radius * 1.4} ${radius * 1.2} L0 ${-radius * 1.4}Z" fill="#1d1f24"/>`;
  const marks = data.patch.map((patchRow, rowIndex) => {
    const [across, ahead] = metres(data, patchRow), fill = rowIndex < 16 ? MARK.pos : MARK[patchRow.at] ?? '#ddd';
    return `<g class="mark${rowIndex === selected ? ' sel' : ''}" data-i="${rowIndex}" transform="translate(${across} ${-ahead})"><circle r="${radius}" fill="${fill}"/>`
      + `<text x="0" y="${radius * 0.35}" font-size="${radius}" text-anchor="middle" style="stroke-width:${radius * 0.25}px">${escapeHtml(patchRow.ch)}</text>`
      + `<text x="${radius * 1.4}" y="${-radius * 0.6}" font-size="${radius * 1.05}" style="stroke-width:${radius * 0.3}px">${escapeHtml(patchRow.name)}${patchRow.box ? ` → ${escapeHtml(patchRow.box)}` : ''}</text></g>`;
  }).join('');
  svg.innerHTML = stands + (data.floor ?? []).map(shape).join('') + reach + marks;
}

// drag a mark (moves it), drag the paper (pans), the wheel (zooms)
let drag = null;
const toWorld = (pointerEvent) => { const screenPoint = $('#svg').createSVGPoint(); screenPoint.x = pointerEvent.clientX; screenPoint.y = pointerEvent.clientY; const worldPoint = screenPoint.matrixTransform($('#svg').getScreenCTM().inverse()); return [worldPoint.x, -worldPoint.y]; };
$('#svg').addEventListener('pointerdown', (pointerEvent) => {
  const markElement = pointerEvent.target.closest('.mark');
  $('#svg').setPointerCapture(pointerEvent.pointerId);
  if (markElement) { select(+markElement.dataset.i); drag = { rowIndex: +markElement.dataset.i }; }
  else drag = { pan: toWorld(pointerEvent) };
});
$('#svg').addEventListener('pointermove', (pointerEvent) => {
  if (!drag) return;
  const [across, ahead] = toWorld(pointerEvent), data = files.get(current).data;
  if (drag.pan) { view[0] -= across - drag.pan[0]; view[1] += ahead - drag.pan[1]; $('#svg').setAttribute('viewBox', view.join(' ')); return; }
  const patchRow = data.patch[drag.rowIndex], halfAcross = data.half?.[0] ?? 10, halfAhead = data.half?.[1] ?? 10;
  patchRow.x = +(across / halfAcross).toFixed(3); patchRow.y = +(ahead / halfAhead).toFixed(3);
  edited(false);
});
$('#svg').addEventListener('pointerup', () => { if (drag && !drag.pan) table(); drag = null; });
$('#svg').addEventListener('wheel', (wheelEvent) => {
  wheelEvent.preventDefault();
  const [across, ahead] = toWorld(wheelEvent), zoom = wheelEvent.deltaY > 0 ? 1.15 : 1 / 1.15;
  view = [across - (across - view[0]) * zoom, -ahead - (-ahead - view[1]) * zoom, view[2] * zoom, view[3] * zoom];
  $('#svg').setAttribute('viewBox', view.join(' '));
}, { passive: false });
$('#svg').addEventListener('dblclick', () => draw());

// ───────────── the patch list ─────────────

function table() {
  const data = files.get(current).data;
  const options = (choices, value) => [...new Set([value ?? '', ...choices])].map((choice) => `<option${choice === (value ?? '') ? ' selected' : ''}>${escapeHtml(choice)}</option>`).join('');
  let html = '<tr><th>CH</th><th>NAME</th><th>MIC</th><th>PATTERN</th><th>X</th><th>Y</th><th>AT</th><th>TURRET</th><th></th></tr>';
  let group = '';
  data.patch.forEach((patchRow, rowIndex) => {
    const rowGroup = rowIndex < 16 ? 'POSITIONS' : patchRow.at ?? 'MORE';
    if (rowGroup !== group) { group = rowGroup; html += `<tr class="group"><td colspan="9">${escapeHtml(rowGroup)}</td></tr>`; }
    html += `<tr data-i="${rowIndex}" class="${rowIndex === selected ? 'sel' : ''}"><td class="n">${escapeHtml(patchRow.ch)}</td>`
      + `<td><input data-k="name" value="${escapeHtml(patchRow.name)}" maxlength="12" title="${escapeHtml(patchRow.role ?? '')}"></td>`
      + `<td><select data-k="mic">${options(MICROPHONES, patchRow.mic)}</select></td><td><select data-k="pattern">${options(PATTERNS, patchRow.pattern)}</select></td>`
      + `<td><input class="xy" data-k="x" type="number" step="0.01" value="${escapeHtml(patchRow.x)}"></td><td><input class="xy" data-k="y" type="number" step="0.01" value="${escapeHtml(patchRow.y)}"></td>`
      + `<td>${rowIndex < 16 ? '' : `<select data-k="at">${options(AT, patchRow.at)}</select>`}</td>`
      + `<td><input data-k="box" value="${escapeHtml(patchRow.box ?? '')}" placeholder="—" title="its M7886 announcer turret (any talent that talks), then the console"></td>`
      + `<td>${rowIndex < 16 ? '' : `<button class="del" title="Remove this channel">✕</button>`}</td></tr>`;
  });
  $('#patch').innerHTML = html;
}
$('#patch').addEventListener('input', (inputEvent) => {
  const field = inputEvent.target.dataset.k, rowIndex = +inputEvent.target.closest('tr').dataset.i, patchRow = files.get(current).data.patch[rowIndex];
  if (!field) return;
  let value = inputEvent.target.value;
  if (field === 'x' || field === 'y') value = +value;
  if (field === 'name') value = value.toUpperCase();
  if ((field === 'box' || field === 'at') && !value) delete patchRow[field]; else patchRow[field] = value;
  if (field === 'box') { if (value) patchRow.to = 'CONSOLE'; }
  edited(false);
});
$('#patch').addEventListener('click', (clickEvent) => {
  const tableRow = clickEvent.target.closest('tr[data-i]');
  if (!tableRow) return;
  if (clickEvent.target.classList.contains('del')) { const data = files.get(current).data; data.patch.splice(+tableRow.dataset.i, 1); data.patch.forEach((patchRow, rowIndex) => { patchRow.ch = rowIndex + 1; }); selected = -1; edited(); return; }
  select(+tableRow.dataset.i);
});
function select(rowIndex) {
  selected = rowIndex;
  document.querySelectorAll('#patch tr[data-i]').forEach((tableRow) => tableRow.classList.toggle('sel', +tableRow.dataset.i === rowIndex));
  document.querySelectorAll('.mark').forEach((markElement) => markElement.classList.toggle('sel', +markElement.dataset.i === rowIndex));
  document.querySelector(`#patch tr[data-i="${rowIndex}"]`)?.scrollIntoView({ block: 'nearest' });
}
$('#add').onclick = () => {
  const data = files.get(current).data;
  data.patch.push({ ch: data.patch.length + 1, name: `CH ${data.patch.length + 1}`, mic: 'Radio lavalier', pattern: 'omni', x: 0, y: 0.5, at: data.rack === 'sports' ? 'FIELD OF PLAY' : undefined, to: 'CONSOLE' });
  selected = data.patch.length - 1; edited();
};

// ───────────── edits, checks, keeping ─────────────

function edited(redrawTable = true) {
  const file = files.get(current);
  localStorage.setItem(draftKey(current), text(file.data));
  if (!dirty(current)) localStorage.removeItem(draftKey(current));
  draw(true); if (redrawTable) table(); check(); list();
  if (raw) $('#json').value = text(file.data);
}

/** XTM tools/check-places.mjs, on the one file */
function check() {
  const data = files.get(current).data, out = [];
  if (!Array.isArray(data.patch) || data.patch.length < 16) out.push(`${data.patch?.length ?? 0} channels (16 or more)`);
  (data.patch ?? []).forEach((patchRow, rowIndex) => {
    if (patchRow.ch !== rowIndex + 1) out.push(`channel ${rowIndex + 1} numbered ${patchRow.ch}`);
    if (!patchRow.name) out.push(`channel ${rowIndex + 1} has no name`);
    else if (patchRow.name.length > 8) out.push(`channel ${rowIndex + 1} ${patchRow.name}: 8 letters at most`);
    if (!MICROPHONES.includes(patchRow.mic)) out.push(`channel ${rowIndex + 1}: unknown mic ${patchRow.mic}`);
    if (rowIndex < 16 && patchRow.x * patchRow.x + patchRow.y * patchRow.y > 1.0001) out.push(`channel ${rowIndex + 1} ${patchRow.name}: outside the circle`);
    if (rowIndex >= 16 && (!AT.includes(patchRow.at) || !patchRow.at || patchRow.to !== 'CONSOLE')) out.push(`channel ${rowIndex + 1} ${patchRow.name}: where it is (AT) and to the CONSOLE`);
  });
  const boxes = (data.patch ?? []).filter((patchRow) => patchRow.box).map((patchRow) => patchRow.box);
  if (boxes.some((box, boxIndex) => box !== `M7886 ${boxIndex + 1}`) || boxes.length > 8) out.push(`turrets out of order: ${boxes.join(', ')} (M7886 1 … 8, each once)`);
  $('#faults').innerHTML = out.map(escapeHtml).join('<br>');
  return !out.length;
}

$('#raw').onclick = () => {
  raw = !raw;
  $('#raw').classList.toggle('on', raw);
  $('#json').hidden = !raw; $('#patch').hidden = raw;
  if (raw) $('#json').value = text(files.get(current).data);
};
$('#json').oninput = () => {
  try { files.get(current).data = JSON.parse($('#json').value); $('#json').style.color = ''; edited(false); } catch { $('#json').style.color = '#d94a1a'; }
};

$('#dl').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text(files.get(current).data)], { type: 'application/json' }));
  link.download = current; link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
};

/** Asks for one line of text in a window of this page. Gives null on Cancel or Escape. Why: not the browser's own box. */
function askText(question, initial = '') {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog'), form = document.createElement('form'), title = document.createElement('p'), field = document.createElement('input');
    form.method = 'dialog';
    title.textContent = question;
    field.value = initial;
    field.setAttribute('aria-label', question);
    field.style.cssText = 'display:block;width:min(70vw,420px);margin-bottom:8px';
    const key = (text, value) => { const button = document.createElement('button'); button.value = value; button.textContent = text; return button; };
    form.append(title, field, key('OK', 'ok'), key('Cancel', ''));
    dialog.append(form);
    dialog.addEventListener('close', () => { dialog.remove(); resolve(dialog.returnValue === 'ok' ? field.value : null); });
    document.body.append(dialog);
    dialog.showModal();
    field.select();
  });
}

$('#commit').onclick = async () => {
  if (!dirty(current)) { status('nothing changed'); return; }
  if (!check() && !confirm('This file has faults (in red). Commit it anyway?')) return;
  let token = readToken();
  if (!token) {
    token = await askText(`A GitHub token with Contents read/write on ${REPOSITORY} (kept until this tab closes):`) ?? '';
    if (!token) return;
    keepToken(token);
  }
  const message = await askText('What changed?', `${current}: edited in the placements editor`);
  if (!message) return;
  const api = `https://api.github.com/repos/${REPOSITORY}/contents/Places/${current.split('.')[1].toUpperCase()}/${current}`, headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };
  status('committing …');
  try {
    const now = await fetch(`${api}?ref=main`, { headers, cache: 'no-store' });
    if (now.status === 401) { forgetToken(); throw new Error('token refused'); }
    const sha = (await now.json()).sha;
    const body = text(files.get(current).data), base64Content = btoa(String.fromCharCode(...new TextEncoder().encode(body)));
    const response = await fetch(api, { method: 'PUT', headers, body: JSON.stringify({ message, content: base64Content, sha, branch: 'main' }) });
    if (!response.ok) throw new Error(`${response.status} ${(await response.json()).message ?? ''}`);
    Object.assign(files.get(current), { original: body, originalCompact: undefined }); localStorage.removeItem(draftKey(current));
    status('committed'); list();
  } catch (commitError) { status(`not committed: ${commitError.message}`); }
};

window.addEventListener('hashchange', () => { const hashName = decodeURIComponent(location.hash.slice(1)); if (hashName !== current && files.has(hashName)) open(hashName); });
forgetOldToken();
load();
