// kernel32.js — KERNEL32 time / sync / misc imports and the dead WINMM time imports of Capone.EXE for the
// main-thread host (docs/specs/host-layer.md §3.5, §10, §10 dead/network table; host-layer.json "imports").
// Each export has the exact import name used by src/runtime/win32.js.
//
// Not implemented here (owned by the files / audio modules): CreateFileA, ReadFile, CloseHandle, FindFirstFileA,
// FindNextFileA, FindClose (they set the last-error through setLastError below), Beep.
import { H } from './state.js';
import { hostTickMs } from '../runtime/hosttime.js';
import { cstrToJs } from './text.js';

// ---- time ----

// GetTickCount — IAT 0x401ef0; sub_408b87 @0x408b8a (the game's tick getter). §3.6 Q-TIME-1: hostTickMs()
// (src/runtime/hosttime.js), exact milliseconds, 1 ms resolution, unsigned 32-bit.
export function GetTickCount() {
    return hostTickMs();
}

// Sleep — IAT 0x401f14; 21 live sites (0x407743 250 ms, 0x419cef 1000 ms, 0x41ac48 500 ms, ...). §3.5: busy-wait
// on hostTickMs() until `ms` have elapsed, without yielding. Input arriving meanwhile is queued by the browser and
// delivered when the current task returns; timers coalesce (one WM_TIMER at most, §3.3 step 2).
// Returns undefined (VOID; free_402d20.js uses the stale eax, UNVERIFIED there).
export function Sleep(dwMilliseconds) {
    const ms = dwMilliseconds >>> 0;
    const start = hostTickMs();
    while (((hostTickMs() - start) >>> 0) < ms) {
        // busy-wait (§3.5 decision 2026-10-13)
    }
}

// ---- last error ----

// GetLastError — IAT 0x401ed8; sub_4483d4 (CMapList.js:140, == 0x12 ERROR_NO_MORE_FILES), sub_468ed0.
// §10: the host thread's last-error value, set only by the shims that document it (CreateFileA → 2,
// FindNextFileA → 18) through setLastError.
export function GetLastError() {
    return H.lastError;
}
// Host helper for the files module (not an import): SetLastError semantics.
export function setLastError(v) {
    H.lastError = v >>> 0;
}

// ---- misc ----

// OutputDebugStringA — IAT 0x401f10; live only on failure (0x40797a sub_407932 "createcompatible dc failed\n"
// 0x4768a1). §10: decode cp1251, console.debug(text). No game-visible effect.
export function OutputDebugStringA(lpOutputString) {
    console.debug(cstrToJs(lpOutputString));
}

// GlobalAlloc — IAT 0x401eec; live: sub_439830 GlobalAlloc(GMEM_FIXED 0, cbExtra + 0x12), sub_439fa0
// GlobalAlloc(0, data cksize); used as raw byte buffers (rd16u/subarray/memmove); result tested for 0.
// §10: GMEM_FIXED → new Uint8Array(n) (UNVERIFIED: the original block is uninitialised; zero here).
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

// GlobalFree — IAT 0x401ef4; 19 live sites (CSoundSlot, sub_439830, sub_439fa0); result ignored except as stale
// eax. §10: no-op (decision X7); return 0 (NULL = success).
export function GlobalFree(hMem) {
    return 0;
}

// GlobalLock — IAT 0x401ee0; dead (sub_439ec3, CMidiStream). §10 "Dead: for completeness return handle.mem".
export function GlobalLock(hMem) {
    hMem.lock = hMem.lock + 1;
    return hMem.mem;
}

// GlobalUnlock — IAT 0x401ee4; dead. §10 "Dead: return 0".
export function GlobalUnlock(hMem) {
    return 0;
}

// GlobalHandle — IAT 0x401ee8; dead. §10 "Dead: return the handle object owning the given mem".
export function GlobalHandle(pMem) {
    const h = memOwner.get(pMem);
    return h === undefined ? 0 : h;
}

// ---- network synchronisation (deferred) ----
// §1 / §10: CreateMutexA, ReleaseMutex, WaitForSingleObject, GetCurrentThread, SetThreadPriority are called only
// by network classes (CCListCommunication etc.).
/** @returns {number} */
export function CreateMutexA(..._args) { throw new Error('unported CreateMutexA'); }             // deferred: network (decision 2026-10-12)
/** @returns {number} */
export function ReleaseMutex(..._args) { throw new Error('unported ReleaseMutex'); }             // deferred: network (decision 2026-10-12)
/** @returns {number} */
export function WaitForSingleObject(..._args) { throw new Error('unported WaitForSingleObject'); } // deferred: network (decision 2026-10-12)
export function GetCurrentThread(..._args) { throw new Error('unported GetCurrentThread'); }     // deferred: network (decision 2026-10-12)
export function SetThreadPriority(..._args) { throw new Error('unported SetThreadPriority'); }   // deferred: network (decision 2026-10-12)

// ---- WINMM multimedia timers (dead) ----
// §1: timeSetEvent / timeKillEvent / timeBeginPeriod / timeEndPeriod are called only by CDSoundStream (X6 dead,
// sub_468670 / sub_468716); InterlockedExchange likewise (sub_468670 / sub_4688a0). timeGetTime is not imported.
export function timeSetEvent(..._args) { throw new Error('unported timeSetEvent'); }             // dead code (X6)
export function timeKillEvent(..._args) { throw new Error('unported timeKillEvent'); }           // dead code (X6)
export function timeBeginPeriod(..._args) { throw new Error('unported timeBeginPeriod'); }       // dead code (X6)
export function timeEndPeriod(..._args) { throw new Error('unported timeEndPeriod'); }           // dead code (X6)
export function InterlockedExchange(..._args) { throw new Error('unported InterlockedExchange'); } // dead code (X6)
