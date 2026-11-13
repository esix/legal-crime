// Command that repairs a building over time, charging the owner for each step (base CCommand, factory
// id 0x1e). The building's id is the single entry of actorIds; the repair start and end game times are
// kept for the progress bar.
// Original: vtable 0x483c98, size 0x30.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CCommand, CGameTimeValue, FACTORY_EVENT, elapsedFraction, setClass } from "./classes.ts";
import { addGameTime, getMinutesPerHour } from "./gameTime.ts";
import { FACTORY_ID } from "./ids.ts";
import { scheduleFrom } from "./schedule.ts";
import type { CStaticObject, CWorld } from "./classes.ts";
// </imports>

/** Timer event codes of CRepairCommand. */
const REPAIR_EVENT = {
    /** The next repair step. */
    STEP: 0x3eb,
} as const;

// Hit points a repair step restores. A step runs every game hour (REPAIR_EVENT.STEP), and repairEndTime (the progress
// bar) assumes that rate: one game hour per REPAIR_STEP_HP missing hit points. (A business also heals by the same
// amount at its hourly scan, SCAN_HEAL_HP in CBusinessBuilding.ts.)
const REPAIR_STEP_HP = 5;

export class CRepairCommand extends CCommand {
    repairStartTime = new CGameTimeValue(); // +0x28 CGameTimeValue
    repairEndTime = new CGameTimeValue();   // +0x2c CGameTimeValue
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

    // Original: sub_4289e8 at 0x4289e8
    /**
     * Execute: each step restores REPAIR_STEP_HP hit points, charges the repair cost and reschedules itself
     * (REPAIR_EVENT.STEP) until the building is at full health.
     *
     * FACTORY_EVENT.EXECUTE marks the start of the repair.
     */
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
        // The repair ends after one game hour per REPAIR_STEP_HP missing hit points (the original reads the hit points
        // again).
        const interval = getMinutesPerHour();
        const missingHp = (building.getMaxHitPoints() - building.getHitPoints()) | 0;
        // unsigned multiply, low 32 bits kept
        const delay = ((Math.imul(interval, missingHp) >>> 0) / REPAIR_STEP_HP) >>> 0;
        const endTime = addGameTime(this.world.getGameTimeValue(), delay);
        this.repairEndTime.setValue(endTime >>> 0);
        building.adjustHitPoints(REPAIR_STEP_HP, 0);
        player.spendMoney(building.getRepairCost());
        scheduleFrom(this.world, this, REPAIR_EVENT.STEP, this.world.getGameTimeValue(), getMinutesPerHour());
        return 1;
    }

    // Original: sub_428b63 at 0x428b63
    /** The elapsed fraction of the repair time (elapsedFraction). */
    getProgress(): number {
        return elapsedFraction(this.world, this.repairStartTime, this.repairEndTime);
    }

    // Original: sub_429a10 at 0x429a10
    getFactoryId() {
        return FACTORY_ID.REPAIR;
    }
}

