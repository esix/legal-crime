// Game time: minutes per day/week, time arithmetic, tick count and sleeping.
// <imports>
import { G } from "../runtime/globals.js";
import { GetTickCount, Sleep } from "../runtime/win32.js";
// </imports>

// Original: sub_402ca0 at 0x402ca0
// Returns eax of sub_402cd0 (no params).
/** Returns the week length in game minutes (10080) via getMinutesPerWeek. */
export function getWeekLengthMinutes() {
    return getMinutesPerWeek(); // eax passed through
}

// Original: sub_402cd0 at 0x402cd0
/** Returns 10080, the number of game minutes in a week. */
export function getMinutesPerWeek() {
    return 0x2760;
}

// Original: sub_402d20
// ghidra fcn.00402d20.c; disasm 0x402d20
// cdecl (plain ret at 0x402d2a, caller cleans 2 slots). _abi.json: params [s0, s1], returns eax.
/** Returns the 32-bit sum of a time value and a delta. */
export function addGameTime(time, delta) {
  // 32-bit add, wraps
  return (time + delta) | 0;
}

// Original: sub_408a60
// _func_owner.json pseudoCFile); ghidra fcn.00408a60.c; disasm 0x408a60
// cdecl (plain ret at 0x408a6d, caller cleans 1 slot). _abi.json: params [s0], returns eax.
/** Calls KERNEL32 Sleep for the given number of milliseconds. */
export function sleepMs(milliseconds) {
  // KERNEL32 Sleep, crt-library.md import table
  // UNVERIFIED: Sleep is VOID; the returned eax is whatever KERNEL32 leaves in eax. The original passes it
  // through unchanged (no write to eax after the call), so the shim's return value is returned as-is.
  return Sleep(milliseconds);
}

// Original: sub_408b87 at 0x408b87
/** Returns GetTickCount(). */
export function readTickCount() {
    // KERNEL32 GetTickCount, reko Capone_idata.asm "__imp__GetTickCount ; 00401EF0"
    return GetTickCount();
}

// Original: sub_408b92 at 0x408b92
/** Returns the app's ticks-per-second value, or 10 when there is no app. */
export function getAppTicksPerSecond() {
    if (G.data_477994 !== 0) {
        // eax passed through
        return G.data_477994.getTicksPerSecond();
    }
    return 0xa;
}

// Original: sub_416790 at 0x416790
// No register or stack inputs (_abi.json params []). Returns the constant 0x3c.
/** Returns the constant time interval 0x3c (60). */
export function getBaseTimeInterval() {
    return 0x3c;
}

// Original: sub_420b20 at 0x420b20
// cdecl, no params, plain ret. Returns the constant 0x5a0.
/** Returns the constant 1440 (minutes in a game day). */
export function getMinutesPerDay() {
    return 0x5a0;
}

// Original: sub_4298d0 at 0x4298d0
// No params; returns sub_416790()'s eax.
/** Returns sub_416790()'s constant 0x3c (60). */
export function getBaseTimeIntervalIndirect() {
    return getBaseTimeInterval();                                 // eax passed through
}

// Original: sub_42fc20 at 0x42fc20
// No params; returns sub_402cd0()'s eax.
/** Returns sub_402cd0()'s constant 0x2760 (10080). */
export function getMinutesPerWeekIndirect() {
    return getMinutesPerWeek();                                 // eax passed through
}

// Original: sub_432dc0 at 0x432dc0
// cdecl (s0, s1 = two dwords compared for equality), plain ret. Returns 1 if equal, else 0.
/** Returns 1 if the two time dwords are equal, else 0. */
export function isGameTimeEqual(firstTime, secondTime) {
    if (firstTime === secondTime) {
        return 1;
    }
    return 0;
}
