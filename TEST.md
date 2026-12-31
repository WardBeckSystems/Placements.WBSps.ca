# Test: Placements

Each XTM placement as one JSON file: its patch list, then what the bucket draws.

## Automated test

From a clone of this repository alone: `node test/run.mjs` (it fetches the shell that
[module-interface.json](module-interface.json) names and writes `test/results/`; the guide is "Test a module" in the XTM's
[docs/SDK.md](https://github.com/WardBeckSystems/XTM.WBSps.ca/blob/main/docs/SDK.md#test-a-module)).

Run this command in the XTM ([XTM.WBSps.ca](https://github.com/WardBeckSystems/XTM.WBSps.ca), where this repo is a
submodule):

```sh
node tools/module-test.mjs Placements.WBSps.ca
```

The command uses [test/module-test.json](test/module-test.json). It checks these items:

| Check | What it checks |
|---|---|
| Links | Each link in the Markdown and HTML of this repo goes to a file that git tracks, and each `#anchor` goes to a heading. |
| `node tools/check-places.mjs` (in the XTM) | Each placement file: a unique key, its name, column, size, room and floor; sixteen positions, then (sports) the talent and athletes, each talker on its own M7886 turret; sixteen marks inside the circle, each in its own place; each column has min. one field |
| `node test/check-access-token.mjs` | The editor keeps the GitHub token until the browser tab closes, and removes one that an older editor kept for good. |
| `npm run test:set-labels -- --dir BUILD` (in the XTM, on a build; run it by hand) | No name on the set covers another one or is cut at the edge, in each venue, sport and place, at rest and with DEMO on, at 1920 × 1100 and 1600 × 900 |
| The XTM, headless, on PLACEMENT → SPORTS | Min. 3 modules. M456, M456B and M477 show. No part is outside its module. No script error. |
| The XTM, headless, on PLACEMENT → PLACES | Min. 3 modules. M456, M456B and M477 show. No part is outside its module. No script error. |

Exit 0: each check passed or was skipped. On a failure, the reason is below the summary table. The screenshot is in
the scratch folder.

## Test by hand

Open the XTM.

1. Open the editor (index.html, online at the Pages site of the repo). Pick a placement and drag a mark. Make sure
   that the patch list next to it is checked while you type.
2. In the XTM, run `node tools/check-places.mjs`. Make sure that it exits 0 and says `all good`.
3. Open PLACEMENT → SPORTS and PLACES, and pick a field from the columns. Make sure that its sixteen marks and names
   show on the M456.
4. Change the patch of a file (a name, a mark) and build the XTM again. Make sure that the M456 shows the change.

Last test by hand: not recorded.

## Links

[.github/workflows/links.yml](.github/workflows/links.yml) checks each Markdown link on each push, each pull request
and each week (two at a time; a 429 counts as a pass). To check outside links too, add `--external` to the command
above.
