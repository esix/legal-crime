// Base of the movement / path-following commands: steps an actor toward a destination object, taking a detour
// waypoint when blocked and remembering the last 6 positions to avoid loops. Extends CCommand.
// Positions are packed: low 16 bits x, high 16 bits y.
// Original: vtable 0x480bac, size 0x5c.
// <imports>
import { highInt16, highUint16, int16, ref } from "../runtime/mem.js";
import { CCommand, CPtr, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x480bac
export class CMovementCommand extends CCommand {
    // Original: sub_424310 at 0x424310
    /** Returns the destination/target object. */
    getTargetObject() {
      return this.destination;
    }

    // Original: sub_424330 at 0x424330
    // Deleting destructor.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CMovementCommand);
        this.destructCommand();                      // base destructor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_4279e7 at 0x4279e7
    // Execute: one path-following step. Asks the world for the move direction toward the destination, looks for a
    // detour waypoint when blocked, then issues the step to the actor and reschedules itself.
    onTimerEvent(eventCode: number) {
      const nowBuf = new CPtr();
      const startBuf = new CPtr();
      const nowBuf2 = new CPtr();
      const wakeBuf = new CPtr();
      if (int16(eventCode) === 1) {
        this.actorStartPos = this.actor.getPosition() | 0;
      }
      const now = this.world.copyGameTimeTo(nowBuf);
      this.moveStartTime.setValueAndCopyTo(startBuf, now.value);
      const curPos = this.actor.getPosition();
      let tmp;
      if (this.isDetouring !== 0) {
        tmp = this.detourWaypoint;
      } else {
        tmp = this.destination.getPosition();
      }
      let step = this.destination.getPosition();
      step = this.world.chooseStepDirectionTowardGoal(this.actor, curPos, tmp, this.actorStartPos, step);
      let dir = (step << 16) >> 16;
      L_427b8b: {
        if (((step << 16) >> 16) === 4) {
          if (this.isDetouring === 0) {
            break L_427b8b;
          }
          this.isDetouring = 0;
          tmp = this.destination.getPosition();
          step = this.destination.getPosition();
          step = this.world.chooseStepDirectionTowardGoal(this.actor, curPos, tmp, this.actorStartPos, step);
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
          if (this.world.findDetourWaypoint(this.actor, curPos, tmp, ref(this, 'field_0x38'), this) === 0) {
            break L_427b8b;
          }
          this.isDetouring = 1;
          tmp = this.detourWaypoint;
          this.pushPositionHistory(tmp);
          this.pushPositionHistory(curPos);
          step = this.destination.getPosition();
          step = this.world.chooseStepDirectionTowardGoal(this.actor, curPos, tmp, this.actorStartPos, step);
          dir = (step << 16) >> 16;
        }
        // UNVERIFIED: the original passes the int16 direction to stepInDirection as a dword whose upper 16 bits
        // are stack garbage (the callee forwards the whole dword); here it is passed as the int16 value.
        if (this.resumeStepPending !== 0) {
          if (this.actor.getKind() === 5) {
            tmp = this.actor.getStepDuration();
          } else {
            tmp = this.actor.stepInDirection(dir, 0);
          }
          this.resumeStepPending = 0;
        } else {
          tmp = this.actor.stepInDirection(dir, 0);
        }
        if (((tmp << 16) >> 16) === 0) {
          this.finishCommand();
        } else {
          const now2 = this.world.copyGameTimeTo(nowBuf2);
          const nowVal = now2.getValue();
          const wakeTime = (nowVal + ((tmp << 16) >> 16)) | 0;
          const wake = wakeBuf.setValue(wakeTime);
          this.world.scheduleEvent(this, 0x3ea, wake.value);
        }
        return 1;
      }
      this.resetPositionHistory();
      this.finishCommand();
      return 1;
    }

    // Original: sub_428470 at 0x428470
    cancelCommand() {
      this.world.unregisterObject(this);
      return this.finishCommand();
    }

    // Original: sub_428490 at 0x428490
    finishCommand() {
      return this.world.addToCategoryList(this, 0xf);
    }

    // Original: sub_427910 at 0x427910
    /** Clears the detour/one-shot flags and fills the 6-entry position history with -1. */
    resetPositionHistory() {
      this.resumeStepPending = 0;
      this.isDetouring = 0;
      let i = 0;
      do {
        this.positionHistory[(i << 16) >> 16].field_0x0 = -1;
        this.positionHistory[(i << 16) >> 16].field_0x2 = -1;
        i = (i + 1) & 0xffff;
      } while (i < 6);
      return this;
    }

    // Original: sub_427940 at 0x427940
    // Returns the y word of the new point (only the low 16 bits are meaningful in the original).
    /** Shifts the position history down and stores the new packed position at entry 0. */
    pushPositionHistory(packedPos: number) {
      const h = this.positionHistory;               // 6 entries of {x: field_0x0, y: field_0x2}
      h[5].field_0x0 = h[4].field_0x0;
      h[5].field_0x2 = h[4].field_0x2;
      h[4].field_0x0 = h[3].field_0x0;
      h[4].field_0x2 = h[3].field_0x2;
      h[3].field_0x0 = h[2].field_0x0;
      h[3].field_0x2 = h[2].field_0x2;
      h[2].field_0x0 = h[1].field_0x0;
      h[2].field_0x2 = h[1].field_0x2;
      h[1].field_0x0 = h[0].field_0x0;
      h[1].field_0x2 = h[0].field_0x2;
      h[0].field_0x0 = int16(packedPos);
      h[0].field_0x2 = highInt16(packedPos);
      return highUint16(packedPos);
    }

    // Original: sub_4279b0 at 0x4279b0
    /** Counts how many position-history entries equal the given packed position. */
    countPositionInHistory(packedPos: number) {
      let count = 0;
      let i = 0;
      do {
        const e = this.positionHistory[(i << 16) >> 16];
        if (e.field_0x0 === int16(packedPos)) {
          if (e.field_0x2 === highInt16(packedPos)) {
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
    initMovementCommandDefault(): any {
      this.initCommand(0);
      this.moveStartTime.clearValue();
      setClass(this, CMovementCommand);
      this.resetPositionHistory();
      return this;
    }

    // Original: sub_4278e0 at 0x4278e0
    /** Constructor (CMovementCommand). */
    initMovementCommand(world: CWorld): any {
      this.initCommand(world);
      this.moveStartTime.clearValue();
      setClass(this, CMovementCommand);
      this.resetPositionHistory();
      return this;
    }
}

