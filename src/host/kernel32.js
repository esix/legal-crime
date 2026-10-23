// KERNEL32 time / sync / misc imports and the unused WINMM timer imports of Capone.EXE for the main-thread host.
// Each export has the exact import name used by src/runtime/win32.js.
//
// Not implemented here (owned by the files / audio modules): CreateFileA, ReadFile, CloseHandle, FindFirstFileA,
// FindNextFileA, FindClose (they set the last-error through setLastError below), Beep.
import { H } from './state.js';
import { hostTickMs } from '../runtime/hosttime.js';
import { cstrToJs } from './text.js';

// ---- time ----

// GetTickCount — used by the game's tick getter. hostTickMs() (src/runtime/hosttime.js): exact milliseconds,
// 1 ms resolution, unsigned 32-bit.
export function GetTickCount() {
    return hostTickMs();
}

// Sleep — 21 call sites (250 ms, 1000 ms, 500 ms, ...). Busy-waits on hostTickMs() until `ms` have elapsed,
// without yielding. Input arriving meanwhile is queued by the browser and delivered when the current task returns;
// timers coalesce (one WM_TIMER at most).
// Returns undefined (VOID; one caller uses the stale return value, UNVERIFIED there).
export function Sleep(dwMilliseconds) {
    const ms = dwMilliseconds >>> 0;
    const start = hostTickMs();
    while (((hostTickMs() - start) >>> 0) < ms) {
        // busy-wait
    }
}

// ---- last error ----

// GetLastError — used by CMapList (== 0x12 ERROR_NO_MORE_FILES) and sub_468ed0.
// The host thread's last-error value, set only by the shims that document it (CreateFileA → 2,
// FindNextFileA → 18) through setLastError.
export function GetLastError() {
    return H.lastError;
}
// Host helper for the files module (not an import): SetLastError semantics.
export function setLastError(v) {
    H.lastError = v >>> 0;
}

// ---- misc ----

// OutputDebugStringA — called only on failure (sub_407932 "createcompatible dc failed\n").
// Decodes cp1251 and writes to console.debug. No game-visible effect.
export function OutputDebugStringA(lpOutputString) {
    console.debug(cstrToJs(lpOutputString));
}

// GlobalAlloc — used by sub_439830 GlobalAlloc(GMEM_FIXED 0, cbExtra + 0x12) and sub_439fa0
// GlobalAlloc(0, data cksize) as raw byte buffers; the result is tested for 0.
// GMEM_FIXED → new Uint8Array(n) (UNVERIFIED: the original block is uninitialised; zero here).
// Other flags only on dead paths: GMEM_MOVEABLE (0x2) → { mem: Uint8Array(n), lock: 0 } handle object.
const GMEM_MOVEABLE = 0x2;      // winbase.h
const memOwner = new WeakMap(); // mem → moveable handle (GlobalHandle, dead path)
export function GlobalAlloc(uFlags, dwBytes) {
    const n = dwBytes >>> 0;
    if ((uFlags & GMEM_MOVEABLE) === 0) {
        return new Uint8Array(n);
    }
    const h = { mem: new Uint8Array(n), lock: 0 };   // GMEM_ZEROINIT (0x40) is implied by the zero fill
    memOwner.set(h.mem, h);
    return h;
}

// GlobalFree — 19 call sites (CSoundSlot, sub_439830, sub_439fa0); the result is ignored.
// No-op; returns 0 (NULL = success).
export function GlobalFree(hMem) {
    return 0;
}

// GlobalLock — dead (sub_439ec3, CMidiStream). Returns handle.mem for completeness.
export function GlobalLock(hMem) {
    hMem.lock = hMem.lock + 1;
    return hMem.mem;
}

// GlobalUnlock — dead. Returns 0.
export function GlobalUnlock(hMem) {
    return 0;
}

// GlobalHandle — dead. Returns the handle object owning the given mem.
export function GlobalHandle(pMem) {
    const h = memOwner.get(pMem);
    return h === undefined ? 0 : h;
}

// ---- network synchronisation (not implemented) ----
// CreateMutexA, ReleaseMutex, WaitForSingleObject, GetCurrentThread, SetThreadPriority are called only
// by network classes (CCListCommunication etc.).
/** @returns {number} */
export function CreateMutexA(..._args) { throw new Error('unported CreateMutexA'); }             // network, not implemented
/** @returns {number} */
export function ReleaseMutex(..._args) { throw new Error('unported ReleaseMutex'); }             // network, not implemented
/** @returns {number} */
export function WaitForSingleObject(..._args) { throw new Error('unported WaitForSingleObject'); } // network, not implemented
export function GetCurrentThread(..._args) { throw new Error('unported GetCurrentThread'); }     // network, not implemented
export function SetThreadPriority(..._args) { throw new Error('unported SetThreadPriority'); }   // network, not implemented

// ---- WINMM multimedia timers (dead) ----
// timeSetEvent / timeKillEvent / timeBeginPeriod / timeEndPeriod are called only by CDSoundStream (dead code,
// sub_468670 / sub_468716); InterlockedExchange likewise (sub_468670 / sub_4688a0). timeGetTime is not imported.
export function timeSetEvent(..._args) { throw new Error('unported timeSetEvent'); }             // dead code
export function timeKillEvent(..._args) { throw new Error('unported timeKillEvent'); }           // dead code
export function timeBeginPeriod(..._args) { throw new Error('unported timeBeginPeriod'); }       // dead code
export function timeEndPeriod(..._args) { throw new Error('unported timeEndPeriod'); }           // dead code
export function InterlockedExchange(..._args) { throw new Error('unported InterlockedExchange'); } // dead code
