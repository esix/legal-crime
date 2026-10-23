// Unit order to patrol back and forth between two points. Extends CUnitOrderCommand (mode 3). Factory id 0x27.
// waypointA/waypointB are resolved from targetIds[1]/[2] when the command starts; neither constructor sets them.
// Original: vtable 0x483e54, size 0x68.
// <imports>
import { CCommand, CMovementCommand, CPtr, CUnitOrderCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { addGameTime, getBaseTimeInterval } from "./gameTime.js";
// </imports>
import type { CBusinessBuilding, CCharacter, CRoad, CWorld } from "./classes.ts";

// vtable 0x483e54
export class CPatrolCommand extends CUnitOrderCommand {
    // Original: sub_429375 at 0x429375
    // Execute.
    onTimerEvent(eventCode: number) {
      if (((eventCode << 16) >> 16) === 1) {
        this.waypointA = this.world.getObjectById(this.targetIds[1]);
        const pointB = this.world.getObjectById(this.targetIds[2]);
        this.waypointB = pointB;
        if (this.waypointA === 0) {
          return 1;
        }
        if (!pointB) {
          return 1;
        }
      }
      return super.onTimerEvent(eventCode);
    }

    // Original: sub_4293c7 at 0x4293c7
    // Called when the unit arrives: swaps to the other waypoint and reschedules itself.
    finishCommand() {
      this.resetPositionHistory();
      if (!this.actor.isAlive()) {
        return super.finishCommand();
      }
      if (this.destination === this.waypointB) {
        this.destination = this.waypointA;
      } else {
        this.destination = this.waypointB;
      }
      const wakePtr = new CPtr();
      const intervalPtr = new CPtr();
      const nowPtr = new CPtr();
      const interval = getBaseTimeInterval();
      const intervalTime = intervalPtr.setValue(interval).value;
      const nowTime = this.world.copyGameTimeTo(nowPtr).value;
      const wakeTime = addGameTime(nowTime, intervalTime);
      const wakeAt = wakePtr.setValue(wakeTime).value;
      return this.world.scheduleEvent(this, 0x3ea, wakeAt);
    }

    // Original: sub_429450 at 0x429450
    cancelCommand() {
      this.world.unregisterObject(this);
      return super.finishCommand();
    }

    // Original: sub_429b70 at 0x429b70
    getFactoryId() {
      return 0x27;
    }

    // Original: sub_429b80 at 0x429b80
    // Deleting destructor.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CPatrolCommand);
        setClass(this, CUnitOrderCommand);
        setClass(this, CMovementCommand);              // CMovementCommand dtor, inlined
        this.destructCommand();
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_4292e0 at 0x4292e0
    /** Constructor (CPatrolCommand). */
    initPatrolCommand(world: CWorld, unit: CCharacter, firstPoint: CRoad, secondPoint: CBusinessBuilding): any {
      // The only caller passes a CCharacter as unit.
      const host = unit.getHostObject();
      this.initUnitOrderCommand(world, host, unit, 3);
      setClass(this, CPatrolCommand);
      CCommand.prototype.freeArgLists.call(this);                       // free the base class's argument lists
      CCommand.prototype.allocArgLists.call(this, 1, 3, 1);              // 1 actor, 3 targets, 1 param
      const unitId = unit.getObjectId();
      this.actorIds[0] = (unitId << 16) >> 16;
      const secondId = secondPoint.getObjectId();
      this.targetIds[0] = (secondId << 16) >> 16;
      const firstId = firstPoint.getObjectId();
      this.targetIds[1] = (firstId << 16) >> 16;
      const secondId2 = secondPoint.getObjectId();
      this.targetIds[2] = (secondId2 << 16) >> 16;
      this.params[0] = 3;
      return this;
    }

    // Original: sub_430450 at 0x430450
    // Default constructor used by the command factory.
    /** Default constructor (CPatrolCommand). */
    initPatrolCommandDefault(): any {
      this.initUnitOrderCommandDefault();
      setClass(this, CPatrolCommand);
      return this;
    }
}

