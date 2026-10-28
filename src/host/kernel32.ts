// KERNEL32 time / sync / misc imports and the unused WINMM timer imports of Capone.EXE for the main-thread host.
// Each export has the exact import name used by src/runtime/win32.ts.
//
// The game runs on the browser main thread with no threads of its own, so time is the host tick
// (runtime/hosttime.ts) and Sleep busy-waits. The thread / mutex imports, used only by the unported network code,
// and the Global* memory imports, which nothing in the port calls, throw.
import { H } from './state.ts';
import { hostTickMs } from '../runtime/hosttime.ts';
import { cstrToJs } from './text.ts';
import type { CText } from './draw.ts';

// ---- time ----

// GetTickCount — used by the game's tick getter. hostTickMs() (src/runtime/hosttime.ts): exact milliseconds,
// 1 ms resolution, unsigned 32-bit.
export function GetTickCount(): number {
    return hostTickMs();
}

// Sleep — called by the menu screens, CApp, crtSleep and the network code (250 ms, 1000 ms, 500 ms, ...).
// Busy-waits on hostTickMs() until `ms` have elapsed, without yielding. Input arriving meanwhile is queued by the
// browser and delivered when the current task returns; timers coalesce (one WM_TIMER at most).
// Returns undefined (VOID). Divergence: one caller uses the stale value Sleep leaves in the return register; it
// gets undefined here.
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

// GlobalAlloc / GlobalFree / GlobalLock / GlobalUnlock / GlobalHandle — not called by the port. The original's
// callers are the wave loaders (CSoundSlot, sub_439830, sub_439fa0), replaced by host/audio.ts loadSound, and the
// dead CMidiStream (sub_439ec3).
export function GlobalAlloc(..._args: unknown[]): never { throw new Error('unported GlobalAlloc'); }               // dead code
export function GlobalFree(..._args: unknown[]): never { throw new Error('unported GlobalFree'); }                 // dead code
export function GlobalLock(..._args: unknown[]): never { throw new Error('unported GlobalLock'); }                 // dead code
export function GlobalUnlock(..._args: unknown[]): never { throw new Error('unported GlobalUnlock'); }             // dead code
export function GlobalHandle(..._args: unknown[]): never { throw new Error('unported GlobalHandle'); }             // dead code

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
