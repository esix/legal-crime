// CMovementCommand — vtable 0x480bac, base CCommand 0x483830, occupies +0x00..+0x5b (ControlsCommands.md §3.2).
// Movement / path-following command base: +0x28 actor, +0x2c destination, +0x30 captured actor position,
// +0x34 detour flag, +0x38 detour waypoint, +0x3c 6-entry position history, +0x54 CPtr timestamp, +0x58 one-shot flag.
// Also holds the free cdecl helper sub_428244 (ControlsCommands.md §4: CMovementCommand static helper).
// <imports>
import { highInt16, highUint16, int16, ref } from "../runtime/mem.js";
import { CCommand, CPtr, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x480bac
export class CMovementCommand extends CCommand {
    // Original: sub_424310 at 0x424310
    // vtable slot +0x8c; fastcall (ecx = this), plain ret (0x424320). Returns +0x2c (destination).
    /** Returns the destination/target object pointer (+0x2c). */
    getTargetObject() {
      return this.destination;
    }

    // Original: sub_424330 at 0x424330
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x42435a).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CMovementCommand);
        this.destructCommand();                      // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_4279e7 at 0x4279e7
    // vtable slot +0x2c (Execute(int16 event)); thiscall (this, event), ret 4 (0x427b88 / 0x427ba7).
    // Path-following step: asks sub_427ef5 for the move direction toward the destination, uses the detour helper
    // sub_428244 when blocked, then issues the move to the actor (vt+0x140 / +0x198) and reschedules itself.
    onTimerEvent(eventCode: number) {
      const nowBuf = new CPtr();    // [ebp-0x14] stack CPtr (decision X2 / X3)
      const startBuf = new CPtr();    // [ebp-0x10] stack CPtr
      const nowBuf2 = new CPtr();     // [ebp-0xc] stack CPtr
      const wakeBuf = new CPtr();     // [ebp-0x8] stack CPtr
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
      // pointer to the +0x2c field, re-read below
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
          // ecx is not reloaded; sub_427940 never writes ecx
          // (it copies ecx to edx @0x427943), so ecx is still ebx.
          this.pushPositionHistory(curPos);
          step = this.destination.getPosition();
          step = this.world.chooseStepDirectionTowardGoal(this.actor, curPos, tmp, this.actorStartPos, step);
          dir = (step << 16) >> 16;
        }
        // The `push dword [ebp-0x18]` below pushes the int16 local as a dword; its upper half ([ebp-0x16]) is
        // never written in this frame. The actor's slot +0x140 (CCharacter sub_42a9d0) reads `movsx word [ebp+8]`
        // (0x42a9d7) but also forwards the whole dword (`push dword [ebp+8]` 0x42aa4e).
        // UNVERIFIED: upper 16 bits of the pushed dword are stack garbage; passed here as the int16 value (X1).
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
    // vtable slot +0x7c; fastcall (ecx = this), plain ret (0x42848b).
    cancelCommand() {
      this.world.unregisterObject(this);
      return this.finishCommand();
    }

    // Original: sub_428490 at 0x428490
    // vtable slot +0x88; fastcall (ecx = this), plain ret (0x4284aa).
    finishCommand() {
      return this.world.addToCategoryList(this, 0xf);
    }

    // Original: sub_427910 at 0x427910
    // fastcall (ecx = this), plain ret (0x42793d). Clears +0x58/+0x34 and fills the +0x3c history with 0xffff.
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
      return this;                             // 0x427914, not changed afterwards
    }

    // Original: sub_427940 at 0x427940
    // thiscall (this, packed point s0 = x | y<<16), ret 4 (0x4279a6). Shifts history entries 0..4 to 1..5 and
    // stores the new point in entry 0. Returns ax-only (last value loaded into ax = y word @0x42799d).
    /** Shifts the position history down and stores the new packed position at entry 0. */
    pushPositionHistory(packedPos: number) {
      const h = this.positionHistory;               // +0x3c history array (6 × {int16 +0, int16 +2})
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
      return highUint16(packedPos);                     // ax-only: ax = word [ebp+0xa] (upper eax bits are stale)
    }

    // Original: sub_4279b0 at 0x4279b0
    // thiscall (this, packed point s0 = x | y<<16), ret 4 (0x4279e4). Counts history entries equal to the point.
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
    // ctor (world = 0); fastcall (ecx = this), plain ret (0x4278dd).
    /** Constructor (CMovementCommand). */
    initMovementCommandDefault(): any {
      this.initCommand(0);                     // CCommand ctor, ret 4
      this.moveStartTime.clearValue();
      setClass(this, CMovementCommand);
      this.resetPositionHistory();
      return this;
    }

    // Original: sub_4278e0 at 0x4278e0
    // ctor; thiscall (this, world), ret 4 (0x427909).
    /** Constructor (CMovementCommand). */
    initMovementCommand(world: CWorld): any {
      this.initCommand(world);
      this.moveStartTime.clearValue();
      setClass(this, CMovementCommand);
      this.resetPositionHistory();
      return this;
    }
}

