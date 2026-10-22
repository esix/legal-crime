// files.js — virtual file store, persistence and the Win32 file imports (docs/specs/host-layer.md §9, §10,
// §3.5 "Assets", Q-FS-1 = preload, Q-FS-2 = sorted).
//
// The store is crt.js CRT_FILES (key = path relative to the game directory with '\' separators and the on-disk
// case of js-port/assets, value = Uint8Array). The CRT shims (fopen & co.) and the Win32 shims below
// (CreateFileA/ReadFile/FindFirstFileA, and mmioOpenA in the audio module) use this same table (§9).
// Lookup is case-insensitive with '/' == '\' (the rule of crt.js crtFileKey).
//
// Owns the H key (src/host/state.js) `files` (= CRT_FILES). Sets the thread last-error value only where §10 says
// the shim does (CreateFileA miss = 2, FindNextFileA end = 18), through core's setLastError (kernel32.js);
// GetLastError (kernel32.js) returns it.
//
// Imports implemented here (§10): CreateFileA, ReadFile, CloseHandle (file handles; any other handle kind throws,
// see closeFileHandle), FindFirstFileA, FindNextFileA, FindClose.
// Not implemented (stay throwing stubs, §10/§11): GetFileSize, _lopen, _lread, _lclose (dead, X6 / unreferenced
// sub_407a35, sub_4467a0); SetFilePointer, WriteFile, DeleteFileA, GetFileType (CRT-internal: crt.js implements
// their effect directly, "Keep a throwing stub").
import { CRT_FILES, crtSetPersistHook } from '../port/crt.js';
import { ro_u8 } from '../runtime/image.js';
import { H } from './state.js';
import { setLastError } from './kernel32.js';
import { ASSET_MANIFEST } from './asset_manifest.js';

// state.js "files" (files module) = CRT_FILES. Assigned in preloadAssets(), not at module top level: crt.js and
// this module can sit on one ES import cycle (src/port -> runtime/win32.js barrel -> src/host), and reading the
// CRT_FILES binding during module evaluation could then hit its temporal dead zone.

// ---------------------------------------------------------------------------------------------------------------
// Names and keys
// ---------------------------------------------------------------------------------------------------------------

// char* operand (image VA or cp1251 byte view, _conventions.md §12b) -> JS string, one char per byte (the key
// form crt.js uses: crtJsName).
export function hostCString(p) {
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

// §9: "Leading .\ or the game directory prefix must be stripped; absolute paths outside it miss."
// The port never builds an absolute game-directory path (GetModuleFileNameA / GetCurrentDirectory are not called
// by game code, §11), so only the leading ".\" form is stripped; any absolute path (drive letter or leading '\')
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
// Persistence (§9: IndexedDB "capone-files", key = CRT key; written on CRT close/fflush of a written file and at
// exit (fcloseall -> close); overlaid on the store at startup, before WinMain).
// ---------------------------------------------------------------------------------------------------------------

const IDB_NAME = 'capone-files';                       // §9
const IDB_STORE = 'files';                             // UNVERIFIED: object-store name not given by the spec
let idb = null;                                        // IDBDatabase, null when unavailable

function idbOpen() {
    return new Promise((resolve) => {
        let req;
        try {
            req = indexedDB.open(IDB_NAME, 1);
        } catch (e) {
            // UNVERIFIED: no persistence when IndexedDB is unavailable (private mode / blocked storage);
            // the spec does not say what to do then.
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
// persisted key (a file the game created, e.g. LCData.bin, sub_45cd91 @0x45cf5a).
function overlayFile(key, value) {
    if (!(value instanceof Uint8Array)) return;
    const k = hostFileKey(key);
    CRT_FILES[k !== '' ? k : key] = value;
}

// ---------------------------------------------------------------------------------------------------------------
// Preload (§3.5 "Assets": every file of the §9 table is fetched before bootstrap step 4; Q-FS-1 = preload)
// ---------------------------------------------------------------------------------------------------------------

const FETCH_PARALLEL = 8;                              // host detail (not game-visible)

// Fetch every manifest file (relative to the page: 'assets/<path>') into CRT_FILES, then overlay the persisted
// files, then install the crt.js persistence hook. onProgress(done, total) is optional (bootstrap loading text).
export async function preloadAssets(onProgress) {
    H.files = CRT_FILES;                               // state.js "files"
    const total = ASSET_MANIFEST.length;
    let next = 0, done = 0;
    const worker = async () => {
        while (next < total) {
            const path = ASSET_MANIFEST[next++];
            const url = 'assets/' + path.split('/').map(encodeURIComponent).join('/');
            const resp = await fetch(url);
            if (!resp.ok) throw new Error('preloadAssets: ' + url + ' -> HTTP ' + resp.status);
            const bytes = new Uint8Array(await resp.arrayBuffer());
            CRT_FILES[path.replace(/\//g, '\\')] = bytes;       // §9 key: '\' separators, on-disk case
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
// Win32 file handles (CreateFileA / ReadFile / CloseHandle)
// ---------------------------------------------------------------------------------------------------------------

class HostFileHandle {                                 // §10 CreateFileA: "a file-handle object {key, pos, access}"
    constructor(key, access) { this.key = key; this.pos = 0; this.access = access; this.open = true; }
}

// CreateFileA — IAT 0x401eb4. Live site: sub_468ed0 @0x468ef1 (bitmap loader):
//   CreateFileA(name, GENERIC_READ 0x80000000, FILE_SHARE_READ 1, 0, OPEN_EXISTING 3, 0x8000080, 0); result
//   compared with -1. Dead site: CMidiStream sub_4467a0 (X6).
// §10: resolve name in the virtual file store; missing -> last-error 2, return -1 (INVALID_HANDLE_VALUE).
export function CreateFileA(lpFileName, dwDesiredAccess, dwShareMode, lpSecurityAttributes,
                            dwCreationDisposition, dwFlagsAndAttributes, hTemplateFile) {
    if ((dwCreationDisposition | 0) !== 3) {
        // Only OPEN_EXISTING is used by a live call site (sub_468ed0 @0x468ef1); the other dispositions would
        // create/truncate files, which no live Win32 caller does (the CRT uses its own fd layer, crt.js).
        throw new Error('CreateFileA: creation disposition ' + dwCreationDisposition + ' is not used by live code');
    }
    if ((dwDesiredAccess >>> 0) & 0x40000000) {
        // GENERIC_WRITE: WriteFile is CRT-internal (§11, throwing stub), so no live code writes through Win32.
        throw new Error('CreateFileA: GENERIC_WRITE is not used by live code');
    }
    const key = hostFileKey(hostCString(lpFileName));
    if (key === '') {
        setLastError(2);                               // ERROR_FILE_NOT_FOUND (§10)
        return -1;                                     // INVALID_HANDLE_VALUE
    }
    // UNVERIFIED: the last-error value after a successful open is left unchanged (§10 lists only the miss case).
    // Sharing checks against open CRT fds are not modelled: the only live caller opens PICS\*.bmp read-only with
    // FILE_SHARE_READ while no CRT stream has them open for writing.
    return new HostFileHandle(key, 1);                 // access bit 1 = GENERIC_READ (same bits as crt.js handles)
}

// ReadFile — IAT 0x401ebc. Live sites: sub_468ed0 @0x468f1a (0xe), @0x468f4e (0x28), @0x468fd5 (rowBytes*height):
//   ReadFile(h, buf, n, &numberOfBytesRead (localRef), 0); the game compares numberOfBytesRead with n.
// §10: copy min(n, size-pos) bytes into the destination, advance pos, write the count through the out-ref,
// return 1.
export function ReadFile(hFile, lpBuffer, nNumberOfBytesToRead, lpNumberOfBytesRead, lpOverlapped) {
    if (!(hFile instanceof HostFileHandle) || !hFile.open) throw new Error('ReadFile: not an open file handle');
    if (lpOverlapped !== 0) throw new Error('ReadFile: overlapped I/O is not used by live code');
    if (!ArrayBuffer.isView(lpBuffer)) throw new Error('ReadFile: destination is not a byte buffer');
    const dst = (lpBuffer instanceof Uint8Array) ? lpBuffer
        : new Uint8Array(lpBuffer.buffer, lpBuffer.byteOffset, lpBuffer.byteLength);
    const data = CRT_FILES[hFile.key];
    const n = nNumberOfBytesToRead >>> 0;
    const avail = data.length - hFile.pos;
    const k = (avail <= 0) ? 0 : ((n < avail) ? n : avail);
    // UNVERIFIED: a read larger than the destination buffer overruns adjacent memory in the original.
    if (k > dst.length) throw new Error('ReadFile: read past the end of the destination buffer');
    dst.set(data.subarray(hFile.pos, hFile.pos + k), 0);
    hFile.pos += k;
    if (lpNumberOfBytesRead !== 0) lpNumberOfBytesRead.set(k);
    return 1;
}

// Close a CreateFileA handle. Returns 1 if h was an open file handle, 0 if it is not a file handle.
// (Read-only Win32 handles have nothing to flush; CRT writes persist through crt.js, see persistFile.)
export function closeFileHandle(h) {
    if (!(h instanceof HostFileHandle) || !h.open) return 0;
    h.open = false;
    return 1;
}

// CloseHandle — IAT 0x401ecc. Live sites: sub_468ed0 @0x468fdc, @0x469097, @0x4690b9, @0x4690db (bitmap file;
// result ignored). Network site: CCListCommunication sub_4400f6 @0x440174 (mutex/thread handles).
// §10: release file host objects, return 1; network handles: deferred (throw).
export function CloseHandle(hObject) {
    if (closeFileHandle(hObject)) return 1;
    // deferred: network (decision 2026-10-12) — mutex/thread handles come only from the network classes.
    throw new Error('CloseHandle: not a file handle (network handles are deferred)');
}

// ---------------------------------------------------------------------------------------------------------------
// FindFirstFileA / FindNextFileA / FindClose
// ---------------------------------------------------------------------------------------------------------------

class HostFindHandle {                                 // §10 FindFirstFileA: "a find-handle object {matches, i}"
    constructor(matches) { this.matches = matches; this.i = 0; this.open = true; }
}

// Case-insensitive '*' / '?' match of a file name against a pattern (§10 FindFirstFileA).
// UNVERIFIED: the Win32 8.3 short-name matching (e.g. "*.map" also matching "x.mapx" via "X~1.MAP") and the
// DOS wildcard quirks are not emulated; no file in js-port/assets is affected.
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

// Q-FS-2 = sorted (NTFS directory order): names compared after upper-casing, by code unit.
// UNVERIFIED: the exact NTFS upcase-table collation for bytes >= 0x80 (all asset names are ASCII).
function ntfsCompare(a, b) {
    const x = a.toUpperCase(), y = b.toUpperCase();
    return x < y ? -1 : (x > y ? 1 : 0);
}

// Fill W32_WIN32_FIND_DATAA (§10: cFileName = cp1251 bytes + NUL, file name only, original case;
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

// FindFirstFileA — IAT 0x401ea8. Live site: CMapList sub_4483d4 @0x4483ee:
//   FindFirstFileA("Maps\\*.map" 0x48dd9c, W32_WIN32_FIND_DATAA); result compared with -1. Only cFileName is read.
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
    // UNVERIFIED: FindFirstFileA's own last-error on "no match" (ERROR_FILE_NOT_FOUND) is not set: §10 lists only
    // CreateFileA and FindNextFileA as setting it, and sub_4483d4 does not read it after FindFirstFileA.
    if (matches.length === 0) return -1;               // INVALID_HANDLE_VALUE
    matches.sort((a, b) => ntfsCompare(a.slice(a.lastIndexOf('\\') + 1), b.slice(b.lastIndexOf('\\') + 1)));
    const h = new HostFindHandle(matches);
    fillFindData(lpFindFileData, matches[0]);
    return h;
}

// FindNextFileA — IAT 0x401eac. Live site: sub_4483d4 @0x448492: nonzero -> next file; 0 -> GetLastError()
// compared with 0x12 (ERROR_NO_MORE_FILES) @0x4484a0.
// §10: advance; write the next match and return 1; at the end set the last-error to 18 (0x12) and return 0.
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

// FindClose — IAT 0x401eb0. Live sites: sub_4483d4 @0x4484b5, @0x448555, @0x44856a (result ignored).
// §10: drop the find handle; return 1.
export function FindClose(hFindFile) {
    if (!(hFindFile instanceof HostFindHandle) || !hFindFile.open) throw new Error('FindClose: not an open find handle');
    hFindFile.open = false;
    return 1;
}
