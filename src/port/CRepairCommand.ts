// Command that repairs a building over time, charging the owner for each step (base CCommand, factory
// id 0x1e). The building's id is the single entry of actorIds; the repair start and end game times are
// kept for the progress bar.
// Original: vtable 0x483c98, size 0x30.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CCommand, CPtr, FACTORY_EVENT, elapsedFraction, setClass } from "./classes.ts";
import { addGameTime, getMinutesPerHour } from "./gameTime.ts";
import { FACTORY_ID } from "./ids.ts";
import type { CStaticObject, CWorld } from "./classes.ts";
// </imports>

/** Timer event codes of CRepairCommand. */
const REPAIR_EVENT = {
    /** The next repair step. */
    STEP: 0x3eb,
} as const;

export class CRepairCommand extends CCommand {
    repairStartTime = new CPtr();   // +0x28 CPtr
    repairEndTime = new CPtr();     // +0x2c CPtr
    // Original: sub_4289e8 at 0x4289e8
    // Execute: each step restores 5 hit points, charges the repair cost and reschedules itself
    // (REPAIR_EVENT.STEP) until the building is at full health. FACTORY_EVENT.EXECUTE marks the start of the repair.
    onTimerEvent(eventCode: number) {
      const building = this.world.getObjectById(this.actorId(0)) as CStaticObject | 0;
      const player = this.getIssuingPlayer();
      if (!building || !player) {
        return 1;
      }
      if (int16(eventCode) === FACTORY_EVENT.EXECUTE) {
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
      // The repair ends after one game hour per 5 missing hit points (the original reads the hit points again).
      const interval = getMinutesPerHour();
      const missingHp = (building.getMaxHitPoints() - building.getHitPoints()) | 0;
      // unsigned multiply, low 32 bits kept
      const delay = ((Math.imul(interval, missingHp) >>> 0) / 5) >>> 0;
      const endTime = addGameTime(this.world.getGameTimeValue(), delay);
      this.repairEndTime.setValue(endTime >>> 0);
      building.adjustHitPoints(5, 0);
      player.spendMoney(building.getRepairCost());
      const wakeTime = (this.world.getGameTimeValue() + getMinutesPerHour()) | 0;
      this.world.scheduleEvent(this, REPAIR_EVENT.STEP, wakeTime >>> 0);
      return 1;
    }

    // Original: sub_428b63 at 0x428b63
    getProgress(): number {
      return elapsedFraction(this.world, this.repairStartTime, this.repairEndTime);
    }

    // Original: sub_429a10 at 0x429a10
    getFactoryId() {
      return FACTORY_ID.REPAIR;
    }

    // Original: sub_4289a0 at 0x4289a0
    /** Constructor (CRepairCommand). */
    initRepairCommand(world: CWorld, building: CStaticObject): this {
      this.initCommand(world);
      this.repairStartTime.clearValue();
      this.repairEndTime.clearValue();
      setClass(this, CRepairCommand);
      this.allocArgLists(1, 0, 0);               // one actor, no targets or params
      const id = building.getObjectId();
      this.setActorId(0, id);
      return this;
    }

    // Original: sub_4303a0 at 0x4303a0
    /** Default constructor (CRepairCommand). */
    initRepairCommandDefault(): this {
      this.initCommand(0);
      this.repairStartTime.clearValue();
      this.repairEndTime.clearValue();
      setClass(this, CRepairCommand);
      return this;
    }
}

