// Command that converts a business building to another business type (extends CCommand, factory id 0x15).
// Checks money and favours, pays, then finishes when the conversion time has elapsed. Business types index
// BUSINESS_TYPES.
// Original: vtable 0x483948, size 0x38.
// <imports>
import { G } from "../runtime/globals.ts";
import { div, fromInt32, toFloat32 } from "../runtime/x87.ts";
import { postGameMessage } from "./app.ts";
import { getBusinessValueTier } from "./cityMap.ts";
import { CCommand, setClass } from "./classes.ts";
import { BUSINESS_TYPES } from "./gameData.ts";
import type { CBusinessBuilding, CPtr, CWorld } from "./classes.ts";
// </imports>

export class CUpgradeBusinessCommand extends CCommand {
    declare targetBuilding: CBusinessBuilding | 0;  // resolved from actorIds[0] at the start
    declare newBusinessType: number;        // index into BUSINESS_TYPES
    declare startTime: CPtr;
    declare endTime: CPtr;
    // Original: sub_427050 at 0x427050
    // Execute. Event 1 checks the price, spends the favour needed for the new type's district and value tier, pays and
    // schedules event 0x3e8 after the type's upgrade time; event 0x3e8 converts the building (and can spend favour
    // 0x1f). Only the low 16 bits
    // of eventCode are read.
    onTimerEvent(eventCode: number) {
      if ((eventCode & 0xffff) === 1) {
        const player = this.getIssuingPlayer();
        this.targetBuilding = this.world.getObjectById(this.actorId(0));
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
        this.newBusinessType = this.param(0) | 0;
        this.startTime.setValue(this.world.getGameTimeValue());
        const now = this.world.getGameTimeValue();
        const endValue = (now + BUSINESS_TYPES[this.newBusinessType].upgradeTime) | 0;
        this.endTime.setValue(endValue >>> 0);
        const price = this.targetBuilding.getPriceOfType(this.newBusinessType);
        if (!player.canAfford(price)) {
          if (this.world.getLocalPlayer() === player) {
            const message = G.stringTable.getString(0x19, 1);
            postGameMessage(1, this.targetBuilding.getPosition(), message);
          }
          return 1;
        }
        let take = false;                     // true: the favour requirement is met
        if (BUSINESS_TYPES[this.newBusinessType].districtClass === 0 && getBusinessValueTier(this.newBusinessType) === 0) {
          take = true;
        }
        if (!take && BUSINESS_TYPES[this.newBusinessType].districtClass === 0 && getBusinessValueTier(this.newBusinessType) === 1) {
          if (player.spendFavoursFor(0x23)) {
            take = true;
          }
        }
        if (!take && BUSINESS_TYPES[this.newBusinessType].districtClass === 0 && getBusinessValueTier(this.newBusinessType) === 2) {
          if (player.spendFavoursFor(0x28)) {
            take = true;
          }
        }
        if (!take && BUSINESS_TYPES[this.newBusinessType].districtClass === 1 && getBusinessValueTier(this.newBusinessType) === 0) {
          if (player.spendFavoursFor(0x25)) {
            take = true;
          }
        }
        if (!take && BUSINESS_TYPES[this.newBusinessType].districtClass === 1 && getBusinessValueTier(this.newBusinessType) === 1) {
          if (player.spendFavoursFor(0x2a)) {
            take = true;
          }
        }
        if (!take && BUSINESS_TYPES[this.newBusinessType].districtClass === 1 && getBusinessValueTier(this.newBusinessType) === 2) {
          if (player.spendFavoursFor(0x30)) {
            take = true;
          }
        }
        if (!take && BUSINESS_TYPES[this.newBusinessType].districtClass === 2 && getBusinessValueTier(this.newBusinessType) === 0) {
          if (player.spendFavoursFor(0x2e)) {
            take = true;
          }
        }
        if (!take && BUSINESS_TYPES[this.newBusinessType].districtClass === 2 && getBusinessValueTier(this.newBusinessType) === 1) {
          if (player.spendFavoursFor(0x33)) {
            take = true;
          }
        }
        if (!take && BUSINESS_TYPES[this.newBusinessType].districtClass === 2 && getBusinessValueTier(this.newBusinessType) === 2) {
          if (player.spendFavoursFor(0x1f)) {
            take = true;
          }
        }
        if (!take) {
          if (BUSINESS_TYPES[this.newBusinessType].illegalKind !== 5) {
            if (this.world.getLocalPlayer() === player) {
              const message = G.stringTable.getString(0x19, 0);
              postGameMessage(1, this.targetBuilding.getPosition(), message);
            }
            return 1;
          }
        }
        const price2 = this.targetBuilding.getPriceOfType(this.newBusinessType);
        player.spendMoney(price2);
        this.targetBuilding.setCurrentCommand(this);
        const now2 = this.world.getGameTimeValue();
        const wakeTime = (now2 + BUSINESS_TYPES[this.newBusinessType].upgradeTime) | 0;
        this.world.scheduleEvent(this, 0x3e8, (wakeTime >>> 0));
        return 1;
      }
      if ((eventCode & 0xffff) !== 0x3e8) {
        return 1;
      }
      if (this.targetBuilding === 0) {
        return 1;
      }
      if (BUSINESS_TYPES[this.newBusinessType].needsFavour !== 0) {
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
    // Progress: (float)((now - start) / (end - start)), an x87 division of two int32 values.
    getProgress(): number {
      const now = this.world.getGameTimeValue();
      const start = this.startTime.getValue();
      const elapsed = (now - start) | 0;
      const elapsedFp = fromInt32(elapsed);
      const end = this.endTime.getValue();
      const start2 = this.startTime.getValue();
      const total = (end - start2) | 0;
      const totalFp = fromInt32(total);
      const q = div(elapsedFp, totalFp);
      return toFloat32(q);
    }

    // Original: sub_4297f0 at 0x4297f0
    getFactoryId() {
      return 0x15;
    }

    // Original: sub_427000 at 0x427000
    /** Constructor (CUpgradeBusinessCommand). */
    initUpgradeBusinessCommand(world: CWorld, building: CBusinessBuilding, newType: number): this {
      this.initCommand(world);
      this.startTime.clearValue();
      this.endTime.clearValue();
      setClass(this, CUpgradeBusinessCommand);
      CCommand.prototype.allocArgLists.call(this, 1, 0, 1);              // 1 actor, no targets, 1 param
      const id = building.getObjectId();
      this.setActorId(0, id);
      this.setParam(0, newType);
      return this;
    }

    // Original: sub_4302e0 at 0x4302e0
    // Used by the command factory.
    /** Default constructor (CUpgradeBusinessCommand). */
    initUpgradeBusinessCommandDefault(): this {
      this.initCommand(0);                    // world = 0
      this.startTime.clearValue();
      this.endTime.clearValue();
      setClass(this, CUpgradeBusinessCommand);
      return this;
    }
}

