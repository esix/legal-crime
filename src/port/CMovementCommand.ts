// Base of the movement / path-following commands: steps an actor toward a destination object, taking a detour
// waypoint when blocked and remembering the last 6 positions to avoid loops. Extends CCommand.
// Positions are packed: low 16 bits x, high 16 bits y.
// Original: vtable 0x480bac, size 0x5c.
// <imports>
import { highInt16, highUint16, int16 } from "../runtime/mem.ts";
import { CCommand, setClass } from "./classes.ts";
// </imports>
import type { CCharacter, CMapObject, CMobileObject, CPtr, CWorld } from "./classes.ts";

/** One entry of a movement command's position history (-1, -1 when empty). */
export interface PositionHistoryEntry {
    x: number;
    y: number;
}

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
      if (int16(eventCode) === 1) {
        this.actorStartPos = (this.actor as CMobileObject).getPosition() | 0;
      }
      const now = this.world.getGameTimeValue();
      this.moveStartTime.setValue(now);
      const curPos = (this.actor as CMobileObject).getPosition();
      let tmp;
      if (this.isDetouring !== 0) {
        tmp = this.detourWaypoint;
      } else {
        tmp = (this.destination as CMapObject).getPosition();
      }
      let step = (this.destination as CMapObject).getPosition();
      step = this.world.chooseStepDirectionTowardGoal(this.actor as CMobileObject, curPos, tmp, this.actorStartPos, step);
      let dir = (step << 16) >> 16;
      L_427b8b: {
        if (((step << 16) >> 16) === 4) {
          if (this.isDetouring === 0) {
            break L_427b8b;
          }
          this.isDetouring = 0;
          tmp = (this.destination as CMapObject).getPosition();
          step = (this.destination as CMapObject).getPosition();
          step = this.world.chooseStepDirectionTowardGoal(this.actor as CMobileObject, curPos, tmp, this.actorStartPos, step);
          dir = (step << 16) >> 16;
        }
        if (dir === 5) {
          if (this.isDetouring !== 0) {
            break L_427b8b;
          }
          const visits = this.countPositionInHistory(curPos);
          if (((visits << 16) >> 16) > 1) {
            break L_427b8b;
          }
          const waypoint = this.world.findDetourWaypoint(this.actor as CMobileObject, curPos, tmp, this);
          if (waypoint === null) {
            break L_427b8b;
          }
          this.detourWaypoint = waypoint;
          this.isDetouring = 1;
          tmp = this.detourWaypoint;
          this.pushPositionHistory(tmp);
          this.pushPositionHistory(curPos);
          step = (this.destination as CMapObject).getPosition();
          step = this.world.chooseStepDirectionTowardGoal(this.actor as CMobileObject, curPos, tmp, this.actorStartPos, step);
          dir = (step << 16) >> 16;
        }
        // UNVERIFIED: the original passes the int16 direction to stepInDirection as a dword whose upper 16 bits
        // are stack garbage (the callee forwards the whole dword); here it is passed as the int16 value.
        if (this.resumeStepPending !== 0) {
          if ((this.actor as CMobileObject).getKind() === 5) {
            tmp = (this.actor as CCharacter).getStepDuration();   // kind 5 is a CCharacter
          } else {
            tmp = (this.actor as CMobileObject).stepInDirection(dir, 0);
          }
          this.resumeStepPending = 0;
        } else {
          tmp = (this.actor as CMobileObject).stepInDirection(dir, 0);
        }
        if (((tmp << 16) >> 16) === 0) {
          this.finishCommand();
        } else {
          const nowVal = this.world.getGameTimeValue();
          const wakeTime = (nowVal + ((tmp << 16) >> 16)) | 0;
          const wake = wakeTime >>> 0;
          this.world.scheduleEvent(this, 0x3ea, wake);
        }
        return 1;
      }
      this.resetPositionHistory();
      this.finishCommand();
      return 1;
    }

    // Original: sub_428470 at 0x428470
    // Returns any: subclasses return other values (the original returns whatever the last call left).
    cancelCommand(): any {
      this.world.unregisterObject(this);
      return this.finishCommand();
    }

    // Original: sub_428490 at 0x428490
    // Returns any: subclasses return other values (the original returns whatever the last call left).
    finishCommand(): any {
      return this.world.addToCategoryList(this, 0xf);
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
            count = (count & 0xffff0000) | ((count + 1) & 0xffff);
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

