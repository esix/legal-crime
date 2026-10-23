// Command that converts a business building to another business type (extends CCommand, factory id 0x15).
// Checks money and favours, pays, then finishes when the conversion time has elapsed. Business types index
// the read-only 0x30-byte-per-row table at 0x4817f4.
// Original: vtable 0x483948, size 0x38.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u16 } from "../runtime/image.js";
import { div, fromInt32, toFloat32 } from "../runtime/x87.js";
import { postGameMessage } from "./app.js";
import { getBusinessValueTier } from "./cityMap.js";
import { CCommand, CPtr, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

export class CUpgradeBusinessCommand extends CCommand {
    // Original: sub_427050 at 0x427050
    // Only the low 16 bits of eventCode are read. Business type table (stride 0x30, base 0x4817f4) columns used:
    // +0x8 (0x4817fc) int32, +0x14 (0x481808) int32 duration, +0x1c (0x481810) int32 class,
    // +0x24 (0x481818) 16-bit flag.
    onTimerEvent(eventCode: any) {
      if ((eventCode & 0xffff) === 1) {
        const player = this.getIssuingPlayer();
        this.targetBuilding = this.world.getObjectById(this.actorIds[0]);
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
        const nowPtr = new CPtr();
        const copyPtr = new CPtr();
        this.startTime.setValueAndCopyTo(copyPtr, this.world.copyGameTimeTo(nowPtr).field_0x0);
        const nowPtr2 = new CPtr();
        const endPtr = new CPtr();
        const copyPtr2 = new CPtr();
        const now = this.world.copyGameTimeTo(nowPtr2).getValue();
        const endValue = (now + ro_i32(0x481808 + Math.imul(this.newBusinessType, 0x30))) | 0;
        this.endTime.setValueAndCopyTo(copyPtr2, endPtr.setValue(endValue).field_0x0);
        const price = this.targetBuilding.getPriceOfType(this.newBusinessType);
        if (!player.canAfford(price)) {
          if (this.world.getLocalPlayer() === player) {
            const str_1 = G.data_4a0cc0.getString(0x19, 1);
            postGameMessage(1, this.targetBuilding.getPosition(), str_1);
          }
          return 1;
        }
        let take = false;                     // true: the favour requirement is met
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
              postGameMessage(1, this.targetBuilding.getPosition(), str_0);
            }
            return 1;
          }
        }
        const price2 = this.targetBuilding.getPriceOfType(this.newBusinessType);
        player.spendMoney(price2);
        this.targetBuilding.setCurrentCommand(this);
        const nowPtr3 = new CPtr();
        const wakePtr = new CPtr();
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
    // Stores (float)((now - start) / (end - start)) in outProgress and returns it.
    getProgress(outProgress: any) {
      const nowPtr = new CPtr();
      const now = this.world.copyGameTimeTo(nowPtr).getValue();
      const start = this.startTime.getValue();
      const elapsed = (now - start) | 0;
      const elapsedFp = fromInt32(elapsed);
      const end = this.endTime.getValue();
      const start2 = this.startTime.getValue();
      const total = (end - start2) | 0;
      const st0 = fromInt32(total);
      const q = div(elapsedFp, st0);
      outProgress.set(toFloat32(q));
      return outProgress;
    }

    // Original: sub_4297f0 at 0x4297f0
    getFactoryId() {
      return 0x15;
    }

    // Original: sub_429800 at 0x429800
    // Deleting destructor.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CUpgradeBusinessCommand);
        this.destructCommand();
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_427000 at 0x427000
    /** Constructor (CUpgradeBusinessCommand). */
    initUpgradeBusinessCommand(world: any, obj: any, index: any): any {
      this.initCommand(world);
      this.startTime.clearValue();
      this.endTime.clearValue();
      setClass(this, CUpgradeBusinessCommand);
      CCommand.prototype.allocArgLists.call(this, 1, 0, 1);              // 1 actor, no targets, 1 param
      const id = obj.getObjectId();
      this.actorIds[0] = (id << 16) >> 16;
      this.params[0] = index | 0;
      return this;
    }

    // Original: sub_4302e0 at 0x4302e0
    // Used by the command factory.
    /** Default constructor (CUpgradeBusinessCommand). */
    initUpgradeBusinessCommandDefault(): any {
      this.initCommand(0);                    // world = 0
      this.startTime.clearValue();
      this.endTime.clearValue();
      setClass(this, CUpgradeBusinessCommand);
      return this;
    }
}

