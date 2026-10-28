// Base of the movement / path-following commands: steps an actor toward a destination object, taking a detour
// waypoint when blocked and remembering the last 6 positions to avoid loops. Extends CCommand.
// Positions are packed: low 16 bits x, high 16 bits y.
// finishCommand() is the arrival hook: the step loop calls it when the actor arrives or gets stuck. The subclasses
// do their real work there (steal, board a car, extort, collect, patrol, raid, arrest) and then call
// super.finishCommand() to really finish (queue the command for deletion). cancelCommand() calls finishCommand()
// virtually too, so cancelling a subclass runs its arrival action (original behaviour): a new order cancels the
// unit's current one (CUnitOrderCommand), so a thief next to a business steals, a unit next to a car boards it and
// a collector acts. CExtortCommand and CPatrolCommand override cancelCommand to skip their own finishCommand.
// Original: vtable 0x480bac, size 0x5c.
// <imports>
import { highInt16, highUint16, int16 } from "../runtime/mem.ts";
import { CCommand, FACTORY_EVENT, setClass } from "./classes.ts";
import { KIND, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CCharacter, CMapObject, CMobileObject, CPtr, CWorld } from "./classes.ts";

/** One entry of a movement command's position history (-1, -1 when empty). */
export interface PositionHistoryEntry {
    x: number;
    y: number;
}

// Source of truth: CWorld.chooseStepDirectionTowardGoal (world/pathfinding.ts) and onTimerEvent below.
/** CWorld.chooseStepDirectionTowardGoal's results besides a DIRECTION (0..3). */
export const STEP_RESULT = {
    /** At the goal, or next to it but the goal cell cannot be entered: the movement ends (or a detour does). */
    AT_GOAL: 4,
    /** No cell toward the goal can be entered: the movement looks for a detour waypoint. */
    BLOCKED: 5,
} as const;

/** Timer event codes of the movement commands. */
export const MOVEMENT_EVENT = {
    /** The next step: the commands reschedule themselves with it (any code but FACTORY_EVENT.EXECUTE steps). */
    STEP: 0x3ea,
} as const;

// vtable 0x480bac
export class CMovementCommand extends CCommand {
    declare actor: CMobileObject | 0;
    declare destination: CMapObject | 0;
    declare actorStartPos: number;          // packed x | y << 16
    declare isDetouring: number;
    declare detourWaypoint: number;         // packed x | y << 16
    declare positionHistory: PositionHistoryEntry[];   // the last 6 positions, newest first
    declare moveStartTime: CPtr;
    declare resumeStepPending: number;
    // Original: sub_424310 at 0x424310
    /** Returns the destination/target object. */
    getTargetObject() {
      return this.destination;
    }

    // Original: sub_4279e7 at 0x4279e7
    // Execute: one path-following step. Asks the world for the move direction toward the destination, looks for a
    // detour waypoint when blocked, then issues the step to the actor and reschedules itself.
    onTimerEvent(eventCode: number) {
      if (int16(eventCode) === FACTORY_EVENT.EXECUTE) {
        this.actorStartPos = (this.actor as CMobileObject).getPosition() | 0;
      }
      const now = this.world.getGameTimeValue();
      this.moveStartTime.setValue(now);
      const curPos = (this.actor as CMobileObject).getPosition();
      // The cell to head for: the detour waypoint while detouring, else the destination.
      let goalPos;
      if (this.isDetouring !== 0) {
        goalPos = this.detourWaypoint;
      } else {
        goalPos = (this.destination as CMapObject).getPosition();
      }
      // The direction search also gets the line from the start position to the destination.
      let lineEnd = (this.destination as CMapObject).getPosition();
      let step = this.world.chooseStepDirectionTowardGoal(this.actor as CMobileObject, curPos, goalPos, this.actorStartPos, lineEnd);
      let dir = (step << 16) >> 16;     // a DIRECTION or a STEP_RESULT
      // Leaving this block early ends the movement: the actor has arrived or is stuck.
      move: {
        if (dir === STEP_RESULT.AT_GOAL) {
          if (this.isDetouring === 0) {
            break move;
          }
          // Reached the detour waypoint: head for the destination again.
          this.isDetouring = 0;
          goalPos = (this.destination as CMapObject).getPosition();
          lineEnd = (this.destination as CMapObject).getPosition();
          step = this.world.chooseStepDirectionTowardGoal(this.actor as CMobileObject, curPos, goalPos, this.actorStartPos, lineEnd);
          dir = (step << 16) >> 16;
        }
        if (dir === STEP_RESULT.BLOCKED) {
          if (this.isDetouring !== 0) {
            break move;
          }
          const visits = this.countPositionInHistory(curPos);
          if (((visits << 16) >> 16) > 1) {
            break move;
          }
          const waypoint = this.world.findDetourWaypoint(this.actor as CMobileObject, curPos, goalPos, this);
          if (waypoint === null) {
            break move;
          }
          this.detourWaypoint = waypoint;
          this.isDetouring = 1;
          goalPos = this.detourWaypoint;
          this.pushPositionHistory(goalPos);
          this.pushPositionHistory(curPos);
          lineEnd = (this.destination as CMapObject).getPosition();
          step = this.world.chooseStepDirectionTowardGoal(this.actor as CMobileObject, curPos, goalPos, this.actorStartPos, lineEnd);
          dir = (step << 16) >> 16;
        }
        // UNVERIFIED: the original passes the int16 direction to stepInDirection as a dword whose upper 16 bits
        // are stack garbage (the callee forwards the whole dword); here it is passed as the int16 value.
        // Every branch below sets stepTime (the step's duration; 0 ends the movement).
        let stepTime;
        if (this.resumeStepPending !== 0) {
          if ((this.actor as CMobileObject).getKind() === KIND.CHARACTER) {
            stepTime = (this.actor as CCharacter).getStepDuration();   // KIND.CHARACTER is a CCharacter
          } else {
            stepTime = (this.actor as CMobileObject).stepInDirection(dir, 0);
          }
          this.resumeStepPending = 0;
        } else {
          stepTime = (this.actor as CMobileObject).stepInDirection(dir, 0);
        }
        if (((stepTime << 16) >> 16) === 0) {
          this.finishCommand();
        } else {
          const nowVal = this.world.getGameTimeValue();
          const wakeTime = (nowVal + ((stepTime << 16) >> 16)) | 0;
          const wake = wakeTime >>> 0;
          this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, wake);
        }
        return 1;
      }
      this.resetPositionHistory();
      this.finishCommand();
      return 1;
    }

    // Original: sub_428470 at 0x428470
    // Unschedules the command, then runs the virtual finishCommand: the subclass's arrival action, if it has one.
    // Returns any: subclasses return other values (the original returns whatever the last call left).
    cancelCommand(): any {
      this.world.unregisterObject(this);
      return this.finishCommand();
    }

    // Original: sub_428490 at 0x428490
    // Returns any: subclasses return other values (the original returns whatever the last call left).
    finishCommand(): any {
      return this.world.addToCategoryList(this, WORLD_LIST.DELETE_QUEUE);
    }

    // Original: sub_427910 at 0x427910
    /** Clears the detour/one-shot flags and fills the 6-entry position history with -1. */
    resetPositionHistory() {
      this.resumeStepPending = 0;
      this.isDetouring = 0;
      let i = 0;
      do {
        this.positionHistory[(i << 16) >> 16].x = -1;
        this.positionHistory[(i << 16) >> 16].y = -1;
        i = (i + 1) & 0xffff;
      } while (i < 6);
      return this;
    }

    // Original: sub_427940 at 0x427940
    // Returns the y word of the new point (only the low 16 bits are meaningful in the original).
    /** Shifts the position history down and stores the new packed position at entry 0. */
    pushPositionHistory(packedPos: number) {
      const h = this.positionHistory;               // 6 entries of {x, y}
      h[5].x = h[4].x;
      h[5].y = h[4].y;
      h[4].x = h[3].x;
      h[4].y = h[3].y;
      h[3].x = h[2].x;
      h[3].y = h[2].y;
      h[2].x = h[1].x;
      h[2].y = h[1].y;
      h[1].x = h[0].x;
      h[1].y = h[0].y;
      h[0].x = int16(packedPos);
      h[0].y = highInt16(packedPos);
      return highUint16(packedPos);
    }

    // Original: sub_4279b0 at 0x4279b0
    /** Counts how many position-history entries equal the given packed position. */
    countPositionInHistory(packedPos: number) {
      let count = 0;
      let i = 0;
      do {
        const e = this.positionHistory[(i << 16) >> 16];
        if (e.x === int16(packedPos)) {
          if (e.y === highInt16(packedPos)) {
            count++;                          // at most 6, so the original's 16-bit increment never wraps
          }
        }
        i = (i + 1) & 0xffff;
      } while (i < 6);
      return count;
    }

    // Original: sub_4278b5 at 0x4278b5
    // Constructor with no world.
    /** Constructor (CMovementCommand). */
    initMovementCommandDefault(): this {
      this.initCommand(0);
      this.moveStartTime.clearValue();
      setClass(this, CMovementCommand);
      this.resetPositionHistory();
      return this;
    }

    // Original: sub_4278e0 at 0x4278e0
    /** Constructor (CMovementCommand). */
    initMovementCommand(world: CWorld): this {
      this.initCommand(world);
      this.moveStartTime.clearValue();
      setClass(this, CMovementCommand);
      this.resetPositionHistory();
      return this;
    }
}

