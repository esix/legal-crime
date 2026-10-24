// Virtual file system: the in-memory file store, its preloading from assets/, persistence of written files in
// IndexedDB, and the Win32 file imports CloseHandle, FindFirstFileA, FindNextFileA and FindClose.
//
// The store is crt.js CRT_FILES (key = path relative to the game directory with '\' separators and the on-disk
// case of assets/, value = Uint8Array). The CRT shims (fopen & co.), the find functions below and mmioOpenA use
// this same table. Lookup is case-insensitive with '/' == '\' (the rule of crt.js crtFileKey).
// Registers H.files (= CRT_FILES). Game pictures are not in this store: see pictures.ts.
import { CRT_FILES, crtSetPersistHook } from '../port/crt.js';
import { ro_u8 } from '../runtime/image.js';
import { H } from './state.js';
import { setLastError } from './kernel32.js';
import { ASSET_MANIFEST } from './asset_manifest.js';

// H.files = CRT_FILES is assigned in preloadAssets(), not at module top level: crt.js and
// this module can sit on one ES import cycle (src/port -> runtime/win32.js barrel -> src/host), and reading the
// CRT_FILES binding during module evaluation could then hit its temporal dead zone.

// ---------------------------------------------------------------------------------------------------------------
// Names and keys
// ---------------------------------------------------------------------------------------------------------------

// char* operand (image VA or cp1251 byte view) -> JS string, one char per byte (the key
// form crt.js uses: crtJsName).
export function hostCString(p) {
    if (typeof p === 'string') return p;
    let s = '';
    if (typeof p === 'number') {
        for (let a = p; ; a++) { const c = ro_u8(a); if (c === 0) break; s += String.fromCharCode(c); }
        return s;
    }
    if (!ArrayBuffer.isView(p)) throw new Error('files: name operand is neither an image VA nor a byte view');
    const b = (p instanceof Uint8Array) ? p : new Uint8Array(p.buffer, p.byteOffset, p.byteLength);
    for (let i = 0; ; i++) {
        // UNVERIFIED: an unterminated buffer would run into adjacent memory in the original.
        if (i >= b.length) throw new Error('files: unterminated name buffer');
        if (b[i] === 0) break;
        s += String.fromCharCode(b[i]);
    }
    return s;
}

// The game never builds an absolute game-directory path (it does not call GetModuleFileNameA or
// GetCurrentDirectory), so only a leading ".\" is stripped; any absolute path (drive letter or leading '\')
// misses.
function normName(name) {
    let n = name.replace(/\//g, '\\');
    while (n.startsWith('.\\')) n = n.slice(2);
    return n.toLowerCase();                            // same case folding as crt.js crtFileKey
}

// Existing CRT_FILES key for a file name (JS string), or '' when the file does not exist.
export function hostFileKey(name) {
    const n = normName(name);
    if (/^[a-z]:/.test(n) || n.startsWith('\\')) return '';
    for (const k of Object.keys(CRT_FILES)) if (normName(k) === n) return k;
    return '';
}

// ---------------------------------------------------------------------------------------------------------------
// Persistence (IndexedDB "capone-files", key = CRT key; written on CRT close/fflush of a written file and at
// exit (fcloseall -> close); overlaid on the store at startup, before WinMain).
// ---------------------------------------------------------------------------------------------------------------

const IDB_NAME = 'capone-files';
const IDB_STORE = 'files';                             // UNVERIFIED: object-store name chosen by the port
let idb = null;                                        // IDBDatabase, null when unavailable

function idbOpen() {
    return new Promise((resolve) => {
        let req;
        try {
            req = indexedDB.open(IDB_NAME, 1);
        } catch (e) {
            // UNVERIFIED: no persistence when IndexedDB is unavailable (private mode / blocked storage).
            console.warn('files: IndexedDB unavailable, writes will not persist', e);
            resolve(null);
            return;
        }
        req.onupgradeneeded = () => { req.result.createObjectStore(IDB_STORE); };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => { console.warn('files: IndexedDB open failed, writes will not persist', req.error); resolve(null); };
        req.onblocked = () => { console.warn('files: IndexedDB open blocked, writes will not persist'); resolve(null); };
    });
}

function idbReadAll(db) {
    return new Promise((resolve) => {
        const out = [];
        let tx;
        try {
            tx = db.transaction(IDB_STORE, 'readonly');
        } catch (e) {
            console.warn('files: IndexedDB read failed', e);
            resolve(out);
            return;
        }
        const req = tx.objectStore(IDB_STORE).openCursor();
        req.onsuccess = () => {
            const c = req.result;
            if (!c) { resolve(out); return; }
            out.push([String(c.key), c.value]);
            c.continue();
        };
        req.onerror = () => { console.warn('files: IndexedDB read failed', req.error); resolve(out); };
    });
}

// Store the current bytes of CRT_FILES[key]. Called by crt.js (crtSetPersistHook) when a file fd opened with write
// access is flushed or closed. Fire-and-forget: IndexedDB applies transactions on one store in creation order.
export function persistFile(key) {
    if (!idb) return;
    const data = CRT_FILES[key];
    if (!(data instanceof Uint8Array)) return;
    try {
        const tx = idb.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(data.slice(), key);   // copy: later writes may mutate the array in place
        tx.onerror = () => console.warn('files: IndexedDB write failed for ' + key, tx.error);
    } catch (e) {
        console.warn('files: IndexedDB write failed for ' + key, e);
    }
}

// Overlay one persisted file: replace the existing key that matches case-insensitively, else add it under the
// persisted key (a file the game created, e.g. LCData.bin).
function overlayFile(key, value) {
    if (!(value instanceof Uint8Array)) return;
    const k = hostFileKey(key);
    CRT_FILES[k !== '' ? k : key] = value;
}

// ---------------------------------------------------------------------------------------------------------------
// Preload (every asset file is fetched before the game starts)
// ---------------------------------------------------------------------------------------------------------------

const FETCH_PARALLEL = 8;

// Fetch every manifest file (relative to the page: 'assets/<path>') into CRT_FILES, then overlay the persisted
// files, then install the crt.js persistence hook. onProgress(done, total) is optional (bootstrap loading text).
export async function preloadAssets(onProgress) {
    H.files = CRT_FILES;
    const total = ASSET_MANIFEST.length;
    let next = 0, done = 0;
    const worker = async () => {
        while (next < total) {
            const path = ASSET_MANIFEST[next++];
            const url = 'assets/' + path.split('/').map(encodeURIComponent).join('/');
            const resp = await fetch(url);
            if (!resp.ok) throw new Error('preloadAssets: ' + url + ' -> HTTP ' + resp.status);
            const bytes = new Uint8Array(await resp.arrayBuffer());
            CRT_FILES[path.replace(/\//g, '\\')] = bytes;       // key: '\' separators, on-disk case
            done++;
            if (onProgress) onProgress(done, total);
        }
    };
    const workers = [];
    for (let i = 0; i < FETCH_PARALLEL; i++) workers.push(worker());
    await Promise.all(workers);

    idb = (typeof indexedDB !== 'undefined') ? await idbOpen() : null;
    if (idb) for (const [k, v] of await idbReadAll(idb)) overlayFile(k, v);
    crtSetPersistHook(persistFile);
}

// ---------------------------------------------------------------------------------------------------------------
// CloseHandle
// ---------------------------------------------------------------------------------------------------------------

// CloseHandle. Only the network classes call it (mutex/thread handles, e.g. in CCListCommunication), and
// networking is not implemented.
export function CloseHandle(hObject) {
    throw new Error('CloseHandle: not a file handle (network handles are deferred)');
}

// ---------------------------------------------------------------------------------------------------------------
// FindFirstFileA / FindNextFileA / FindClose
// ---------------------------------------------------------------------------------------------------------------

class HostFindHandle {                                 // find handle returned by FindFirstFileA
    constructor(matches) { this.matches = matches; this.i = 0; this.open = true; }
}

// Case-insensitive '*' / '?' match of a file name against a pattern.
// UNVERIFIED: the Win32 8.3 short-name matching (e.g. "*.map" also matching "x.mapx" via "X~1.MAP") and the
// DOS wildcard quirks are not emulated; no file in assets/ is affected.
function wildMatch(pat, name) {
    const p = pat.toLowerCase(), s = name.toLowerCase();
    let pi = 0, si = 0, starP = -1, starS = 0;
    while (si < s.length) {
        if (pi < p.length && (p[pi] === '?' || p[pi] === s[si])) { pi++; si++; }
        else if (pi < p.length && p[pi] === '*') { starP = pi++; starS = si; }
        else if (starP >= 0) { pi = starP + 1; si = ++starS; }
        else return false;
    }
    while (pi < p.length && p[pi] === '*') pi++;
    return pi === p.length;
}

// Find results are sorted like an NTFS directory: names compared after upper-casing, by code unit.
// UNVERIFIED: the exact NTFS upcase-table collation for bytes >= 0x80 (all asset names are ASCII).
function ntfsCompare(a, b) {
    const x = a.toUpperCase(), y = b.toUpperCase();
    return x < y ? -1 : (x > y ? 1 : 0);
}

// Fill W32_WIN32_FIND_DATAA (cFileName = cp1251 bytes + NUL, file name only, original case;
// dwFileAttributes 0x20 FILE_ATTRIBUTE_ARCHIVE; nFileSizeLow = size; others 0).
function fillFindData(fd, key) {
    const name = key.slice(key.lastIndexOf('\\') + 1);
    fd.field_0x0 = 0x20;                               // dwFileAttributes = FILE_ATTRIBUTE_ARCHIVE
    for (const t of [fd.field_0x4, fd.field_0xc, fd.field_0x14]) { t.field_0x0 = 0; t.field_0x4 = 0; } // FILETIMEs
    fd.field_0x1c = 0;                                 // nFileSizeHigh
    fd.field_0x20 = CRT_FILES[key].length >>> 0;       // nFileSizeLow
    fd.field_0x24 = 0;                                 // dwReserved0
    fd.field_0x28 = 0;                                 // dwReserved1
    const cf = fd.field_0x2c;                          // cFileName char[260]
    cf.fill(0);
    // UNVERIFIED: names longer than MAX_PATH-1 cannot occur in the store (asset names are short).
    for (let i = 0; i < name.length && i < 259; i++) cf[i] = name.charCodeAt(i) & 0xff;
    fd.field_0x130.fill(0);                            // cAlternateFileName char[14] ("others 0")
}

// FindFirstFileA. The only caller is CMapList, with "Maps\\*.map"; it compares the result with -1 and reads
// only cFileName.
export function FindFirstFileA(lpFileName, lpFindFileData) {
    const pat = hostCString(lpFileName).replace(/\//g, '\\');
    const cut = pat.lastIndexOf('\\');
    const dir = normName(cut >= 0 ? pat.slice(0, cut) : '');
    const namePat = pat.slice(cut + 1);
    const matches = [];
    for (const k of Object.keys(CRT_FILES)) {
        const kc = k.lastIndexOf('\\');
        const kdir = normName(kc >= 0 ? k.slice(0, kc) : '');
        if (kdir === dir && wildMatch(namePat, k.slice(kc + 1))) matches.push(k);
    }
    // UNVERIFIED: the last-error on "no match" (ERROR_FILE_NOT_FOUND) is not set; the caller does not read it
    // after FindFirstFileA.
    if (matches.length === 0) return -1;               // INVALID_HANDLE_VALUE
    matches.sort((a, b) => ntfsCompare(a.slice(a.lastIndexOf('\\') + 1), b.slice(b.lastIndexOf('\\') + 1)));
    const h = new HostFindHandle(matches);
    fillFindData(lpFindFileData, matches[0]);
    return h;
}

// FindNextFileA: writes the next match and returns 1; at the end sets the last-error to ERROR_NO_MORE_FILES
// (0x12), which CMapList checks, and returns 0.
export function FindNextFileA(hFindFile, lpFindFileData) {
    if (!(hFindFile instanceof HostFindHandle) || !hFindFile.open) throw new Error('FindNextFileA: not an open find handle');
    for (;;) {
        hFindFile.i++;
        if (hFindFile.i >= hFindFile.matches.length) {
            setLastError(0x12);                        // ERROR_NO_MORE_FILES
            return 0;
        }
        // UNVERIFIED: a matched file removed from the store after FindFirstFileA is skipped (no live case).
        if (CRT_FILES[hFindFile.matches[hFindFile.i]] instanceof Uint8Array) break;
    }
    fillFindData(lpFindFileData, hFindFile.matches[hFindFile.i]);
    return 1;
}

// FindClose: drops the find handle and returns 1 (CMapList ignores the result).
export function FindClose(hFindFile) {
    if (!(hFindFile instanceof HostFindHandle) || !hFindFile.open) throw new Error('FindClose: not an open find handle');
    hFindFile.open = false;
    return 1;
}
