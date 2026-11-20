// KERNEL32 time / sync / misc imports and the unused WINMM timer imports of Capone.EXE for the main-thread host.
// Each export has the exact import name used by src/runtime/win32.ts.
//
// The game runs on the browser main thread with no threads of its own, so time is the host tick
// (runtime/hosttime.ts) and Sleep busy-waits. The thread / mutex imports, used only by the network code, and the
// Global* memory imports, which nothing in the port calls, throw.
import { H } from "./state.ts";
import { hostTickMs } from "../runtime/hosttime.ts";
import { cstrToJs } from "./text.ts";
import type { CText } from "../runtime/mem.ts";

// ---- time ----

/**
 * GetTickCount — used by the game's tick getter.
 *
 * hostTickMs() (src/runtime/hosttime.ts): exact milliseconds, 1 ms resolution, unsigned 32-bit.
 */
export function GetTickCount(): number {
    return hostTickMs();
}

/**
 * Sleep — called by the menu screens, CApp, crtSleep and the network code (250 ms, 1000 ms, 500 ms, ...).
 *
 * Busy-waits on hostTickMs() until `ms` have elapsed, without yielding. Input arriving meanwhile is queued by the
 * browser and delivered when the current task returns; timers coalesce (one WM_TIMER at most).
 */
export function Sleep(dwMilliseconds: number): void {
    const ms = dwMilliseconds >>> 0;
    const start = hostTickMs();
    while (((hostTickMs() - start) >>> 0) < ms) {
        // busy-wait
    }
}

// ---- last error ----

/**
 * GetLastError — used by the three network comms' stop(), after a failed WaitForSingleObject (CCListCommunication,
 * CCUDPGameCommunication, CCUDPGameServerComm).
 *
 * No implemented import sets an error, so it stays 0.
 */
export function GetLastError(): number {
    return H.lastError;
}

/**
 * CloseHandle.
 *
 * Only the network classes call it (mutex/thread handles, e.g. in CCListCommunication). OS call not implemented (see
 * "What stops it running", CGameCommunication.ts).
 */
export function CloseHandle(hObject: unknown): never {
    throw new Error("CloseHandle: network handles are not implemented");
}

// ---- misc ----

/**
 * OutputDebugStringA — nothing in the port calls it (the original's callers, sub_4078d2, sub_407932 and sub_407a35,
 * are not ported).
 *
 * Decodes cp1251 and writes to console.debug. No game-visible effect.
 */
export function OutputDebugStringA(lpOutputString: CText): void {
    console.debug(cstrToJs(lpOutputString));
}

// GlobalAlloc / GlobalFree / GlobalLock / GlobalUnlock / GlobalHandle — not called by the port. The original's
// callers are the wave loaders (CSoundSlot, sub_439830, sub_439fa0), replaced by host/audio.ts loadSound, and the
// dead CMidiStream (sub_439ec3).

export function GlobalAlloc(..._args: unknown[]): never { throw new Error("unported GlobalAlloc"); }               // dead code
export function GlobalFree(..._args: unknown[]): never { throw new Error("unported GlobalFree"); }                 // dead code
export function GlobalLock(..._args: unknown[]): never { throw new Error("unported GlobalLock"); }                 // dead code
export function GlobalUnlock(..._args: unknown[]): never { throw new Error("unported GlobalUnlock"); }             // dead code
export function GlobalHandle(..._args: unknown[]): never { throw new Error("unported GlobalHandle"); }             // dead code

// ---- network synchronisation ----
// CreateMutexA, ReleaseMutex and WaitForSingleObject are called only by the three network comms
// (CCListCommunication etc.); GetCurrentThread and SetThreadPriority by nothing in the port (their caller in the
// original, sub_4455f2, is not ported). OS calls not implemented (see "What stops it running", CGameCommunication.ts).

/**
 * Whether the host can run the network code: false while the calls below throw. With false, the multiplayer path
 * stops before the first of them (menuScreens.ts openStartNetWithListServer).
 */
export const NETWORK_SUPPORTED: boolean = false;

export function CreateMutexA(..._args: unknown[]): number { throw new Error("unported CreateMutexA"); }
export function ReleaseMutex(..._args: unknown[]): number { throw new Error("unported ReleaseMutex"); }
export function WaitForSingleObject(..._args: unknown[]): number { throw new Error("unported WaitForSingleObject"); }
export function GetCurrentThread(..._args: unknown[]): never { throw new Error("unported GetCurrentThread"); }
export function SetThreadPriority(..._args: unknown[]): never { throw new Error("unported SetThreadPriority"); }

// ---- WINMM multimedia timers (dead) ----
// timeSetEvent / timeKillEvent / timeBeginPeriod / timeEndPeriod are called only by CDSoundStream (dead code,
// sub_468670 / sub_468716); InterlockedExchange likewise (sub_468670 / sub_4688a0). timeGetTime is not imported.

export function timeSetEvent(..._args: unknown[]): never { throw new Error("unported timeSetEvent"); }             // dead code
export function timeKillEvent(..._args: unknown[]): never { throw new Error("unported timeKillEvent"); }           // dead code
export function timeBeginPeriod(..._args: unknown[]): never { throw new Error("unported timeBeginPeriod"); }       // dead code
export function timeEndPeriod(..._args: unknown[]): never { throw new Error("unported timeEndPeriod"); }           // dead code
export function InterlockedExchange(..._args: unknown[]): never { throw new Error("unported InterlockedExchange"); } // dead code
