// cursor.js — SetCursor presentation (docs/specs/host-layer.md §10 SetCursor, §7 "Cursor shapes").
// Cursor objects come from LoadCursorA (user32.js), which delegates the .rsrc lookup and the 1-bpp AND/XOR decode
// to resources.js rsrcLoadCursor: { kind: 'cursor', name, id, hotX, hotY, width, height, rgba }.
// The four game cursors are 32x32 with hotspots (1,1) ARROWCUR, (1,1) GOTOCUR, (10,10) ATTACKCU, (1,1) PROTECTCU.

// CSS value for canvas.style.cursor (§10 SetCursor: "sets canvas.style.cursor to the decoded resource (PNG data
// URL + hotspot); NULL hides the cursor"). The data URL is built once per cursor object (DOM only) and kept in a
// core-private WeakMap so the resources module's object is not modified.
// UNVERIFIED: the CSS cursor is shown at 32x32 CSS pixels regardless of the canvas CSS scale (Q-UI-1 integer
// scale), whereas the original showed it at 32x32 on the 800x600 mode.
const cssCache = new WeakMap();
export function cursorCss(cur) {
    if (cur === 0) return 'none';
    let css = cssCache.get(cur);
    if (css === undefined) {
        const c = document.createElement('canvas');
        c.width = cur.width;
        c.height = cur.height;
        c.getContext('2d').putImageData(new ImageData(cur.rgba, cur.width, cur.height), 0, 0);
        css = 'url(' + c.toDataURL('image/png') + ') ' + cur.hotX + ' ' + cur.hotY + ', auto';
        cssCache.set(cur, css);
    }
    return css;
}
