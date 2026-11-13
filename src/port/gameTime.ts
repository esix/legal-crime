// Game time: the time constants (game minutes per hour, day and week), time arithmetic and rounding, and the tick
// count. Game time counts game minutes. The original has several separate functions that return the same constant
// (getMinutesPerWeek, getWeekLengthMinutes and getMinutesPerWeekIndirect all give 10080; getMinutesPerHour and
// getMinutesPerHourIndirect both give 60); each caller keeps the one the original calls.
// <imports>
import { G } from "../runtime/globals.ts";
import { GetTickCount } from "../runtime/win32.ts";
// </imports>
import type { CApp } from "./classes.ts";

/**
 * Days in a game week: getMinutesPerWeek() is DAYS_PER_WEEK times getMinutesPerDay(). Unit salaries (UNIT_TYPES) are
 * weekly: CCharacter.paySalaryAndHeal pays salary / DAYS_PER_WEEK at a time, and scheduleNextSalary schedules the next
 * payment week / DAYS_PER_WEEK game minutes later.
 */
export const DAYS_PER_WEEK = 7;

// Original: sub_402ca0 at 0x402ca0
/** Returns the week length in game minutes (10080) via getMinutesPerWeek. */
export function getWeekLengthMinutes(): number {
    return getMinutesPerWeek();
}

// Original: sub_402cd0 at 0x402cd0
/** Returns 10080, the number of game minutes in a week. */
export function getMinutesPerWeek(): number {
    return 10080;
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
    return 10;
}

// Original: sub_416790 at 0x416790
/**
 * Returns 60, the number of game minutes in one game hour.
 *
 * The game's scheduling period is one game hour: scheduled events advance hour by hour (roundUpToNextPeriod), and
 * durations in game hours are written as Math.imul(getMinutesPerHour(), hours).
 */
export function getMinutesPerHour(): number {
    return 60;
}

// Original: sub_420b20 at 0x420b20
/** Returns the constant 1440 (minutes in a game day). */
export function getMinutesPerDay(): number {
    return 1440;
}

// Original: sub_4298d0 at 0x4298d0
/** Returns 60 (game minutes per hour) through getMinutesPerHour, as a separate function of the original. */
export function getMinutesPerHourIndirect(): number {
    return getMinutesPerHour();
}

// Original: sub_42fc20 at 0x42fc20
/** Returns 10080 (game minutes per week) through getMinutesPerWeek, as a separate function of the original. */
export function getMinutesPerWeekIndirect(): number {
    return getMinutesPerWeek();
}

// Original: sub_432dc0 at 0x432dc0
/** Returns 1 if the two time dwords are equal, else 0. */
export function isGameTimeEqual(firstTime: number, secondTime: number): 0 | 1 {
    if (firstTime === secondTime) {
        return 1;
    }
    return 0;
}

// Original: sub_429870 at 0x429870 (a CGameTimeValue method)
/**
 * Returns the next multiple of 60 minutes strictly above a game time.
 *
 * P * (time / P + 1), unsigned, with P = getMinutesPerHourIndirect() = 60. (The original reads the time from a
 * CGameTimeValue and stores the result in another.)
 */
export function roundUpToNextPeriod(time: number): number {
    const periodA = getMinutesPerHourIndirect();
    const periodB = getMinutesPerHourIndirect();
    const q = ((time >>> 0) / periodB) >>> 0;
    return Math.imul(periodA, (q + 1) | 0) >>> 0;
}

// Original: sub_402ce0 at 0x402ce0 (a CGameTimeValue method)
/**
 * Returns a game time rounded down to a multiple of one week (10080 minutes).
 *
 * (time / P) * P with P = getWeekLengthMinutes(), unsigned.
 */
export function roundDownToWeek(time: number): number {
    const weekLength = getWeekLengthMinutes();
    const divisor = getWeekLengthMinutes();
    return Math.imul(weekLength, ((time >>> 0) / divisor) >>> 0) >>> 0;
}

// Original: sub_402d30 at 0x402d30 (a CGameTimeValue method)
/**
 * Returns the next multiple of one week (10080 minutes) strictly above a game time.
 *
 * As roundDownToWeek but (time / P + 1) * P.
 */
export function roundUpToNextWeek(time: number): number {
    const weekLength = getWeekLengthMinutes();
    const divisor = getWeekLengthMinutes();
    return Math.imul(weekLength, ((((time >>> 0) / divisor) >>> 0) + 1) | 0) >>> 0;
}
