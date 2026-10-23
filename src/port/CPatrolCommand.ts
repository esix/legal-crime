// CPatrolCommand — vtable 0x483e54, base CUnitOrderCommand 0x483a60, size 0x68, factory id 0x27
// (ControlsCommands.md §3.7). Own fields: +0x60 ptr, +0x64 ptr (the two alternating destinations,
// not initialised by either ctor). Heap buffers (§3.1.1): +0x14 int16[1], +0x18 int16[3], +0x1c int32[1].
// <imports>
import { CCommand, CMovementCommand, CUnitOrderCommand, CPtr, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { addGameTime } from "./free_402d20.js";
import { getBaseTimeInterval } from "./free_40f126.js";
// </imports>
import type { CBusinessBuilding, CCharacter, CRoad, CWorld } from "./classes.ts";

// vtable 0x483e54
export class CPatrolCommand extends CUnitOrderCommand {
    // Original: sub_429375 at 0x429375
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x4293b5 / 0x4293c4).
    onTimerEvent(eventCode: number) {
      if (((eventCode << 16) >> 16) === 1) {
        // push dword [[ebx+0x18]+2] (int16 element [1], widened push; world vt+4 =
        //                     sub_43ab22 reads `word [ebp+8]`); ecx = [ebx+8] (world); call [vt+4]
        this.waypointA = this.world.getObjectById(this.targetIds[1]);
        // element [2], widened push
        const pointB = this.world.getObjectById(this.targetIds[2]);
        this.waypointB = pointB;
        if (this.waypointA === 0) {
          return 1;
        }
        if (!pointB) {
          return 1;
        }
      }
      // CUnitOrderCommand Execute, ret 4
      return super.onTimerEvent(eventCode);
    }

    // Original: sub_4293c7 at 0x4293c7
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` (0x42943c / 0x429448), no stack slots.
    finishCommand() {
      this.resetPositionHistory();
      if (!this.actor.isAlive()) {
        return super.finishCommand();
      }
      if (this.destination === this.waypointB) {   // cmp eax=[ebx+0x2c], [ebx+0x64]
        this.destination = this.waypointA;
      } else {
        this.destination = this.waypointB;
      }
      const wakePtr = new CPtr();     // [ebp-0x4] stack CPtr (decision X2 / X3)
      const intervalPtr = new CPtr();     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const nowPtr = new CPtr();     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const interval = getBaseTimeInterval();             // no inputs, returns 0x3c
      // (this dword stays on the stack as sub_402d20's 2nd cdecl arg)
      const intervalTime = intervalPtr.setValue(interval).value;
      const nowTime = this.world.copyGameTimeTo(nowPtr).value;
      // cdecl, returns s0 + s1
      const wakeTime = addGameTime(nowTime, intervalTime);
      const wakeAt = wakePtr.setValue(wakeTime).value;
      return this.world.scheduleEvent(this, 0x3ea, wakeAt);
    }

    // Original: sub_429450 at 0x429450
    // fastcall (ecx = this), plain `ret` (0x429468), no stack slots.
    cancelCommand() {
      this.world.unregisterObject(this);
      return super.finishCommand();
    }

    // Original: sub_429b70 at 0x429b70
    // vtable slot +0x50 (type id). ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack
    // inputs. Returns al only.
    getFactoryId() {
      return 0x27;
    }

    // Original: sub_429b80 at 0x429b80
    // deleting dtor; thiscall (this, flags), ret 4 (0x429bb6).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CPatrolCommand);
        setClass(this, CUnitOrderCommand);
        setClass(this, CMovementCommand);              // CMovementCommand, inlined
        this.destructCommand();                     // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_4292e0 at 0x4292e0
    // ctor: thiscall (this, world, s1, s2, s3), ret 0x10 (0x429372).
    /** Constructor (CPatrolCommand). */
    initPatrolCommand(world: CWorld, unit: CCharacter, firstPoint: CRoad, secondPoint: CBusinessBuilding): any {
      // stay on the stack as sub_4284b0's 3rd/4th slots
      // CCharacter/CCop sub_424120, plain `ret` 0x424130: no stack slot
      // s1 is always a CCharacter: the only caller (0x42c494) is sub_42c1f6 = CCharacter vt+0xc0, passing its own
      // `this` (esi). Building classes' slot +0x12c (sub_439320) is `ret 4` and would shift the slots, but is not reached.
      const host = unit.getHostObject();
      //                     -> (world, s1->vt[0x12c](), s1, mode 3)
      this.initUnitOrderCommand(world, host, unit, 3);
      setClass(this, CPatrolCommand);
      CCommand.prototype.freeArgLists.call(this);                       // free the three heap buffers
      CCommand.prototype.allocArgLists.call(this, 1, 3, 1);              // n14=1, n18=3, n1c=1
      const unitId = unit.getObjectId();
      this.actorIds[0] = (unitId << 16) >> 16;
      const secondId = secondPoint.getObjectId();
      // local alias, saved in [ebp-4]
      this.targetIds[0] = (secondId << 16) >> 16;
      const firstId = firstPoint.getObjectId();
      this.targetIds[1] = (firstId << 16) >> 16;
      const secondId2 = secondPoint.getObjectId();
      this.targetIds[2] = (secondId2 << 16) >> 16;
      this.params[0] = 3;
      return this;
    }

    // Original: sub_430450 at 0x430450
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430467).
    /** Default constructor (CPatrolCommand). */
    initPatrolCommandDefault(): any {
      this.initUnitOrderCommandDefault();                       // CUnitOrderCommand default ctor
      setClass(this, CPatrolCommand);
      return this;
    }
}

