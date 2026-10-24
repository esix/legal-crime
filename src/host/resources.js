// Reads the PE resource directory of Capone.EXE (.rsrc section) and implements the cursor and icon lookups behind
// LoadCursorA / LoadIconA (user32.js delegates to rsrcLoadCursor / rsrcLoadIcon). Registers H.rsrc.
//
// Resources in the image:
//   RT_CURSOR (1):        #1, #2, #4, #5 (308 bytes each, lang 1033)
//   RT_ICON (3):          #3 (744 bytes: 32x32, 4 bpp)
//   RT_GROUP_CURSOR (12): ARROWCUR -> #2, ATTACKCU -> #4, GOTOCUR -> #1, PROTECTCU -> #5
//   RT_GROUP_ICON (14):   LCICON -> #3
import { ro_u8, ro_u16, ro_u32 } from '../runtime/image.js';
import { H } from './state.js';

const RSRC_VA = 0x4e5000;                              // .rsrc section VA
const IMAGE_BASE = 0x400000;                           // data-entry OffsetToData is an RVA
const RT_CURSOR = 1, RT_ICON = 3, RT_GROUP_CURSOR = 12, RT_GROUP_ICON = 14;   // winuser.h

// Directory entry name: string names are UTF-16 counted strings; compare case-insensitively (resource names are
// stored upper-case, FindResource upper-cases the requested name).
function entryName(e) {
    const n = ro_u32(e);
    if ((n & 0x80000000) === 0) return n;              // integer id
    const off = RSRC_VA + (n & 0x7fffffff);
    const len = ro_u16(off);
    let s = '';
    for (let i = 0; i < len; i++) s += String.fromCharCode(ro_u16(off + 2 + 2 * i));
    return s;
}

// Find the child of the directory at section offset dirOff whose name equals `name` (number = id, string = name,
// null = first entry). Returns the raw OffsetToData dword or -1.
function dirFind(dirOff, name) {
    const d = RSRC_VA + dirOff;
    const count = ro_u16(d + 12) + ro_u16(d + 14);     // NumberOfNamedEntries + NumberOfIdEntries
    for (let i = 0; i < count; i++) {
        const e = d + 16 + 8 * i;
        const en = entryName(e);
        const hit = (name === null) ||
            (typeof name === 'number' ? en === name
                : (typeof en === 'string' && en.toUpperCase() === name.toUpperCase()));
        if (hit) return ro_u32(e + 4);
    }
    return -1;
}

// Host lookup: (type, name) -> { va, size, bytes } of the first language entry, or null.
export function rsrcFindResource(type, name) {
    const t = dirFind(0, type);
    if (t === -1 || (t & 0x80000000) === 0) return null;
    const n = dirFind(t & 0x7fffffff, name);
    if (n === -1 || (n & 0x80000000) === 0) return null;
    const l = dirFind(n & 0x7fffffff, null);           // single language (1033) for every resource
    if (l === -1 || (l & 0x80000000) !== 0) return null;
    const de = RSRC_VA + l;                            // IMAGE_RESOURCE_DATA_ENTRY
    const va = IMAGE_BASE + ro_u32(de);
    const size = ro_u32(de + 4);
    const bytes = new Uint8Array(size);
    for (let i = 0; i < size; i++) bytes[i] = ro_u8(va + i);
    return { va, size, bytes };
}

// lpName operand: MAKEINTRESOURCE id (< 0x10000) or a char* (image VA / byte view) -> number | string.
function resName(p) {
    if (typeof p === 'string') return p;
    if (typeof p === 'number') {
        if ((p >>> 0) < 0x10000) return p & 0xffff;
        let s = '';
        for (let a = p; ; a++) { const c = ro_u8(a); if (c === 0) break; s += String.fromCharCode(c); }
        return s;
    }
    if (!ArrayBuffer.isView(p)) throw new Error('resources: name operand is neither an id, an image VA nor a byte view');
    const b = (p instanceof Uint8Array) ? p : new Uint8Array(p.buffer, p.byteOffset, p.byteLength);
    let s = '';
    for (let i = 0; i < b.length && b[i] !== 0; i++) s += String.fromCharCode(b[i]);
    return s;
}

// Group directory (NEWHEADER + 14-byte entries) -> the RT_CURSOR / RT_ICON id it names.
function groupMemberId(group) {
    const b = group.bytes;
    const count = b[4] | (b[5] << 8);                  // NEWHEADER.ResCount
    // Every group in the image has exactly one member; LookupIconIdFromDirectory's best-fit choice among
    // several members is therefore not needed.
    if (count !== 1) throw new Error('resources: group with ' + count + ' members (UNVERIFIED best-fit choice)');
    return b[6 + 12] | (b[6 + 13] << 8);               // entry +12: nID (WORD)
}

// Decode a 1-bpp RT_CURSOR resource: WORD xHotspot, WORD yHotspot, BITMAPINFOHEADER (biHeight = 2*h),
// 2-entry RGBQUAD palette, XOR mask, AND mask (rows bottom-up, DWORD aligned).
function decodeCursor(res) {
    const b = res.bytes;
    const rd16 = (o) => b[o] | (b[o + 1] << 8);
    const rd32 = (o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) | 0;
    const hotX = rd16(0), hotY = rd16(2);
    const bih = 4;
    const w = rd32(bih + 4), h = rd32(bih + 8) >> 1, bpp = rd16(bih + 14);
    if (bpp !== 1) throw new Error('resources: cursor bit depth ' + bpp + ' (only 1-bpp cursors exist in the image)');
    const pal = bih + rd32(bih);                       // after biSize
    const stride = ((w + 31) >> 5) << 2;
    const xorOff = pal + 8, andOff = xorOff + stride * h;
    const rgba = new Uint8ClampedArray(w * h * 4);     // top-down RGBA for the presentation layer
    for (let y = 0; y < h; y++) {
        const row = h - 1 - y;                         // bottom-up DIB rows
        for (let x = 0; x < w; x++) {
            const bit = 0x80 >> (x & 7);
            const xb = (b[xorOff + row * stride + (x >> 3)] & bit) ? 1 : 0;
            const ab = (b[andOff + row * stride + (x >> 3)] & bit) ? 1 : 0;
            const o = (y * w + x) * 4;
            if (ab === 0) {                            // opaque: palette colour of the XOR bit (RGBQUAD = B,G,R,x)
                rgba[o] = b[pal + xb * 4 + 2]; rgba[o + 1] = b[pal + xb * 4 + 1]; rgba[o + 2] = b[pal + xb * 4];
                rgba[o + 3] = 255;
            } else if (xb === 0) {
                rgba[o + 3] = 0;                       // transparent (screen unchanged)
            } else {
                // UNVERIFIED: AND=1 XOR=1 inverts the screen; not representable as RGBA. None of the four cursors
                // in the image has such a pixel (checked on the resource bytes), so it is left transparent.
                rgba[o + 3] = 0;
            }
        }
    }
    return { hotX, hotY, width: w, height: h, rgba };
}

const cursorCache = new Map();                         // LoadCursor returns the same shared handle per resource
const iconCache = new Map();

// Host behaviour of LoadCursorA. The game loads "ArrowCur", "GotoCur", "AttackCu" and "ProtectCu" from its own
// module, and LoadCursorA(NULL, "ARRORCUR") for the window class cursor.
//   hInst = game module: case-insensitive RT_GROUP_CURSOR lookup -> cursor object
//     ARROWCUR -> id 2 hotspot (1,1); GOTOCUR -> id 1 (1,1); ATTACKCU -> id 4 (10,10); PROTECTCU -> id 5 (1,1).
//   hInst = NULL with a string that is not a system cursor -> 0 (NULL).
// Returned object: { kind: 'cursor', name, id, hotX, hotY, width, height, rgba } (rgba: Uint8ClampedArray,
// top-down, for SetCursor's presentation).
export function rsrcLoadCursor(hInstance, lpCursorName) {
    const name = resName(lpCursorName);
    if (hInstance === 0) {
        if (typeof name === 'string') return 0;        // "ARRORCUR" (typo) is not a system cursor id
        // UNVERIFIED: system cursors (IDC_*) are never requested by the game; no host shapes exist for them.
        throw new Error('LoadCursorA: system cursor id ' + name + ' is not used by the game');
    }
    const ck = typeof name === 'string' ? name.toUpperCase() : '#' + name;
    if (cursorCache.has(ck)) return cursorCache.get(ck);
    const group = rsrcFindResource(RT_GROUP_CURSOR, name);
    if (group === null) return 0;                      // LoadCursor fails -> NULL
    const id = groupMemberId(group);
    const res = rsrcFindResource(RT_CURSOR, id);
    if (res === null) return 0;
    const c = decodeCursor(res);
    const obj = { kind: 'cursor', name: ck, id, hotX: c.hotX, hotY: c.hotY, width: c.width, height: c.height, rgba: c.rgba };
    cursorCache.set(ck, obj);
    return obj;
}

// Host behaviour of LoadIconA. The game loads "LCICON" only for WNDCLASSA.hIcon, which has no visible use in a
// fullscreen popup. Returns { kind: 'icon', name, id, bytes } (RT_ICON #3 raw DIB) or 0.
export function rsrcLoadIcon(hInstance, lpIconName) {
    const name = resName(lpIconName);
    if (hInstance === 0) {
        // UNVERIFIED: system icons (IDI_*) are never requested by the game.
        if (typeof name === 'string') return 0;
        throw new Error('LoadIconA: system icon id ' + name + ' is not used by the game');
    }
    const ik = typeof name === 'string' ? name.toUpperCase() : '#' + name;
    if (iconCache.has(ik)) return iconCache.get(ik);
    const group = rsrcFindResource(RT_GROUP_ICON, name);
    if (group === null) return 0;
    const id = groupMemberId(group);
    const res = rsrcFindResource(RT_ICON, id);
    if (res === null) return 0;
    const obj = { kind: 'icon', name: ik, id, bytes: res.bytes };
    iconCache.set(ik, obj);
    return obj;
}

H.rsrc = { findResource: rsrcFindResource, loadCursor: rsrcLoadCursor, loadIcon: rsrcLoadIcon };
