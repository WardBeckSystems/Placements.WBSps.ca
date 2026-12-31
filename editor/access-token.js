/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The GitHub token of the editor's COMMIT: kept for this browser tab only.
 *
 * Why not longer: the site of this repository shares its address (wardbecksystems.github.io) with the sites of the other
 * repositories, and what a page keeps for good can be read by each of them. A tab forgets the token when it closes; then
 * COMMIT asks for it again.
 *
 * Used by: editor.js.
 */

const KEY = 'placements.token';

/** Removes the token that an older editor kept for good. */
export function forgetOldToken(lasting = localStorage) {
  try { lasting.removeItem(KEY); } catch { /* the storage is blocked */ }
}
/** Gives the token of this tab, or an empty text. */
export function readToken(tab = sessionStorage) {
  try { return tab.getItem(KEY) ?? ''; } catch { return ''; }
}
/** Keeps the token until the tab closes. Without a storage it serves one time. */
export function keepToken(token, tab = sessionStorage) {
  try { tab.setItem(KEY, token); } catch { /* the storage is blocked */ }
}
/** Forgets the token of this tab. Why: GitHub refused it. */
export function forgetToken(tab = sessionStorage) {
  try { tab.removeItem(KEY); } catch { /* the storage is blocked */ }
}
