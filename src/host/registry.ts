// Host registry and the ADVAPI32 imports (RegOpenKeyA, RegQueryValueExA; the game imports no other registry
// functions).
//
// The game reads exactly one value: HKLM\SOFTWARE\Byte Enchanters Oy Inc.\Legal Crime, value VIDEOLOC (REG_SZ),
// in the video player. Video behaves as missing in the port, so the host registry is a static table with the key
// absent: RegOpenKeyA returns ERROR_FILE_NOT_FOUND and the video player logs "Couldn't open registry key ..." to
// lc.err, exactly as with the key absent.
//
// Owns the H key `registry` (src/host/state.ts).
import { H } from './state.ts';
import type { RegistryKey } from './state.ts';
import type { Ref } from '../runtime/mem.ts';

// Static host registry: full key path (root name + '\' + subkey, compared case-insensitively) ->
// { values: { NAME: { type, data: Uint8Array } } }. Empty: video is treated as not installed.
const HOST_REGISTRY: Record<string, RegistryKey> = {};
H.registry = HOST_REGISTRY;                            // state.ts "registry"

const ROOTS: Record<number, string> = {                                        // predefined HKEY values (winreg.h)
    0x80000000: 'HKEY_CLASSES_ROOT',
    0x80000001: 'HKEY_CURRENT_USER',
    0x80000002: 'HKEY_LOCAL_MACHINE',
    0x80000003: 'HKEY_USERS',
};

const ERROR_SUCCESS = 0;
const ERROR_FILE_NOT_FOUND = 2;
const ERROR_INVALID_HANDLE = 6;
const ERROR_MORE_DATA = 234;

class HostHKey {                                       // HKEY host object returned by RegOpenKeyA
    declare path: string;
    declare entry: RegistryKey;
    constructor(path: string, entry: RegistryKey) { this.path = path; this.entry = entry; }
}

// char* (JS string or byte view) -> JS string, one char per byte (cp1251 bytes kept as char codes).
function cstr(p: string | ArrayBufferView): string {
    if (typeof p === 'string') return p;
    let s = '';
    if (!ArrayBuffer.isView(p)) throw new Error('registry: string operand is neither a string nor a byte view');
    const b = (p instanceof Uint8Array) ? p : new Uint8Array(p.buffer, p.byteOffset, p.byteLength);
    for (let i = 0; i < b.length && b[i] !== 0; i++) s += String.fromCharCode(b[i]);
    return s;
}

function lookupKey(path: string): [string, RegistryKey] | null {
    const n = path.toLowerCase();
    for (const k of Object.keys(HOST_REGISTRY)) if (k.toLowerCase() === n) return [k, HOST_REGISTRY[k]];
    return null;
}

// RegOpenKeyA — the only call is in the video player:
//   RegOpenKeyA(HKEY_LOCAL_MACHINE 0x80000002, "SOFTWARE\Byte Enchanters Oy Inc.\Legal Crime", &hkey);
//   nonzero -> logs "Couldn't open registry key ...".
// Looks the key up in the host registry table (empty -> ERROR_FILE_NOT_FOUND = 2); if present sets an
// HKEY host object and returns 0. No RegCloseKey is imported (the key is leaked in the original).
export function RegOpenKeyA(hKey: HostHKey | number, lpSubKey: string | ArrayBufferView | 0, phkResult: Ref<HostHKey | number>): number {
    let base: string;
    if (hKey instanceof HostHKey) base = hKey.path;
    else if (ROOTS[(hKey as number) >>> 0] !== undefined) base = ROOTS[(hKey as number) >>> 0];
    else return ERROR_INVALID_HANDLE;
    const sub = (lpSubKey === 0) ? '' : cstr(lpSubKey);
    const path = sub === '' ? base : base + '\\' + sub;
    const hit = lookupKey(path);
    if (hit === null) return ERROR_FILE_NOT_FOUND;
    phkResult.set(new HostHKey(hit[0], hit[1]));
    return ERROR_SUCCESS;
}

// RegQueryValueExA — the only call is in the video player:
//   RegQueryValueExA(hkey, "VIDEOLOC", 0, 0 (lpType NULL), data Int8Array(0x100), &cbData = 0xff);
//   nonzero -> logs "Couldn't find video path.". Reached only after RegOpenKeyA succeeded, i.e. never with the
//   empty host registry.
// Value exists (REG_SZ): copies the bytes + NUL (at most cbData), sets cbData = length incl. NUL, returns 0;
// longer than cbData -> ERROR_MORE_DATA (234) without NUL-terminating; missing -> ERROR_FILE_NOT_FOUND (2).
export function RegQueryValueExA(hKey: HostHKey | number, lpValueName: string | ArrayBufferView | 0, lpReserved: number, lpType: Ref<number> | 0,
                                 lpData: ArrayBufferView | 0, lpcbData: Ref<number> | 0): number {
    if (!(hKey instanceof HostHKey)) return ERROR_INVALID_HANDLE;
    const name = (lpValueName === 0) ? '' : cstr(lpValueName).toLowerCase();
    let v: { type: number, data: Uint8Array } | null = null;
    for (const k of Object.keys(hKey.entry.values || {})) if (k.toLowerCase() === name) v = hKey.entry.values![k];
    if (v === null) return ERROR_FILE_NOT_FOUND;
    if (lpType !== 0) lpType.set(v.type);
    const len = v.data.length;                         // REG_SZ data stored with its terminating NUL
    if (lpData === 0) {                                // size query
        if (lpcbData !== 0) lpcbData.set(len);
        return ERROR_SUCCESS;
    }
    const dst = (lpData instanceof Uint8Array) ? lpData
        : new Uint8Array(lpData.buffer, lpData.byteOffset, lpData.byteLength);
    const cb = (lpcbData as Ref<number>).get() >>> 0;
    if (len > cb) {
        // UNVERIFIED: the SDK leaves the buffer contents undefined on ERROR_MORE_DATA; here cbData bytes are
        // copied without a terminator.
        dst.set(v.data.subarray(0, Math.min(cb, dst.length)), 0);
        (lpcbData as Ref<number>).set(len);
        return ERROR_MORE_DATA;
    }
    dst.set(v.data, 0);
    (lpcbData as Ref<number>).set(len);
    return ERROR_SUCCESS;
}
