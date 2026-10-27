// Command that repairs a building over time, charging the owner for each step (base CCommand, factory
// id 0x1e). The building's id is the single entry of actorIds; the repair start and end game times are
// kept for the progress bar.
// Original: vtable 0x483c98, size 0x30.
// <imports>
import { div, fromInt32, toFloat32 } from "../runtime/x87.ts";
import { CCommand, CPtr, FACTORY_EVENT, setClass } from "./classes.ts";
import { addGameTime, getBaseTimeInterval } from "./gameTime.ts";
import { FACTORY_ID } from "./ids.ts";
import type { CStaticObject, CWorld } from "./classes.ts";
// </imports>

// Timer event: the next repair step.
const REPAIR_STEP_EVENT = 0x3eb;

export class CRepairCommand extends CCommand {
    declare repairStartTime: CPtr;
    declare repairEndTime: CPtr;
    // Original: sub_4289e8 at 0x4289e8
    // Execute: each step restores 5 hit points, charges the repair cost and reschedules itself
    // (REPAIR_STEP_EVENT) until the building is at full health. FACTORY_EVENT.EXECUTE marks the start of the repair.
    onTimerEvent(eventCode: number) {
      const building = this.world.getObjectById(this.actorId(0)) as CStaticObject | 0;
      const player = this.getIssuingPlayer();
      if (!building || !player) {
        return 1;
      }
      if (((eventCode << 16) >> 16) === FACTORY_EVENT.EXECUTE) {
        const start = this.world.getGameTimeValue();
        this.repairStartTime.setValue(start);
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
      // unsigned multiply, low 32 bits kept
      const delay = ((Math.imul(interval, missingHp) >>> 0) / 5) >>> 0;
      const delayTime = delay >>> 0;
      const now = this.world.getGameTimeValue();
      const endTime = addGameTime(now, delayTime);
      const end = endTime >>> 0;
      this.repairEndTime.setValue(end);
      building.adjustHitPoints(5, 0);
      const cost = building.getRepairCost();
      player.spendMoney(cost);
      const now2 = this.world.getGameTimeValue();
      const interval2 = getBaseTimeInterval();
      const wakeTime = (now2 + interval2) | 0;
      const wake = wakeTime >>> 0;
      this.world.scheduleEvent(this, REPAIR_STEP_EVENT, wake);
      return 1;
    }

    // Original: sub_428b63 at 0x428b63
    // Progress: (float)((now - start) / (end - start)), an x87 division of two int32 values.
    getProgress(): number {
      const now = this.world.getGameTimeValue();
      const start = this.repairStartTime.getValue();
      const elapsed = (now - start) | 0;
      const elapsedFp = fromInt32(elapsed);
      const end = this.repairEndTime.getValue();
      const start2 = this.repairStartTime.getValue();
      const total = (end - start2) | 0;
      const totalFp = fromInt32(total);
      const q = div(elapsedFp, totalFp);
      return toFloat32(q);
    }

    // Original: sub_429a10 at 0x429a10
    // Factory type id.
    getFactoryId() {
      return FACTORY_ID.REPAIR;
    }

    // Original: sub_4289a0 at 0x4289a0
    /** Constructor (CRepairCommand). */
    initRepairCommand(world: CWorld, building: CStaticObject): this {
      this.initCommand(world);                  // CCommand ctor
      this.repairStartTime.clearValue();             // CPtr init
      this.repairEndTime.clearValue();             // CPtr init
      setClass(this, CRepairCommand);
      CCommand.prototype.allocArgLists.call(this, 1, 0, 0);               // one actor, no targets or params
      const id = building.getObjectId();
      this.setActorId(0, id);
      return this;
    }

    // Original: sub_4303a0 at 0x4303a0
    /** Default constructor (CRepairCommand). */
    initRepairCommandDefault(): this {
      this.initCommand(0);                     // CCommand ctor, world = 0
      this.repairStartTime.clearValue();             // CPtr init
      this.repairEndTime.clearValue();             // CPtr init
      setClass(this, CRepairCommand);
      return this;
    }
}

