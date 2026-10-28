// Game time: the time constants (game minutes per hour, day and week), time arithmetic and rounding, and the tick
// count. Game time counts game minutes. The original has several separate functions that return the same constant
// (getMinutesPerWeek, getWeekLengthMinutes and getMinutesPerWeekIndirect all give 10080; getBaseTimeInterval and
// getBaseTimeIntervalIndirect both give 60); each caller keeps the one the original calls.
// <imports>
import { G } from "../runtime/globals.ts";
import { udiv32 } from "../runtime/mem.ts";
import { GetTickCount } from "../runtime/win32.ts";
// </imports>
import type { CApp } from "./classes.ts";

// Original: sub_402ca0 at 0x402ca0
/** Returns the week length in game minutes (10080) via getMinutesPerWeek. */
export function getWeekLengthMinutes(): number {
    return getMinutesPerWeek();
}

// Original: sub_402cd0 at 0x402cd0
/** Returns 10080, the number of game minutes in a week. */
export function getMinutesPerWeek(): number {
    return 0x2760;
}

// Original: sub_402d20 at 0x402d20
/** Returns the 32-bit sum of a time value and a delta. */
export function addGameTime(time: number, delta: number): number {
    // 32-bit add, wraps
    return (time + delta) | 0;
}

// Original: sub_408b87 at 0x408b87
/** Returns GetTickCount(). */
export function readTickCount(): number {
    return GetTickCount();
}

// Original: sub_408b92 at 0x408b92
/** Returns the app's ticks-per-second value, or 10 when there is no app. */
export function getAppTicksPerSecond(): number {
    if ((G.app as CApp | 0) !== 0) {
        return G.app.getTicksPerSecond();
    }
    return 0xa;
}

// Original: sub_416790 at 0x416790
// The game's base time interval is one game hour: scheduled events advance hour by hour (roundUpToNextPeriod), and
// durations in game hours are written as Math.imul(getBaseTimeInterval(), hours).
/** Returns 0x3c (60), the number of game minutes in one game hour. */
export function getBaseTimeInterval(): number {
    return 0x3c;
}

// Original: sub_420b20 at 0x420b20
/** Returns the constant 1440 (minutes in a game day). */
export function getMinutesPerDay(): number {
    return 0x5a0;
}

// Original: sub_4298d0 at 0x4298d0
/** Returns 60 (game minutes per hour) through getBaseTimeInterval, as a separate function of the original. */
export function getBaseTimeIntervalIndirect(): number {
    return getBaseTimeInterval();
}

// Original: sub_42fc20 at 0x42fc20
/** Returns 10080 (game minutes per week) through getMinutesPerWeek, as a separate function of the original. */
export function getMinutesPerWeekIndirect(): number {
    return getMinutesPerWeek();
}

// Original: sub_432dc0 at 0x432dc0
/** Returns 1 if the two time dwords are equal, else 0. */
export function isGameTimeEqual(firstTime: number, secondTime: number): number {
    if (firstTime === secondTime) {
        return 1;
    }
    return 0;
}

// Original: sub_429870 at 0x429870 (a CPtr method)
// P * (time / P + 1), unsigned, with P = getBaseTimeIntervalIndirect() = 60. (The original reads the time from a CPtr
// and stores the result in another.)
/** Returns the next multiple of 60 minutes strictly above a game time. */
export function roundUpToNextPeriod(time: number): number {
    const periodA = getBaseTimeIntervalIndirect();
    const periodB = getBaseTimeIntervalIndirect();
    const q = udiv32(time, periodB, 0x42988d);
    return Math.imul(periodA, (q + 1) | 0) >>> 0;
}

// Original: sub_402ce0 at 0x402ce0 (a CPtr method)
// (time / P) * P with P = getWeekLengthMinutes(), unsigned.
/** Returns a game time rounded down to a multiple of one week (10080 minutes). */
export function roundDownToWeek(time: number): number {
    const weekLength = getWeekLengthMinutes();
    const divisor = getWeekLengthMinutes();
    return Math.imul(weekLength, udiv32(time, divisor, 0x402cfd)) >>> 0;
}

// Original: sub_402d30 at 0x402d30 (a CPtr method)
// As roundDownToWeek but (time / P + 1) * P.
/** Returns the next multiple of one week (10080 minutes) strictly above a game time. */
export function roundUpToNextWeek(time: number): number {
    const weekLength = getWeekLengthMinutes();
    const divisor = getWeekLengthMinutes();
    return Math.imul(weekLength, (udiv32(time, divisor, 0x402d4d) + 1) | 0) >>> 0;
}
