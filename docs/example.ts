/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * Reads one placement as plain data and prints its patch list. Run it: node docs/example.ts (Node 22.18 or later).
 * Why: the files need no XTM (Ward-Beck XTM console). Any program that reads JSON (JavaScript Object Notation) can use them.
 */
import place from '../Places/BIATHLON/sports.biathlon.json' with { type: 'json' };

console.log(`${place.name}: ${place.what}`);
for (const patchRow of place.patch) console.log(patchRow.ch, patchRow.name, patchRow.mic, patchRow.pattern, patchRow.x, patchRow.y);
