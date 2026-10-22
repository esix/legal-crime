// text.js — host-side cp1251 helpers for shims that decode game strings (_conventions.md §11 "Strings":
// decoding to a JS string happens only inside host shims). Game `char*` arguments are image VAs (numbers) or
// byte views (§4, §12b); both are read through mem.js cbyte. New helpers (not original functions).
import { cbyte } from '../runtime/mem.js';

const DEC = new TextDecoder('windows-1251');

// Bytes of the NUL-terminated string at p (VA or byte view), without the NUL. A byte view without a NUL ends at
// its last element (cbyte would throw past the end).
export function cstrBytes(p) {
    const out = [];
    const lim = typeof p === 'number' ? Infinity : p.length;
    for (let i = 0; i < lim; i++) {
        const b = cbyte(p, i);
        if (b === 0) break;
        out.push(b);
    }
    return new Uint8Array(out);
}

// cp1251 decode of the NUL-terminated string at p.
export function cstrToJs(p) {
    return DEC.decode(cstrBytes(p));
}

// One JS character → its cp1251 byte, or -1 when unmappable (§7 WM_CHAR: "unmappable → none").
let ENC = null;
export function cp1251Byte(ch) {
    if (ENC === null) {
        ENC = new Map();
        const all = new Uint8Array(256);
        for (let i = 0; i < 256; i++) all[i] = i;
        const s = DEC.decode(all);
        for (let i = 0; i < 256; i++) if (!ENC.has(s[i])) ENC.set(s[i], i);
    }
    const b = ENC.get(ch);
    return b === undefined ? -1 : b;
}
