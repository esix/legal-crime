// KERNEL32 imports of Capone.EXE for the main-thread host: time, the last error, and the handle / mutex calls of the
// network code. Each export has the exact import name used by src/runtime/win32.ts.
//
// The game runs on the browser main thread with no threads of its own, so time is the host tick
// (runtime/hosttime.ts) and Sleep busy-waits. The handle / mutex imports, used only by the network code, throw.
// Dropped as dead, since nothing in the port calls them (their callers in the original in brackets): GlobalAlloc /
// GlobalFree / GlobalLock / GlobalUnlock / GlobalHandle (the wave loaders CSoundSlot sub_408570 / sub_4085b3 /
// sub_4085f6 / sub_408810, sub_439830 and sub_439fa0, replaced by host/audio.ts loadSound; sub_439ab0, the wave
// file release of the dead wave-music code sub_4683d0 / sub_468670; the dead CMidiStream sub_439ec3; the unported
// 'MIDS' MIDI-stream loader sub_4467a0 / sub_446b70 / sub_446a96; the C runtime's sub_46ecc0, which port/crt.ts
// stands in for), GetCurrentThread and SetThreadPriority (sub_4455f2, not ported), InterlockedExchange and the
// WINMM timeSetEvent / timeKillEvent / timeBeginPeriod / timeEndPeriod (the dead CDSoundStream, sub_468670 /
// sub_468716 / sub_4688a0), OutputDebugStringA (sub_4078d2, sub_407932 and sub_407a35, not ported).
import { H } from "./state.ts";
import { hostTickMs } from "../runtime/hosttime.ts";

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

// ---- network synchronisation ----
// CreateMutexA, ReleaseMutex and WaitForSingleObject are called only by the three network comms
// (CCListCommunication etc.). OS calls not implemented (see "What stops it running", CGameCommunication.ts;
// runtime/win32.ts NETWORK_SUPPORTED keeps the port from reaching them).

export function CreateMutexA(..._args: unknown[]): number { throw new Error("unported CreateMutexA"); }
export function ReleaseMutex(..._args: unknown[]): number { throw new Error("unported ReleaseMutex"); }
export function WaitForSingleObject(..._args: unknown[]): number { throw new Error("unported WaitForSingleObject"); }
