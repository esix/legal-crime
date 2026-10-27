// KERNEL32 time / sync / misc imports and the unused WINMM timer imports of Capone.EXE for the main-thread host.
// Each export has the exact import name used by src/runtime/win32.ts.
//
// The game runs on the browser main thread with no threads of its own, so time is the host tick
// (runtime/hosttime.ts), Sleep busy-waits, memory blocks are Uint8Arrays, and the thread / mutex imports, used
// only by the unported network code, throw.
import { H } from './state.ts';
import { hostTickMs } from '../runtime/hosttime.ts';
import { cstrToJs } from './text.ts';
import type { CText } from './draw.ts';

// A GMEM_MOVEABLE memory handle (GlobalAlloc, dead path).
interface GlobalHandleObject {
    mem: Uint8Array;
    lock: number;
}

// ---- time ----

// GetTickCount — used by the game's tick getter. hostTickMs() (src/runtime/hosttime.ts): exact milliseconds,
// 1 ms resolution, unsigned 32-bit.
export function GetTickCount(): number {
    return hostTickMs();
}

// Sleep — called by the menu screens, CApp, crtSleep and the network code (250 ms, 1000 ms, 500 ms, ...).
// Busy-waits on hostTickMs() until `ms` have elapsed, without yielding. Input arriving meanwhile is queued by the
// browser and delivered when the current task returns; timers coalesce (one WM_TIMER at most).
// Returns undefined (VOID; one caller uses the stale return value, UNVERIFIED there).
export function Sleep(dwMilliseconds: number): void {
    const ms = dwMilliseconds >>> 0;
    const start = hostTickMs();
    while (((hostTickMs() - start) >>> 0) < ms) {
        // busy-wait
    }
}

// ---- last error ----

// GetLastError — used by the network classes (after CreateMutexA) and sub_468ed0. No implemented import sets an
// error, so it stays 0.
export function GetLastError(): number {
    return H.lastError;
}

// CloseHandle. Only the network classes call it (mutex/thread handles, e.g. in CCListCommunication), and
// networking is not implemented.
export function CloseHandle(hObject: unknown): never {
    throw new Error('CloseHandle: network handles are not implemented');
}

// ---- misc ----

// OutputDebugStringA — called only on failure (sub_407932 "createcompatible dc failed\n").
// Decodes cp1251 and writes to console.debug. No game-visible effect.
export function OutputDebugStringA(lpOutputString: CText): void {
    console.debug(cstrToJs(lpOutputString));
}

// GlobalAlloc — not called by the port. The original's wave loaders, sub_439830 GlobalAlloc(GMEM_FIXED 0,
// cbExtra + 0x12) and sub_439fa0 GlobalAlloc(0, data cksize), are replaced by host/audio.ts loadSound.
// GMEM_FIXED → new Uint8Array(n) (UNVERIFIED: the original block is uninitialised; zero here).
// Other flags only on dead paths: GMEM_MOVEABLE (0x2) → { mem: Uint8Array(n), lock: 0 } handle object.
const GMEM_MOVEABLE = 0x2;      // winbase.h
const memOwner = new WeakMap<Uint8Array, GlobalHandleObject>(); // mem → moveable handle (GlobalHandle, dead path)
export function GlobalAlloc(uFlags: number, dwBytes: number): Uint8Array | GlobalHandleObject {
    const n = dwBytes >>> 0;
    if ((uFlags & GMEM_MOVEABLE) === 0) {
        return new Uint8Array(n);
    }
    const h = { mem: new Uint8Array(n), lock: 0 };   // GMEM_ZEROINIT (0x40) is implied by the zero fill
    memOwner.set(h.mem, h);
    return h;
}

// GlobalFree — not called by the port (the original's callers are CSoundSlot, sub_439830 and sub_439fa0, which
// load and free the wave data that host/audio.ts holds instead).
// No-op; returns 0 (NULL = success).
export function GlobalFree(hMem: Uint8Array | GlobalHandleObject | 0): number {
    return 0;
}

// GlobalLock — dead (sub_439ec3, CMidiStream). Returns handle.mem for completeness.
export function GlobalLock(hMem: GlobalHandleObject): Uint8Array {
    hMem.lock = hMem.lock + 1;
    return hMem.mem;
}

// GlobalUnlock — dead. Returns 0.
export function GlobalUnlock(hMem: GlobalHandleObject): number {
    return 0;
}

// GlobalHandle — dead. Returns the handle object owning the given mem.
export function GlobalHandle(pMem: Uint8Array): GlobalHandleObject | 0 {
    const h = memOwner.get(pMem);
    return h === undefined ? 0 : h;
}

// ---- network synchronisation (not implemented) ----
// CreateMutexA, ReleaseMutex, WaitForSingleObject, GetCurrentThread, SetThreadPriority are called only
// by network classes (CCListCommunication etc.).
export function CreateMutexA(..._args: unknown[]): number { throw new Error('unported CreateMutexA'); }             // network, not implemented
export function ReleaseMutex(..._args: unknown[]): number { throw new Error('unported ReleaseMutex'); }             // network, not implemented
export function WaitForSingleObject(..._args: unknown[]): number { throw new Error('unported WaitForSingleObject'); } // network, not implemented
export function GetCurrentThread(..._args: unknown[]): never { throw new Error('unported GetCurrentThread'); }     // network, not implemented
export function SetThreadPriority(..._args: unknown[]): never { throw new Error('unported SetThreadPriority'); }   // network, not implemented

// ---- WINMM multimedia timers (dead) ----
// timeSetEvent / timeKillEvent / timeBeginPeriod / timeEndPeriod are called only by CDSoundStream (dead code,
// sub_468670 / sub_468716); InterlockedExchange likewise (sub_468670 / sub_4688a0). timeGetTime is not imported.
export function timeSetEvent(..._args: unknown[]): never { throw new Error('unported timeSetEvent'); }             // dead code
export function timeKillEvent(..._args: unknown[]): never { throw new Error('unported timeKillEvent'); }           // dead code
export function timeBeginPeriod(..._args: unknown[]): never { throw new Error('unported timeBeginPeriod'); }       // dead code
export function timeEndPeriod(..._args: unknown[]): never { throw new Error('unported timeEndPeriod'); }           // dead code
export function InterlockedExchange(..._args: unknown[]): never { throw new Error('unported InterlockedExchange'); } // dead code
