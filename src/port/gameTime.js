// Game time: minutes per day/week, time arithmetic, tick count and sleeping.
// <imports>
import { G } from "../runtime/globals.js";
import { GetTickCount, Sleep } from "../runtime/win32.js";
import { udiv32 } from "../runtime/mem.js";
// </imports>

// Original: sub_402ca0 at 0x402ca0
/** Returns the week length in game minutes (10080) via getMinutesPerWeek. */
export function getWeekLengthMinutes() {
    return getMinutesPerWeek();
}

// Original: sub_402cd0 at 0x402cd0
/** Returns 10080, the number of game minutes in a week. */
export function getMinutesPerWeek() {
    return 0x2760;
}

// Original: sub_402d20
/** Returns the 32-bit sum of a time value and a delta. */
export function addGameTime(time, delta) {
  // 32-bit add, wraps
  return (time + delta) | 0;
}

// Original: sub_408a60
/** Calls KERNEL32 Sleep for the given number of milliseconds. */
export function sleepMs(milliseconds) {
  // UNVERIFIED: Sleep returns void; the original passes on whatever value Sleep leaves behind, so the shim's
  // return value is returned as-is.
  return Sleep(milliseconds);
}

// Original: sub_408b87 at 0x408b87
/** Returns GetTickCount(). */
export function readTickCount() {
    return GetTickCount();
}

// Original: sub_408b92 at 0x408b92
/** Returns the app's ticks-per-second value, or 10 when there is no app. */
export function getAppTicksPerSecond() {
    if (G.data_477994 !== 0) {
        return G.data_477994.getTicksPerSecond();
    }
    return 0xa;
}

// Original: sub_416790 at 0x416790
/** Returns the constant time interval 0x3c (60). */
export function getBaseTimeInterval() {
    return 0x3c;
}

// Original: sub_420b20 at 0x420b20
/** Returns the constant 1440 (minutes in a game day). */
export function getMinutesPerDay() {
    return 0x5a0;
}

// Original: sub_4298d0 at 0x4298d0
/** Returns getBaseTimeInterval()'s constant 0x3c (60). */
export function getBaseTimeIntervalIndirect() {
    return getBaseTimeInterval();
}

// Original: sub_42fc20 at 0x42fc20
/** Returns getMinutesPerWeek()'s constant 0x2760 (10080). */
export function getMinutesPerWeekIndirect() {
    return getMinutesPerWeek();
}

// Original: sub_432dc0 at 0x432dc0
/** Returns 1 if the two time dwords are equal, else 0. */
export function isGameTimeEqual(firstTime, secondTime) {
    if (firstTime === secondTime) {
        return 1;
    }
    return 0;
}

// Original: sub_429870 at 0x429870 (a CPtr method)
// P * (time / P + 1), unsigned, with P = getBaseTimeIntervalIndirect() = 60. (The original reads the time from a CPtr
// and stores the result in another.)
/** Returns the next multiple of 60 minutes strictly above a game time. */
export function roundUpToNextPeriod(time) {
  const periodA = getBaseTimeIntervalIndirect();
  const periodB = getBaseTimeIntervalIndirect();
  const q = udiv32(time, periodB, 0x42988d);
  return Math.imul(periodA, (q + 1) | 0) >>> 0;
}

// Original: sub_402ce0 at 0x402ce0 (a CPtr method)
// (time / P) * P with P = getWeekLengthMinutes(), unsigned.
/** Returns a game time rounded down to a multiple of one week (10080 minutes). */
export function roundDownToWeek(time) {
  const t0 = getWeekLengthMinutes();
  const d = getWeekLengthMinutes();
  return Math.imul(t0, udiv32(time, d, 0x402cfd)) >>> 0;
}

// Original: sub_402d30 at 0x402d30 (a CPtr method)
// As roundDownToWeek but (time / P + 1) * P.
/** Returns the next multiple of one week (10080 minutes) strictly above a game time. */
export function roundUpToNextWeek(time) {
  const t0 = getWeekLengthMinutes();
  const d = getWeekLengthMinutes();
  return Math.imul(t0, (udiv32(time, d, 0x402d4d) + 1) | 0) >>> 0;
}
