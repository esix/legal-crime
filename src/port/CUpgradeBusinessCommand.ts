// CUpgradeBusinessCommand — vtable 0x483948, base CCommand 0x483830, size 0x38, factory id 0x15
// (ControlsCommands.md §3.13 / §3.1.1). Own fields: +0x28 ptr (target object), +0x2c int32 (table index),
// +0x30 / +0x34 embedded CPtr (start / end timestamps). Heap buffers: +0x14 int16[1] = target id,
// +0x1c int32[1] = table index (row of the 0x30-byte table at 0x4817f4).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u16 } from "../runtime/image.js";
import { div, fromInt32, toFloat32 } from "../runtime/x87.js";
import { CCommand, CPtr, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { postGameMessage } from "./free_407e51.js";
import { getBusinessValueTier } from "./free_41bf1c.js";
// </imports>

// vtable 0x483948
export class CUpgradeBusinessCommand extends CCommand {
    // Original: sub_427050 at 0x427050
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x4273ea). event is read as a word.
    // Table at 0x4817f4 (stride 0x30, read-only, _globals.md B.1): +0x8 (0x4817fc) int32, +0x14 (0x481808) int32
    // duration, +0x1c (0x481810) int32 class, +0x24 (0x481818) 16-bit flag.
    onTimerEvent(eventCode: any) {
      if ((eventCode & 0xffff) === 1) {
        const player = this.getIssuingPlayer();
        // int16 element, widened push; world vt+4 reads a word
        this.targetBuilding = this.world.getObjectById(this.actorIds[0]);
        // [ebp-0x34] = &edi->targetBuilding (+0x28) (0x42708b); the pointer is re-read through it at each use below.
        if (player === 0) {
          return 1;
        }
        if (!player.isAlive()) {
          return 1;
        }
        if (!this.targetBuilding) {
          return 1;
        }
        if (this.targetBuilding.getCurrentCommand()) {
          return 1;
        }
        this.newBusinessType = this.params[0] | 0;
        // [ebp-0x2c] = &edi->newBusinessType (+0x2c) (0x4270d2); the index is re-read through it at each use below.
        const nowPtr = new CPtr();  // [ebp-0x54] stack CPtr (decision X2 / X3)
        const copyPtr = new CPtr();  // [ebp-0x50] stack CPtr
        this.startTime.setValueAndCopyTo(copyPtr, this.world.copyGameTimeTo(nowPtr).field_0x0);
        const nowPtr2 = new CPtr();  // [ebp-0x4c] stack CPtr
        const endPtr = new CPtr();  // [ebp-0x48] stack CPtr
        const copyPtr2 = new CPtr();  // [ebp-0x44] stack CPtr
        const now = this.world.copyGameTimeTo(nowPtr2).getValue();
        const endValue = (now + ro_i32(0x481808 + Math.imul(this.newBusinessType, 0x30))) | 0;
        this.endTime.setValueAndCopyTo(copyPtr2, endPtr.setValue(endValue).field_0x0);
        const price = this.targetBuilding.getPriceOfType(this.newBusinessType);
        if (!player.canAfford(price)) {
          if (this.world.getLocalPlayer() === player) {
            const str_1 = G.data_4a0cc0.getString(0x19, 1);
            // call [vt+0x60] (no stack slot,
            // _abi.md §8: the string push survives it); 0x427442..0x42744a: push eax; push 1; call sub_408a70; add esp, 0xc
            postGameMessage(1, this.targetBuilding.getPosition(), str_1);
          }
          return 1;
        }
        let take = false;                     // true = jump to 0x427311
        if (ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 0 && getBusinessValueTier(this.newBusinessType) === 0) {
          take = true;
        }
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 0 && getBusinessValueTier(this.newBusinessType) === 1) {
          if (player.spendFavoursFor(0x23)) {
            take = true;
          }
        }
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 0 && getBusinessValueTier(this.newBusinessType) === 2) {
          if (player.spendFavoursFor(0x28)) {
            take = true;
          }
        }
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 1 && getBusinessValueTier(this.newBusinessType) === 0) {
          if (player.spendFavoursFor(0x25)) {
            take = true;
          }
        }
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 1 && getBusinessValueTier(this.newBusinessType) === 1) {
          if (player.spendFavoursFor(0x2a)) {
            take = true;
          }
        }
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 1 && getBusinessValueTier(this.newBusinessType) === 2) {
          if (player.spendFavoursFor(0x30)) {
            take = true;
          }
        }
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 2 && getBusinessValueTier(this.newBusinessType) === 0) {
          if (player.spendFavoursFor(0x2e)) {
            take = true;
          }
        }
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 2 && getBusinessValueTier(this.newBusinessType) === 1) {
          if (player.spendFavoursFor(0x33)) {
            take = true;
          }
        }
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 2 && getBusinessValueTier(this.newBusinessType) === 2) {
          if (player.spendFavoursFor(0x1f)) {
            take = true;
          }
        }
        if (!take) {
          if (ro_i32(0x4817fc + Math.imul(this.newBusinessType, 0x30)) !== 5) {
            if (this.world.getLocalPlayer() === player) {
              const str_0 = G.data_4a0cc0.getString(0x19, 0);
              // call [vt+0x60] (no stack slot,
              // _abi.md §8); 0x427411..0x427419: push eax; push 1; call sub_408a70; add esp, 0xc
              postGameMessage(1, this.targetBuilding.getPosition(), str_0);
            }
            return 1;
          }
        }
        const price2 = this.targetBuilding.getPriceOfType(this.newBusinessType);
        player.spendMoney(price2);
        this.targetBuilding.setCurrentCommand(this);
        const nowPtr3 = new CPtr();  // [ebp-0x40] stack CPtr
        const wakePtr = new CPtr();  // [ebp-0x3c] stack CPtr
        const now2 = this.world.copyGameTimeTo(nowPtr3).getValue();
        const wakeTime = (now2 + ro_i32(0x481808 + Math.imul(this.newBusinessType, 0x30))) | 0;
        this.world.scheduleEvent(this, 0x3e8, wakePtr.setValue(wakeTime).field_0x0);
        return 1;
      }
      if ((eventCode & 0xffff) !== 0x3e8) {
        return 1;
      }
      if (this.targetBuilding === 0) {
        return 1;
      }
      if (ro_u16(0x481818 + Math.imul(this.newBusinessType, 0x30)) !== 0) {
        // call [vt+0x78] (GetPlayer, no stack slot;
        // _abi.md §8: the 0x1f push is the argument of the following call); 0x4273a6: mov ebx, eax
        const player2 = this.getIssuingPlayer();
        if (!player2.spendFavoursFor(0x1f)) {
          return 1;
        }
      }
      this.targetBuilding.setBusinessType(this.newBusinessType);
      this.finishCommand();
      this.targetBuilding.setCurrentCommand(0);
      return 1;
    }

    // Original: sub_427450 at 0x427450
    // vtable slot +0x80 (progress); thiscall (this, out float*), ret 4 (0x4274b2).
    // *out = (float)((now - start) / (end - start)), x87 division of two int32 values; returns out.
    getProgress(outProgress: any) {
      const nowPtr = new CPtr();    // [ebp-0x14] stack CPtr
      const now = this.world.copyGameTimeTo(nowPtr).getValue();
      // ecx preserved = &+0x30
      const start = this.startTime.getValue();
      const elapsed = (now - start) | 0;
      const elapsedFp = fromInt32(elapsed);     // 0x427486: fstp tbyte [ebp-0x10]
      // = &ebx->startTime (+0x30), left by sub_403430
      const end = this.endTime.getValue();
      const start2 = this.startTime.getValue();
      const total = (end - start2) | 0;
      const st0 = fromInt32(total);
      // fld tbyte [ebp-0x10]; 0x4274a7: fdivp st(1), st → st1 / st0 = var_10 / st0
      const q = div(elapsedFp, st0);
      outProgress.set(toFloat32(q));
      return outProgress;
    }

    // Original: sub_4297f0 at 0x4297f0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId() {
      return 0x15;
    }

    // Original: sub_429800 at 0x429800
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x42982a).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CUpgradeBusinessCommand);
        this.destructCommand();                     // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_427000 at 0x427000
    // ctor: thiscall (this, world, obj, index), ret 0xc (0x42704d).
    /** Constructor (CUpgradeBusinessCommand). */
    initUpgradeBusinessCommand(world: any, obj: any, index: any): any {
      this.initCommand(world);                 // CCommand ctor(world)
      this.startTime.clearValue();            // CPtr init
      this.endTime.clearValue();            // CPtr init
      setClass(this, CUpgradeBusinessCommand);
      CCommand.prototype.allocArgLists.call(this, 1, 0, 1);              // AllocBuffers n14=1, n18=0, n1c=1
      const id = obj.getObjectId();      // GetId16, returns ax
      this.actorIds[0] = (id << 16) >> 16;
      this.params[0] = index | 0;
      return this;
    }

    // Original: sub_4302e0 at 0x4302e0
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430309).
    /** Default constructor (CUpgradeBusinessCommand). */
    initUpgradeBusinessCommandDefault(): any {
      this.initCommand(0);                    // CCommand ctor(world = 0)
      this.startTime.clearValue();
      this.endTime.clearValue();
      setClass(this, CUpgradeBusinessCommand);
      return this;
    }
}

