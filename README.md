# Placements.WBSps.ca

**Browse and edit them online: <https://wardbecksystems.github.io/Placements.WBSps.ca/>**, the floor drawn from above
with every channel on it (drag a mark to move it), the patch list beside it, checked as you type. Edits stay in your browser
until DOWNLOAD or COMMIT (to this repo, with your own GitHub token: Contents read/write here, kept in your browser only).

Every XTM placement (the PLACEMENT drop-up) as one JSON file in its own folder, `Places/<KEY>/`. Each file is the placement's patch list
first, then what the bucket draws:

| field | what |
|---|---|
| `key`, `name`, `rack` | the placement, its name on the M456, its bucket (`venue`, `sports`, `places`) |
| `col`, `what` | its column in the drop-up; what it is and where the listener stands |
| `patch` | sixteen positions: `ch`, `name` (8 letters), `mic` (the microphone type), `pattern` (its pickup), `x`, `y` (where it stands, −1 … 1 inside the pan circle); then, for sports, the talent and the athletes (below) |
| `box` | any talent that talks (host, commentator, spotter, reporter, announcer, MC, guest, podium, pulpit, lead vocal): its own announcer turret, `M7886 1` … `8`, THEN the console (`to`) |
| `half`, `room`, `hall`, `near`, `late`, `cam` | the mix: size, room, distance and delay |
| `floor` | the drawing of the floor |
| `intercom` | its intercom show, loaded into the MICROCOM when the place is picked: `show` (the production's name), `ports` (`"1"`…`"32"`: mnemonic, role; 1-24 key panels, 25-32 talent on IFB), `keys` (each panel's talk-listen keys, in order). Written by `tools/intercom-shows.mjs`; the sports with buckets of their own have theirs in `shows/` |

Every sports file goes on past channel 16, in this order:

| `at` | who | mic | through |
|---|---|---|---|
| `ANNOUNCER BOOTH` | HOST, COMMENT (commentator), SPOTTER (winter sports) | Commentary headset | its M7886 turret → CONSOLE |
| `FIELD LEVEL` | COURT 1–2 (indoor) or FIELD 1–2: the reporters | Handheld reporter | its M7886 turret → CONSOLE |
| `FIELD OF PLAY` | each athlete in play (HOME n / AWAY n, or ATH n), at most 30 | Radio lavalier | straight to the CONSOLE |

Its floor draws the ANNOUNCER BOOTH (the shapes marked `"booth": true`).

Venues (`venue.*.json`) carry the patch list only: where their positions stand is drawn by their own PLACE.<NAME>.WBSps.ca bucket.

`index.json` keeps the drop-up's columns and order. The XTM reads these files (src/modules/venue/pick.ts); edit a
file here to change a placement's patch list.

## Controls

The faces of a placement in the XTM: ten modules. The drawing code is the XTM's (`src/modules/venue/`); the STAGE and the
LOUDSPEAKERS have theirs in PLACE.STAGE.WBSps.ca, which also holds the Tap engines.

| Module | |
|---|---|
| **M456** (eight wide) | The place, drawn from its file. Click a column: it is the picked position. Drag it: where it stands. Drag its top: its level. The top screw opens the list of places. CHANNELS, OUTPUTS, INTERCOM and TURRETS show or hide a layer; the bank keys (1-24 … 121-128) pick the channels that show |
| **M456B** POSITION | The picked position: its yellow name, its source, what stands there, BACK / NEXT, LEVEL, PAN / PUSH / PICK, the signal lamp, ON |
| **M477** RETURN | The mix of the place: FORMAT 2.0 / 4.0 / 5.1, its VU, RETURN LEVEL. The STAGE has three |
| **M495** (LOUDSPEAKERS) | One zone of the place's loudspeakers: the source, the limiter, MUTE, DIM, MONO, TALK, LEVEL |

[module.json](module.json) has a card for each of them in each view, because each place is a device of its own in the Tap.

## Files

| File | Job |
|---|---|
| `Places/<KEY>/<rack>.<key>.json` | Each placement in its own folder (`venue.*`, `sports.*`, `places.*`): the patch list, then what the bucket draws |
| `index.json` | The columns of the drop-ups and their order |
| `module.json` | The cards of the faces: their guides, engines and archive modules |
| `docs/example.ts` | Reads one placement as plain data (`node docs/example.ts`) |
| `Places/PLACE.*.WBSps.ca` | The place repos (submodules): the buckets of the STAGE, the venues (ARENA, STADIUM, STUDIO …), the sports with their own buckets, and the SPORTS and PLACES pickers. The XTM imports them from here |
| `shows/*.json` | The intercom shows of the sports that have buckets of their own |
| `index.html`, `editor/editor.js`, `editor/editor.css` | The online browser and editor (the Pages site of this repo): the floor from above, the patch list, the live checks, DOWNLOAD and COMMIT |
| `tools/intercom-shows.mjs` | Writes the `intercom` show into each placement |
| `tools/motorsports.mjs` | Writes the MOTORSPORT column of the SPORTS bucket (`Places/<KEY>/sports.<key>.json`) and adds it to `index.json` |
| `tools/productions.mjs` | Writes the production formats of PLACES (`Places/<KEY>/places.<key>.json`) and adds them to `index.json` |
| `test/module-test.json` | The views, the models and the checks that `tools/module-test.mjs` of the XTM runs |

Test procedure and link check: [TEST.md](TEST.md).

## Licence

Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
