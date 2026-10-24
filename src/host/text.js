// Host-side helpers for shims that take game strings. A game `char*` argument is a JS string or a cp1251 byte view;
// byte views are read through mem.js cbyte.
import { cbyte } from '../runtime/mem.js';
import { decodeCp1251, encodeCp1251 } from '../runtime/cp1251.js';
export { cp1251Byte } from '../runtime/cp1251.js';

// Bytes of the NUL-terminated string at p (string or byte view), without the NUL. A byte view without a NUL ends at
// its last element (cbyte would throw past the end).
export function cstrBytes(p) {
    if (typeof p === 'string') return encodeCp1251(p);
    const out = [];
    for (let i = 0; i < p.length; i++) {
        const b = cbyte(p, i);
        if (b === 0) break;
        out.push(b);
    }
    return new Uint8Array(out);
}

// cp1251 decode of the NUL-terminated string at p.
export function cstrToJs(p) {
    return typeof p === 'string' ? p : decodeCp1251(cstrBytes(p));
}

