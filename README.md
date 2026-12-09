# Placements.WBSps.ca

Every XTM placement (the PLACEMENT drop-up) as one JSON file in `placements/`. Each file is the placement's patch list
first, then what the rack draws:

| field | what |
|---|---|
| `key`, `name`, `rack` | the placement, its name on the M456, its rack (`venue`, `sports`, `places`) |
| `col`, `what` | its column in the drop-up; what it is and where the listener stands |
| `patch` | sixteen channels: `ch`, `name` (8 letters), `mic` (the microphone type), `pattern` (its pickup), `x`, `y` (where it stands, −1 … 1 inside the pan circle) |
| `half`, `room`, `hall`, `near`, `late`, `cam` | the mix: size, room, distance and delay |
| `floor` | the drawing of the floor |

Venues (`venue.*.json`) carry the patch list only: where their positions stand is drawn by their own PLACE.<NAME>.WBSps.ca rack.

`index.json` keeps the drop-up's columns and order. The XTM reads these files (src/modules/venue/pick.ts); edit a
file here to change a placement's patch list.

© 2016 Tony Kuzub. Ward-Beck Systems is a trademark. Usage and permissions: 1@like.audio
