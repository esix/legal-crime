// The "schedule an event after a delay" idiom that the game objects repeat (the original inlines it at each place).
//
// The original writes it in two orders, and each helper keeps one:
// - scheduleAfter: the delay is computed first, then the time is read and the two are added. The delay is a value
//   argument, so the caller has computed it before the helper reads the time.
// - scheduleFrom: the time is read first, then the delay is computed and the two are added. The caller reads the
//   time and passes it as `now`, before the delay argument (as a local before the delay's own calls, or as the
//   argument before it, since arguments are evaluated left to right).
// The original adds with a call of addGameTime (sub_402d20) at some of these places and inline at others. The two
// give the same 32 bits for every input: addGameTime(time, delta) returns (time + delta) | 0, the same expression on
// the same two values.
//
// Neither order is observable in the port: getGameTimeValue only reads world.gameTime, which only
// CWorld.runSchedulerTick and CWorld.initCoreState write, and no delay computation writes it. The delays are computed
// from fields, locals and constants with int16, Math.imul, getMinutesPer* (constants), randomBelow (the rand()
// state, which getGameTimeValue does not read) and readTickCount (the host clock, whose fake in test/env.mjs counts
// reads; getGameTimeValue does not read the clock, so the number and order of clock reads stay the same). The
// helpers keep the original order regardless.
// <imports>
import { addGameTime } from "./gameTime.ts";
// </imports>
import type { CGameObject, CWorld } from "./classes.ts";

/**
 * Reads the game time, adds delayMinutes (addGameTime, a 32-bit add) and schedules eventCode for target at the result
 * (int32-typed bits; the scheduler reads them as a uint32, see CScheduler.scheduleEvent). Callers compute
 * delayMinutes first, as the original computes it before it reads the time (or the delay is a constant).
 *
 * Helper (not an original function).
 */
export function scheduleAfter(world: CWorld, target: CGameObject, eventCode: number, delayMinutes: number) {
    const now = world.getGameTimeValue();
    const due = addGameTime(now, delayMinutes);
    world.scheduleEvent(target, eventCode, due);
}

/**
 * Schedules eventCode for target at now + delayMinutes (a 32-bit add, passed as int32-typed bits that the scheduler
 * reads as a uint32, see CScheduler.scheduleEvent). `now` is the game time the caller read before it computed
 * delayMinutes, as the original reads it first.
 *
 * Helper (not an original function).
 */
export function scheduleFrom(world: CWorld, target: CGameObject, eventCode: number, now: number, delayMinutes: number) {
    world.scheduleEvent(target, eventCode, (now + delayMinutes) | 0);
}
