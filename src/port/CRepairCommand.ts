// Command that repairs a building over time, charging the owner for each step (base CCommand, factory
// id 0x1e). The building's id is the single entry of actorIds; the repair start and end game times are
// kept for the progress bar.
// Original: vtable 0x483c98, size 0x30.
// <imports>
import { div, fromInt32, toFloat32 } from "../runtime/x87.js";
import { CCommand, CPtr, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { addGameTime, getBaseTimeInterval } from "./gameTime.js";
// </imports>

export class CRepairCommand extends CCommand {
    // Original: sub_4289e8 at 0x4289e8
    // Execute: each step restores 5 hit points, charges the repair cost and reschedules itself (event
    // 0x3eb) until the building is at full health. Event code 1 marks the start of the repair.
    onTimerEvent(eventCode: any) {
      const nowPtr = new CPtr();
      const copyPtr = new CPtr();
      const nowPtr2 = new CPtr();
      const delayPtr = new CPtr();
      const endPtr = new CPtr();
      const copyPtr2 = new CPtr();
      const nowPtr3 = new CPtr();
      const wakePtr = new CPtr();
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
      // unsigned multiply, low 32 bits kept
      const delay = ((Math.imul(interval, missingHp) >>> 0) / 5) >>> 0;
      const delayTime = delayPtr.setValue(delay).field_0x0;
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
    // *out = (float)((now - start) / (end - start)); returns out.
    getProgress(outProgress: any) {
      const nowPtr = new CPtr();
      const now = this.world.copyGameTimeTo(nowPtr).getValue();
      const start = this.repairStartTime.getValue();
      const elapsed = (now - start) | 0;
      const elapsedFp = fromInt32(elapsed);
      const end = this.repairEndTime.getValue();
      const start2 = this.repairStartTime.getValue();
      const total = (end - start2) | 0;
      const st_b = fromInt32(total);
      const st0 = div(elapsedFp, st_b);
      outProgress.set(toFloat32(st0));
      return outProgress;
    }

    // Original: sub_429a10 at 0x429a10
    // Factory type id.
    getFactoryId() {
      return 0x1e;
    }

    // Original: sub_429a20 at 0x429a20
    // Deleting destructor.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CRepairCommand);
        this.destructCommand();                      // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_4289a0 at 0x4289a0
    /** Constructor (CRepairCommand). */
    initRepairCommand(world: any, obj: any): any {
      this.initCommand(world);                  // CCommand ctor
      this.repairStartTime.clearValue();             // CPtr init
      this.repairEndTime.clearValue();             // CPtr init
      setClass(this, CRepairCommand);
      CCommand.prototype.allocArgLists.call(this, 1, 0, 0);               // one actor, no targets or params
      const id = obj.getObjectId();
      this.actorIds[0] = (id << 16) >> 16;
      return this;
    }

    // Original: sub_4303a0 at 0x4303a0
    /** Default constructor (CRepairCommand). */
    initRepairCommandDefault(): any {
      this.initCommand(0);                     // CCommand ctor, world = 0
      this.repairStartTime.clearValue();             // CPtr init
      this.repairEndTime.clearValue();             // CPtr init
      setClass(this, CRepairCommand);
      return this;
    }
}

