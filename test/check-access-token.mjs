#!/usr/bin/env node
/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * check-access-token.mjs: tests that the editor keeps the GitHub token for one browser tab only.
 *
 * Needs:   Node 22+. Reads the files of editor/ and writes nothing.
 * Usage:   node test/check-access-token.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { forgetOldToken, readToken, keepToken, forgetToken } = await import('../editor/access-token.js');

/** Makes a storage of the browser. */
function storage(entries = {}) {
  const kept = new Map(Object.entries(entries));
  return { kept, getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value), removeItem: (key) => kept.delete(key) };
}

test('the token stays in the tab, and an old one that was kept for good goes', () => {
  const tab = storage(), lasting = storage({ 'placements.token': 'old', 'placements.draft.a': '{}' });
  forgetOldToken(lasting);
  assert.deepEqual([...lasting.kept.keys()], ['placements.draft.a']);
  assert.equal(readToken(tab), '');
  keepToken('new', tab);
  assert.equal(readToken(tab), 'new');
  forgetToken(tab);
  assert.equal(tab.kept.size, 0);
});

test('the token goes into the storage of the tab when no storage is named', () => {
  globalThis.localStorage = storage({ 'placements.token': 'old' });
  globalThis.sessionStorage = storage();
  forgetOldToken();
  keepToken('new');
  assert.deepEqual([localStorage.kept.size, sessionStorage.kept.size], [0, 1]);
});

test('a blocked storage stops nothing', () => {
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
  forgetOldToken(blocked);
  keepToken('new', blocked);
  forgetToken(blocked);
  assert.equal(readToken(blocked), '');
});

test('the editor uses only these functions for the token', () => {
  const editor = readFileSync(new URL('../editor/editor.js', import.meta.url), 'utf8');
  assert.doesNotMatch(editor, /placements\.token/);
  assert.match(editor, /^forgetOldToken\(\);$/m);
});
