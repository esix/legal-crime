// CCommand_Id30 — vtable 0x483c98, base CCommand 0x483830, size 0x30, factory id 0x1e
// (ControlsCommands.md §3.15 / §3.1.1). Own fields: +0x28 / +0x2c CPtr timestamps (nested { field_0x0 }, X3).
// Heap buffer (sub_4289a0): +0x14 int16[1] = object id.
// <imports>
import { div, fromInt32, toFloat32 } from "../runtime/x87.js";
import { CCommand, CPtr, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { addGameTime } from "./free_402d20.js";
import { getBaseTimeInterval } from "./free_40f126.js";
// </imports>

// vtable 0x483c98
export class CCommand_Id30 extends CCommand {
    // Original: sub_4289e8 at 0x4289e8
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x428a1e / 0x428b3c / 0x428b60).
    onTimerEvent(eventCode: any): any {
      const nowPtr = new CPtr();    // [ebp-0x24] stack CPtr (decision X2 / X3)
      const copyPtr = new CPtr();    // [ebp-0x20] stack CPtr (decision X2 / X3)
      const nowPtr2 = new CPtr();    // [ebp-0x1c] stack CPtr (decision X2 / X3)
      const delayPtr = new CPtr();    // [ebp-0x18] stack CPtr (decision X2 / X3)
      const endPtr = new CPtr();    // [ebp-0x14] stack CPtr (decision X2 / X3)
      const copyPtr2 = new CPtr();    // [ebp-0x10] stack CPtr (decision X2 / X3)
      const nowPtr3 = new CPtr();     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const wakePtr = new CPtr();     // [ebp-0x8] stack CPtr (decision X2 / X3)
      // int16 element, argument-widening read
      const building = this.world.getObjectById(this.actorIds[0]);
      const player = this.getIssuingPlayer();
      if (!building || !player) {
        return 1;
      }
      if (((eventCode << 16) >> 16) === 1) {
        const start = this.world.copyGameTimeTo(nowPtr).field_0x0;
        this.repairStartTime.setValueAndCopyTo(copyPtr, start);
        building.setCurrentCommand(this);
      }
      const hp = building.getHitPoints();
      const maxHp = building.getMaxHitPoints();
      if (hp === maxHp) {
        this.finishCommand();
        building.setCurrentCommand(0);
        return 1;
      }
      const interval = getBaseTimeInterval();
      const maxHp2 = building.getMaxHitPoints();
      const hp2 = building.getHitPoints();
      const missingHp = (maxHp2 - hp2) | 0;
      // unsigned; low 32 bits in eax
      // high half discarded
      const delay = ((Math.imul(interval, missingHp) >>> 0) / 5) >>> 0;
      // (this dword stays on the stack as sub_402d20's 2nd cdecl arg, _abi.md §8: sub_4289e8 0x428ab7 / 0x428aa2)
      const delayTime = delayPtr.setValue(delay).field_0x0;
      //                     only dereferenced below); ecx = [ecx]; call sub_43c150 (ret 4); 0x428ab5: push dword [eax]
      const now = this.world.copyGameTimeTo(nowPtr2).field_0x0;
      const endTime = addGameTime(now, delayTime);
      const end = endPtr.setValue(endTime).field_0x0;
      this.repairEndTime.setValueAndCopyTo(copyPtr2, end);
      building.adjustHitPoints(5, 0);
      const cost = building.getRepairCost();
      player.spendMoney(cost);
      const now2 = this.world.copyGameTimeTo(nowPtr3).getValue();
      const interval2 = getBaseTimeInterval();
      const wakeTime = (now2 + interval2) | 0;
      const wake = wakePtr.setValue(wakeTime).field_0x0;
      this.world.scheduleEvent(this, 0x3eb, wake);
      return 1;
    }

    // Original: sub_428b63 at 0x428b63
    // vtable slot +0x80; thiscall (this, float *out), ret 4 (0x428bc5).
    // *out = (float)((now - +0x28) / (+0x2c - +0x28)) computed on the x87 stack; returns out.
    getProgress(outProgress: any): any {
      const nowPtr = new CPtr();    // [ebp-0x14] stack CPtr (decision X2 / X3)
      const now = this.world.copyGameTimeTo(nowPtr).getValue();
      const start = this.repairStartTime.getValue();
      const elapsed = (now - start) | 0;
      // 0x428b99: fstp tbyte [ebp-0x10] (kept as the X87 object)
      const elapsedFp = fromInt32(elapsed);
      const end = this.repairEndTime.getValue();
      // &ebx->repairStartTime (+0x28)
      const start2 = this.repairStartTime.getValue();
      const total = (end - start2) | 0;
      const st_b = fromInt32(total);
      // fld tbyte [ebp-0x10]; st0 = st_b, st1 = var_10
      // fdivp st(1), st → st1 / st0
      const st0 = div(elapsedFp, st_b);
      outProgress.set(toFloat32(st0));
      return outProgress;
    }

    // Original: sub_429a10 at 0x429a10
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x1e;
    }

    // Original: sub_429a20 at 0x429a20
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x429a4a).
    destroyCommand(flags: any): any {
      if (this) {
        setClass(this, CCommand_Id30);
        this.destructCommand();                      // CCommand dtor
        if (flags & 0x1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_4289a0 at 0x4289a0
    // ctor: thiscall (this, world, obj), ret 8 (0x4289e5).
    /** Constructor (CCommand_Id30). */
    initCommandId30(world: any, obj: any): any {
      this.initCommand(world);                  // CCommand ctor, ret 4
      this.repairStartTime.clearValue();             // CPtr init
      this.repairEndTime.clearValue();             // CPtr init
      setClass(this, CCommand_Id30);
      CCommand.prototype.allocArgLists.call(this, 1, 0, 0);               // AllocBuffers n14=1, n18=0, n1c=0
      // id, returns ax
      const id = obj.getObjectId();
      this.actorIds[0] = (id << 16) >> 16;
      return this;
    }

    // Original: sub_4303a0 at 0x4303a0
    // factory default ctor (fastcall, ecx = this), plain ret (0x4303c9).
    /** Default constructor (CCommand_Id30). */
    initCommandId30Default(): any {
      this.initCommand(0);                     // CCommand ctor, world = 0
      this.repairStartTime.clearValue();             // CPtr init
      this.repairEndTime.clearValue();             // CPtr init
      setClass(this, CCommand_Id30);
      return this;
    }
}

