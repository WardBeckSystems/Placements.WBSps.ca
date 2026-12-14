/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The placements' online browser and editor (user, 2026-12-09: "a tool in here that is an online editor and browser
 * of these"). The repo's own Pages site: every placement file (Places/<KEY>/*.json, in index.json's order), its floor drawn
 * from above in metres, its patch list beside it.
 *
 *   browse   the racks across the top, the columns down the left, a search over names and channels (#<file> in the URL)
 *   edit     any cell of the patch list; drag a mark on the plan to move it; + CHANNEL; JSON edits the whole file
 *   check    the same rules as XTM tools/check-places.mjs, live: 16 positions, known mics, the talent's turrets in order
 *   keep     edits are drafts in this browser until DOWNLOAD (the file) or COMMIT (to GitHub, with your own token:
 *            a fine-grained token with Contents read/write on this repo, kept in this browser only)
 */

const REPO = 'WardBeckSystems/Placements.WBSps.ca';
const MICS = ['Shotgun', 'Ambience condenser', 'Radio lavalier', 'Boundary', 'MEMS capsule', 'Desk dynamic', 'Line in (DI)',
  'Line in (radio / comms)', 'Small-diaphragm condenser', 'Measurement condenser', 'Vocal dynamic', 'Large-diaphragm condenser',
  'Hydrophone', 'Instrument dynamic', 'Parabolic dish', 'Infrasound sensor', 'Commentary headset', 'Handheld reporter', 'Gooseneck condenser'];
const PATTERNS = ['omni', 'cardioid', 'super-cardioid', 'half-cardioid', 'narrow', '—'];
const AT = ['', 'ANNOUNCER BOOTH', 'FIELD LEVEL', 'FIELD OF PLAY'];
/** the set's paints (@name) as the XTM's light theme has them */
const PAINT = { screen: '#fff', floor: '#e9e6dd', board: '#b9b4a6', edge: '#55524a', drop: '#00000022', ink: '#1d1f24', legend: '#6d6a62',
  live: '#d94a1a', pick: '#d94a1a', off: '#aaa', spk: '#333', field: '#cfe3c8', seat: '#9aa3ad', glass: '#bcd7e688' };
const MARK = { pos: '#ffffff', 'ANNOUNCER BOOTH': '#f2c230', 'FIELD LEVEL': '#f29a30', 'FIELD OF PLAY': '#7fb3e6' };

const $ = (s) => document.querySelector(s);
const files = new Map();      // name → { d, orig (text), sha }
let index, rack = 'sports', cur = '', sel = -1, raw = false;

const paint = (p, dflt = 'none') => (p ? (p.startsWith('@') ? PAINT[p.slice(1)] ?? '#999' : p) : dflt);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const text = (d) => JSON.stringify(d, null, 1) + '\n';
const draftKey = (f) => `placements.draft.${f}`;
const status = (s) => { $('#status').textContent = s; };

// ───────────── load ─────────────

async function load() {
  index = await (await fetch('index.json', { cache: 'no-store' })).json();
  const names = [...index.sports.order.map((k) => `sports.${k}.json`), ...index.places.order.map((k) => `places.${k}.json`), ...index.venues.map((k) => `venue.${k}.json`)];
  status(`loading ${names.length} …`);
  await Promise.all(names.map(async (n) => {
    const t = await (await fetch(`Places/${n.split('.')[1].toUpperCase()}/${n}`, { cache: 'no-store' })).text();
    const draft = localStorage.getItem(draftKey(n));
    files.set(n, { d: JSON.parse(draft ?? t), orig: t });
  }));
  status('');
  $('#racks').innerHTML = ['sports', 'places', 'venues'].map((r) => `<button data-r="${r}">${r.toUpperCase()}</button>`).join('');
  $('#racks').onclick = (e) => { const r = e.target.dataset?.r; if (r) { rack = r; list(); } };
  const h = decodeURIComponent(location.hash.slice(1));
  if (files.has(h)) { rack = h.startsWith('venue.') ? 'venues' : h.split('.')[0]; open(h); } else { list(); open(firstOf(rack)); }
}

const firstOf = (r) => (r === 'venues' ? `venue.${index.venues[0]}.json` : `${r}.${index[r].order[0]}.json`);
const dirty = (n) => { const f = files.get(n); f.o ??= JSON.stringify(JSON.parse(f.orig)); return JSON.stringify(f.d) !== f.o; };

// ───────────── the list ─────────────

function list() {
  document.querySelectorAll('#racks button').forEach((b) => b.classList.toggle('on', b.dataset.r === rack));
  const q = $('#find').value.trim().toUpperCase();
  const hit = (n) => { if (!q) return true; const d = files.get(n).d; return `${d.key} ${d.name}`.toUpperCase().includes(q) || d.patch.some((p) => `${p.name} ${p.mic} ${p.role ?? ''}`.toUpperCase().includes(q)); };
  let h = '';
  const a = (n) => `<a data-f="${n}" class="${n === cur ? 'on' : ''}${dirty(n) ? ' dirty' : ''}">${esc(files.get(n).d.name ?? files.get(n).d.key)}</a>`;
  if (rack === 'venues') h = index.venues.map((k) => `venue.${k}.json`).filter(hit).map(a).join('');
  else for (const col of index[rack].columns) {
    const ns = index[rack].order.map((k) => `${rack}.${k}.json`).filter((n) => files.get(n)?.d.col === col && hit(n));
    if (ns.length) h += `<h4>${esc(col)}</h4>` + ns.map(a).join('');
  }
  $('#list').innerHTML = h || '<h4>NOTHING FOUND</h4>';
}
$('#list').onclick = (e) => { const f = e.target.dataset?.f; if (f) open(f); };
$('#find').oninput = list;

function open(n) {
  if (!files.has(n)) return;
  cur = n; sel = -1; history.replaceState(null, '', `#${n}`);
  list(); draw(); table(); check();
  const d = files.get(n).d;
  $('#what').textContent = `${n} · ${d.what ?? ''}`;
}

// ───────────── the plan ─────────────

let view = null;
const metres = (d, p) => (d.half ? [p.x * d.half[0], p.y * d.half[1]] : [p.x * 10, p.y * 10]);

function shape(s) {
  const f = paint(s.fill), st = paint(s.stroke), w = s.w ?? 0.6;
  const P = (pts) => pts.map(([x, z]) => `${x},${-z}`).join(' ');
  switch (s.t) {
    case 'rect': case 'box': return `<rect x="${s.at[0] - s.size[0] / 2}" y="${-s.at[1] - s.size[1] / 2}" width="${s.size[0]}" height="${s.size[1]}" fill="${f}" stroke="${st}" stroke-width="${w}" vector-effect="non-scaling-stroke"/>`;
    case 'poly': return `<polygon points="${P(s.pts)}" fill="${f}" stroke="${st}" vector-effect="non-scaling-stroke"/>`;
    case 'line': return `<poly${s.close ? 'gon' : 'line'} points="${P(s.pts)}" fill="none" stroke="${st}" stroke-width="${w}" vector-effect="non-scaling-stroke"/>`;
    case 'wall': return `<polyline points="${P(s.pts)}" fill="none" stroke="${st === 'none' ? f : st}" stroke-width="3" vector-effect="non-scaling-stroke"/>`;
    case 'path': return `<polyline points="${P(s.pts)}" fill="none" stroke="${f}" stroke-width="${s.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'circle': return `<ellipse cx="${s.at[0]}" cy="${-s.at[1]}" rx="${s.r}" ry="${s.rz ?? s.r}" fill="${f}" stroke="${st}" vector-effect="non-scaling-stroke"/>`;
    case 'track': {
      const R = s.r + s.width, along = s.along ?? 'x', o = (r) => (along === 'x'
        ? `<rect x="${s.at[0] - s.straight / 2 - r}" y="${-s.at[1] - r}" width="${s.straight + 2 * r}" height="${2 * r}" rx="${r}"`
        : `<rect x="${s.at[0] - r}" y="${-s.at[1] - s.straight / 2 - r}" width="${2 * r}" height="${s.straight + 2 * r}" rx="${r}"`);
      return `${o(R)} fill="${f}"/>${o(s.r)} fill="${paint(s.infield ?? '@field')}"/>`;
    }
    case 'lanes': case 'grid': {
      const [x, z] = s.at, [W, D] = s.size; let h = '';
      if (s.t === 'lanes') for (let i = 1; i < s.n; i++) h += s.along === 'x' ? `<line x1="${x - W / 2}" x2="${x + W / 2}" y1="${-(z - D / 2 + (D * i) / s.n)}" y2="${-(z - D / 2 + (D * i) / s.n)}"/>` : `<line y1="${-z - D / 2}" y2="${-z + D / 2}" x1="${x - W / 2 + (W * i) / s.n}" x2="${x - W / 2 + (W * i) / s.n}"/>`;
      else { for (let a = x - W / 2; a <= x + W / 2 + 1e-6; a += s.step) h += `<line x1="${a}" x2="${a}" y1="${-z - D / 2}" y2="${-z + D / 2}"/>`; for (let b = z - D / 2; b <= z + D / 2 + 1e-6; b += s.step) h += `<line x1="${x - W / 2}" x2="${x + W / 2}" y1="${-b}" y2="${-b}"/>`; }
      return `<g stroke="${st}" stroke-width="${w}" vector-effect="non-scaling-stroke">${h}</g>`;
    }
    case 'stands': return '';
    case 'text': return `<text x="${s.at[0]}" y="${-s.at[1]}" font-size="${s.size}" text-anchor="middle" fill="${paint(s.fill ?? '@ink')}">${esc(s.s)}</text>`;
    default: return '';
  }
}

function draw(keepView = false) {
  const d = files.get(cur).d, svg = $('#svg');
  const H0 = d.half?.[0] ?? 10, H1 = d.half?.[1] ?? 10;
  if (!keepView || !view) {
    // the field and every mark in view
    const pts = d.patch.map((p) => metres(d, p));
    const xs = [...pts.map((p) => p[0]), -H0, H0], zs = [...pts.map((p) => p[1]), -H1 * 0.15, H1];
    const pad = Math.max(H0, H1) * 0.08;
    view = [Math.min(...xs) - pad, -Math.max(...zs) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...zs) - Math.min(...zs) + 2 * pad];
  }
  svg.setAttribute('viewBox', view.join(' '));
  const r = Math.max(view[2], view[3]) * 0.011;
  const stands = (d.floor ?? []).filter((s) => s.t === 'stands').map((s) => s.shape === 'oval'
    ? `<ellipse rx="${H0 * s.to}" ry="${H1 * s.to}" fill="#e3e0d6"/><ellipse rx="${H0 * s.from}" ry="${H1 * s.from}" fill="#fff"/>`
    : `<rect x="${-H0 * s.to}" y="${-H1 * s.to}" width="${2 * H0 * s.to}" height="${2 * H1 * s.to}" fill="#e3e0d6"/><rect x="${-H0 * s.from}" y="${-H1 * s.from}" width="${2 * H0 * s.from}" height="${2 * H1 * s.from}" fill="#fff"/>`).join('');
  // the pan's reach (the circle of x² + y² = 1, in metres) and the listener
  const reach = `<ellipse rx="${H0}" ry="${H1}" fill="none" stroke="#c9c6bd" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>`
    + `<path d="M${-r * 1.4} ${r * 1.2} L${r * 1.4} ${r * 1.2} L0 ${-r * 1.4}Z" fill="#1d1f24"/>`;
  const marks = d.patch.map((p, i) => {
    const [x, z] = metres(d, p), fill = i < 16 ? MARK.pos : MARK[p.at] ?? '#ddd';
    return `<g class="mark${i === sel ? ' sel' : ''}" data-i="${i}" transform="translate(${x} ${-z})"><circle r="${r}" fill="${fill}"/>`
      + `<text x="0" y="${r * 0.35}" font-size="${r}" text-anchor="middle" style="stroke-width:${r * 0.25}px">${p.ch}</text>`
      + `<text x="${r * 1.4}" y="${-r * 0.6}" font-size="${r * 1.05}" style="stroke-width:${r * 0.3}px">${esc(p.name)}${p.box ? ` → ${esc(p.box)}` : ''}</text></g>`;
  }).join('');
  svg.innerHTML = stands + (d.floor ?? []).map(shape).join('') + reach + marks;
}

// drag a mark (moves it), drag the paper (pans), the wheel (zooms)
let drag = null;
const toWorld = (e) => { const p = $('#svg').createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform($('#svg').getScreenCTM().inverse()); return [q.x, -q.y]; };
$('#svg').addEventListener('pointerdown', (e) => {
  const m = e.target.closest('.mark');
  $('#svg').setPointerCapture(e.pointerId);
  if (m) { select(+m.dataset.i); drag = { i: +m.dataset.i }; }
  else drag = { pan: toWorld(e) };
});
$('#svg').addEventListener('pointermove', (e) => {
  if (!drag) return;
  const [x, z] = toWorld(e), d = files.get(cur).d;
  if (drag.pan) { view[0] -= x - drag.pan[0]; view[1] += z - drag.pan[1]; $('#svg').setAttribute('viewBox', view.join(' ')); return; }
  const p = d.patch[drag.i], H0 = d.half?.[0] ?? 10, H1 = d.half?.[1] ?? 10;
  p.x = +(x / H0).toFixed(3); p.y = +(z / H1).toFixed(3);
  edited(false);
});
$('#svg').addEventListener('pointerup', () => { if (drag && !drag.pan) table(); drag = null; });
$('#svg').addEventListener('wheel', (e) => {
  e.preventDefault();
  const [x, z] = toWorld(e), k = e.deltaY > 0 ? 1.15 : 1 / 1.15;
  view = [x - (x - view[0]) * k, -z - (-z - view[1]) * k, view[2] * k, view[3] * k];
  $('#svg').setAttribute('viewBox', view.join(' '));
}, { passive: false });
$('#svg').addEventListener('dblclick', () => draw());

// ───────────── the patch list ─────────────

function table() {
  const d = files.get(cur).d;
  const opt = (list, v) => [...new Set([v ?? '', ...list])].map((o) => `<option${o === (v ?? '') ? ' selected' : ''}>${esc(o)}</option>`).join('');
  let h = '<tr><th>CH</th><th>NAME</th><th>MIC</th><th>PATTERN</th><th>X</th><th>Y</th><th>AT</th><th>TURRET</th><th></th></tr>';
  let group = '';
  d.patch.forEach((p, i) => {
    const g = i < 16 ? 'POSITIONS' : p.at ?? 'MORE';
    if (g !== group) { group = g; h += `<tr class="group"><td colspan="9">${esc(g)}</td></tr>`; }
    h += `<tr data-i="${i}" class="${i === sel ? 'sel' : ''}"><td class="n">${p.ch}</td>`
      + `<td><input data-k="name" value="${esc(p.name)}" maxlength="12" title="${esc(p.role ?? '')}"></td>`
      + `<td><select data-k="mic">${opt(MICS, p.mic)}</select></td><td><select data-k="pattern">${opt(PATTERNS, p.pattern)}</select></td>`
      + `<td><input class="xy" data-k="x" type="number" step="0.01" value="${p.x}"></td><td><input class="xy" data-k="y" type="number" step="0.01" value="${p.y}"></td>`
      + `<td>${i < 16 ? '' : `<select data-k="at">${opt(AT, p.at)}</select>`}</td>`
      + `<td><input data-k="box" value="${esc(p.box ?? '')}" placeholder="—" title="its M7886 announcer turret (any talent that talks), then the console"></td>`
      + `<td>${i < 16 ? '' : `<button class="del" title="Remove this channel">✕</button>`}</td></tr>`;
  });
  $('#patch').innerHTML = h;
}
$('#patch').addEventListener('input', (e) => {
  const k = e.target.dataset.k, i = +e.target.closest('tr').dataset.i, p = files.get(cur).d.patch[i];
  if (!k) return;
  let v = e.target.value;
  if (k === 'x' || k === 'y') v = +v;
  if (k === 'name') v = v.toUpperCase();
  if ((k === 'box' || k === 'at') && !v) delete p[k]; else p[k] = v;
  if (k === 'box') { if (v) p.to = 'CONSOLE'; }
  edited(false);
});
$('#patch').addEventListener('click', (e) => {
  const tr = e.target.closest('tr[data-i]');
  if (!tr) return;
  if (e.target.classList.contains('del')) { const d = files.get(cur).d; d.patch.splice(+tr.dataset.i, 1); d.patch.forEach((p, i) => { p.ch = i + 1; }); sel = -1; edited(); return; }
  select(+tr.dataset.i);
});
function select(i) {
  sel = i;
  document.querySelectorAll('#patch tr[data-i]').forEach((t) => t.classList.toggle('sel', +t.dataset.i === i));
  document.querySelectorAll('.mark').forEach((m) => m.classList.toggle('sel', +m.dataset.i === i));
  document.querySelector(`#patch tr[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest' });
}
$('#add').onclick = () => {
  const d = files.get(cur).d;
  d.patch.push({ ch: d.patch.length + 1, name: `CH ${d.patch.length + 1}`, mic: 'Radio lavalier', pattern: 'omni', x: 0, y: 0.5, at: d.rack === 'sports' ? 'FIELD OF PLAY' : undefined, to: 'CONSOLE' });
  sel = d.patch.length - 1; edited();
};

// ───────────── edits, checks, keeping ─────────────

function edited(redrawTable = true) {
  const f = files.get(cur);
  localStorage.setItem(draftKey(cur), text(f.d));
  if (!dirty(cur)) localStorage.removeItem(draftKey(cur));
  draw(true); if (redrawTable) table(); check(); list();
  if (raw) $('#json').value = text(f.d);
}

/** XTM tools/check-places.mjs, on the one file */
function check() {
  const d = files.get(cur).d, out = [];
  if (!Array.isArray(d.patch) || d.patch.length < 16) out.push(`${d.patch?.length ?? 0} channels (16 or more)`);
  (d.patch ?? []).forEach((p, i) => {
    if (p.ch !== i + 1) out.push(`channel ${i + 1} numbered ${p.ch}`);
    if (!p.name) out.push(`channel ${i + 1} has no name`);
    else if (p.name.length > 8) out.push(`channel ${i + 1} ${p.name}: 8 letters at most`);
    if (!MICS.includes(p.mic)) out.push(`channel ${i + 1}: unknown mic ${p.mic}`);
    if (i < 16 && p.x * p.x + p.y * p.y > 1.0001) out.push(`channel ${i + 1} ${p.name}: outside the circle`);
    if (i >= 16 && (!AT.includes(p.at) || !p.at || p.to !== 'CONSOLE')) out.push(`channel ${i + 1} ${p.name}: where it is (AT) and to the CONSOLE`);
  });
  const boxes = (d.patch ?? []).filter((p) => p.box).map((p) => p.box);
  if (boxes.some((b, i) => b !== `M7886 ${i + 1}`) || boxes.length > 8) out.push(`turrets out of order: ${boxes.join(', ')} (M7886 1 … 8, each once)`);
  $('#faults').innerHTML = out.map(esc).join('<br>');
  return !out.length;
}

$('#raw').onclick = () => {
  raw = !raw;
  $('#raw').classList.toggle('on', raw);
  $('#json').hidden = !raw; $('#patch').hidden = raw;
  if (raw) $('#json').value = text(files.get(cur).d);
};
$('#json').oninput = () => {
  try { files.get(cur).d = JSON.parse($('#json').value); $('#json').style.color = ''; edited(false); } catch { $('#json').style.color = '#d94a1a'; }
};

$('#dl').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text(files.get(cur).d)], { type: 'application/json' }));
  a.download = cur; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
};

$('#commit').onclick = async () => {
  if (!dirty(cur)) { status('nothing changed'); return; }
  if (!check() && !confirm('This file has faults (in red). Commit it anyway?')) return;
  let token = localStorage.getItem('placements.token');
  if (!token) {
    token = prompt(`A GitHub token with Contents read/write on ${REPO} (kept in this browser only):`) ?? '';
    if (!token) return;
    localStorage.setItem('placements.token', token);
  }
  const msg = prompt('What changed?', `${cur}: edited in the placements editor`);
  if (!msg) return;
  const api = `https://api.github.com/repos/${REPO}/contents/Places/${cur.split('.')[1].toUpperCase()}/${cur}`, h = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };
  status('committing …');
  try {
    const now = await fetch(`${api}?ref=main`, { headers: h, cache: 'no-store' });
    if (now.status === 401) { localStorage.removeItem('placements.token'); throw new Error('token refused'); }
    const sha = (await now.json()).sha;
    const body = text(files.get(cur).d), b64 = btoa(String.fromCharCode(...new TextEncoder().encode(body)));
    const r = await fetch(api, { method: 'PUT', headers: h, body: JSON.stringify({ message: msg, content: b64, sha, branch: 'main' }) });
    if (!r.ok) throw new Error(`${r.status} ${(await r.json()).message ?? ''}`);
    Object.assign(files.get(cur), { orig: body, o: undefined }); localStorage.removeItem(draftKey(cur));
    status('committed'); list();
  } catch (e) { status(`not committed: ${e.message}`); }
};

window.addEventListener('hashchange', () => { const h = decodeURIComponent(location.hash.slice(1)); if (h !== cur && files.has(h)) open(h); });
load();
