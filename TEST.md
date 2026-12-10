# Test: Placements

Every XTM placement as one JSON file: its patch list, then what the rack draws.

## Automated

From the XTM ([XTM.WBSps.ca](https://github.com/WardBeckSystems/XTM.WBSps.ca), where this repo is a submodule):

```sh
node tools/module-test.mjs Placements.WBSps.ca
```

It runs what [test/module-test.json](test/module-test.json) lists:

- links: every link in this repo's Markdown and HTML resolves, files tracked by git, `#anchors` on their headings
- checks: `node tools/check-places.mjs` in the XTM
- browser: the XTM built and opened headless, PLACEMENT → SPORTS pressed: at least 3 modules; M456, M456B, M477 shown; no part spilling out of a module, no script error
- browser: the XTM built and opened headless, PLACEMENT → PLACES pressed: at least 3 modules; M456, M456B, M477 shown; no part spilling out of a module, no script error

Exit 0: every part passed or was skipped. A failure says why under the summary table; the screenshot is in the scratch folder.

## By hand

Open the XTM.

1. Open the editor (index.html, online at the repo's Pages site): pick a placement; drag a mark; the patch list beside it is checked as you type.
2. In the XTM: `node tools/check-places.mjs` (exit 0, nothing printed: every file is good).
3. Open PLACEMENT → SPORTS and PLACES: pick a field from the columns; its sixteen marks and names show on the M456.
4. Edit a file's patch (a name, a mark), rebuild the XTM: the M456 shows the change.

## Links

[.github/workflows/links.yml](.github/workflows/links.yml) checks every Markdown link on each push, pull request and weekly
(two at a time; a 429 counts as fine). Outside links from here: add `--external` to the command above.
