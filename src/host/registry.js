// registry.js — host registry and the ADVAPI32 imports (docs/specs/host-layer.md §8, §10, §3.6 Q-VID-2).
//
// The game reads exactly one value: HKLM\SOFTWARE\Byte Enchanters Oy Inc.\Legal Crime, value VIDEOLOC (REG_SZ),
// in sub_468215 (C4681e0.js). Decision 2026-10-13 (§3.6, Q-AUD-2 / Q-VID-1/2): video behaves as missing and
// VIDEOLOC is absent from the host registry; §8: "Host registry = a static table (default: key absent)".
// So the table below is empty: RegOpenKeyA returns ERROR_FILE_NOT_FOUND and sub_468215 logs
// "Couldn't open registry key ..." (0x49ef49) to lc.err, exactly as with the key absent.
//
// Owns the H key `registry` (src/host/state.js).
// Imports implemented: RegOpenKeyA, RegQueryValueExA. (RegCloseKey / RegCreateKey* / RegSetValueEx* are not
// imported by Capone.EXE, §1 "Not imported".)
import { ro_u8 } from '../runtime/image.js';
import { H } from './state.js';

// Static host registry: full key path (root name + '\' + subkey, compared case-insensitively) ->
// { values: { NAME: { type, data: Uint8Array } } }. Empty by decision (§8, §3.6).
const HOST_REGISTRY = {};
H.registry = HOST_REGISTRY;                            // state.js "registry" (files module)

const ROOTS = {                                        // predefined HKEY values (winreg.h)
    0x80000000: 'HKEY_CLASSES_ROOT',
    0x80000001: 'HKEY_CURRENT_USER',
    0x80000002: 'HKEY_LOCAL_MACHINE',
    0x80000003: 'HKEY_USERS',
};

const ERROR_SUCCESS = 0;
const ERROR_FILE_NOT_FOUND = 2;
const ERROR_INVALID_HANDLE = 6;
const ERROR_MORE_DATA = 234;

class HostHKey {                                       // §10 RegOpenKeyA: "set an HKEY host object"
    constructor(path, entry) { this.path = path; this.entry = entry; }
}

// char* (image VA or byte view) -> JS string, one char per byte (cp1251 bytes kept as char codes).
function cstr(p) {
    let s = '';
    if (typeof p === 'number') {
        for (let a = p; ; a++) { const c = ro_u8(a); if (c === 0) break; s += String.fromCharCode(c); }
        return s;
    }
    if (!ArrayBuffer.isView(p)) throw new Error('registry: string operand is neither an image VA nor a byte view');
    const b = (p instanceof Uint8Array) ? p : new Uint8Array(p.buffer, p.byteOffset, p.byteLength);
    for (let i = 0; i < b.length && b[i] !== 0; i++) s += String.fromCharCode(b[i]);
    return s;
}

function lookupKey(path) {
    const n = path.toLowerCase();
    for (const k of Object.keys(HOST_REGISTRY)) if (k.toLowerCase() === n) return [k, HOST_REGISTRY[k]];
    return null;
}

// RegOpenKeyA — IAT 0x401e18. Live site: sub_468215 @0x468240:
//   RegOpenKeyA(HKEY_LOCAL_MACHINE 0x80000002, "SOFTWARE\Byte Enchanters Oy Inc.\Legal Crime" 0x49ef1c, &hkey
//   (localRef)); nonzero -> sub_437280("Couldn't open registry key ...", 0x72).
// §10: look the key up in the host registry table (default empty -> ERROR_FILE_NOT_FOUND = 2); if present set an
// HKEY host object and return 0. No RegCloseKey is imported (the key is leaked in the original).
export function RegOpenKeyA(hKey, lpSubKey, phkResult) {
    let base;
    if (hKey instanceof HostHKey) base = hKey.path;
    else if (ROOTS[hKey >>> 0] !== undefined) base = ROOTS[hKey >>> 0];
    else return ERROR_INVALID_HANDLE;
    const sub = (lpSubKey === 0) ? '' : cstr(lpSubKey);
    const path = sub === '' ? base : base + '\\' + sub;
    const hit = lookupKey(path);
    if (hit === null) return ERROR_FILE_NOT_FOUND;
    phkResult.set(new HostHKey(hit[0], hit[1]));
    return ERROR_SUCCESS;
}

// RegQueryValueExA — IAT 0x401e1c. Live site: sub_468215 @0x46827f:
//   RegQueryValueExA(hkey, "VIDEOLOC" 0x49ef68, 0, 0 (lpType NULL), data Int8Array(0x100), &cbData = 0xff
//   (localRef)); nonzero -> sub_437280("Couldn't find video path.", 0x78). Reached only after RegOpenKeyA
//   succeeded, i.e. never with the empty host registry.
// §10: value exists (REG_SZ): copy the bytes + NUL (at most cbData), set cbData = length incl. NUL, return 0;
// longer than cbData -> ERROR_MORE_DATA (234) without NUL-terminating; missing -> ERROR_FILE_NOT_FOUND (2).
export function RegQueryValueExA(hKey, lpValueName, lpReserved, lpType, lpData, lpcbData) {
    if (!(hKey instanceof HostHKey)) return ERROR_INVALID_HANDLE;
    const name = (lpValueName === 0) ? '' : cstr(lpValueName).toLowerCase();
    let v = null;
    for (const k of Object.keys(hKey.entry.values || {})) if (k.toLowerCase() === name) v = hKey.entry.values[k];
    if (v === null) return ERROR_FILE_NOT_FOUND;
    if (lpType !== 0) lpType.set(v.type);
    const len = v.data.length;                         // REG_SZ data stored with its terminating NUL
    if (lpData === 0) {                                // size query
        if (lpcbData !== 0) lpcbData.set(len);
        return ERROR_SUCCESS;
    }
    const dst = (lpData instanceof Uint8Array) ? lpData
        : new Uint8Array(lpData.buffer, lpData.byteOffset, lpData.byteLength);
    const cb = lpcbData.get() >>> 0;
    if (len > cb) {
        // UNVERIFIED: the SDK leaves the buffer contents undefined on ERROR_MORE_DATA; the spec says "without
        // NUL-terminating", so cbData bytes are copied without a terminator.
        dst.set(v.data.subarray(0, Math.min(cb, dst.length)), 0);
        lpcbData.set(len);
        return ERROR_MORE_DATA;
    }
    dst.set(v.data, 0);
    lpcbData.set(len);
    return ERROR_SUCCESS;
}
