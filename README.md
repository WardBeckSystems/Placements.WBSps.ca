# Placements.WBSps.ca

**Browse and edit them online: <https://wardbecksystems.github.io/Placements.WBSps.ca/>**, the floor drawn from above
with every channel on it (drag a mark to move it), the patch list beside it, checked as you type. Edits stay in your browser
until DOWNLOAD or COMMIT (to this repo, with your own GitHub token: Contents read/write here, kept in your browser only).

Every XTM placement (the PLACEMENT drop-up) as one JSON file in `placements/`. Each file is the placement's patch list
first, then what the rack draws:

| field | what |
|---|---|
| `key`, `name`, `rack` | the placement, its name on the M456, its rack (`venue`, `sports`, `places`) |
| `col`, `what` | its column in the drop-up; what it is and where the listener stands |
| `patch` | sixteen positions: `ch`, `name` (8 letters), `mic` (the microphone type), `pattern` (its pickup), `x`, `y` (where it stands, −1 … 1 inside the pan circle); then, for sports, the talent and the athletes (below) |
| `box` | any talent that talks (host, commentator, spotter, reporter, announcer, MC, guest, podium, pulpit, lead vocal): its own announcer turret, `M7886 1` … `8`, THEN the console (`to`) |
| `half`, `room`, `hall`, `near`, `late`, `cam` | the mix: size, room, distance and delay |
| `floor` | the drawing of the floor |
| `intercom` | its intercom show, loaded into the MICROCOM when the place is picked: `show` (the production's name), `ports` (`"1"`…`"32"`: mnemonic, role; 1-24 key panels, 25-32 talent on IFB), `keys` (each panel's talk-listen keys, in order). Written by `tools/intercom-shows.mjs`; the sports with racks of their own have theirs in `shows/` |

Every sports file goes on past channel 16, in this order:

| `at` | who | mic | through |
|---|---|---|---|
| `ANNOUNCER BOOTH` | HOST, COMMENT (commentator), SPOTTER (winter sports) | Commentary headset | its M7886 turret → CONSOLE |
| `FIELD LEVEL` | COURT 1–2 (indoor) or FIELD 1–2: the reporters | Handheld reporter | its M7886 turret → CONSOLE |
| `FIELD OF PLAY` | each athlete in play (HOME n / AWAY n, or ATH n), at most 30 | Radio lavalier | straight to the CONSOLE |

Its floor draws the ANNOUNCER BOOTH (the shapes marked `"booth": true`).

Venues (`venue.*.json`) carry the patch list only: where their positions stand is drawn by their own PLACE.<NAME>.WBSps.ca rack.

`index.json` keeps the drop-up's columns and order. The XTM reads these files (src/modules/venue/pick.ts); edit a
file here to change a placement's patch list.

Test procedure and link check: [TEST.md](TEST.md).

© 2016 Tony Kuzub. Ward-Beck Systems is a trademark. Licensed under the Apache License 2.0; maintainer: i@like.audio
