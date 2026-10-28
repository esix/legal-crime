// The "schedule an event after a delay" idiom that the game objects repeat (the original inlines it at each place).
// <imports>
import { addGameTime } from "./gameTime.ts";
// </imports>
import type { CGameObject, CWorld } from "./classes.ts";

// Helper (not an original function): reads the game time, adds delayMinutes (addGameTime, a 32-bit add) and
// schedules eventCode for target at the result as a uint32. Callers compute delayMinutes (a uint32) first, as the
// original computes it before it reads the time. Returns scheduleEvent's result.
export function scheduleAfter(world: CWorld, target: CGameObject, eventCode: number, delayMinutes: number) {
  const now = world.getGameTimeValue();
  const due = addGameTime(now, delayMinutes);
  return world.scheduleEvent(target, eventCode, due >>> 0);
}
