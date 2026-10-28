// Unit order to patrol back and forth between two points. Extends CUnitOrderCommand (ORDER_ACTION.ATTACK). Factory id 0x27.
// waypointA/waypointB are resolved from targetIds[1]/[2] when the command starts; neither constructor sets them.
// Original: vtable 0x483e54, size 0x68.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CUnitOrderCommand, FACTORY_EVENT, MOVEMENT_EVENT, ORDER_ACTION, setClass } from "./classes.ts";
import { addGameTime, getMinutesPerHour } from "./gameTime.ts";
import { FACTORY_ID } from "./ids.ts";
// </imports>
import type { CCharacter, CMapObject, CWorld } from "./classes.ts";

// vtable 0x483e54
export class CPatrolCommand extends CUnitOrderCommand {
    declare waypointA: CMapObject | 0;      // resolved from targetIds[1] at the start
    declare waypointB: CMapObject | 0;      // resolved from targetIds[2] at the start
    // Original: sub_429375 at 0x429375
    // Execute.
    onTimerEvent(eventCode: number) {
      if (int16(eventCode) === FACTORY_EVENT.EXECUTE) {
        this.waypointA = this.world.getObjectById(this.targetId(1)) as CMapObject | 0;
        const pointB = this.world.getObjectById(this.targetId(2)) as CMapObject | 0;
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
      if (!(this.actor as CCharacter).isAlive()) {
        return super.finishCommand();
      }
      if (this.destination === this.waypointB) {
        this.destination = this.waypointA;
      } else {
        this.destination = this.waypointB;
      }
      const interval = getMinutesPerHour();
      const intervalTime = interval >>> 0;
      const nowTime = this.world.getGameTimeValue();
      const wakeTime = addGameTime(nowTime, intervalTime);
      const wakeAt = wakeTime >>> 0;
      return this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, wakeAt);
    }

    // Original: sub_429450 at 0x429450
    // Deliberately skips this class's finishCommand (the turn to the other waypoint): it calls CUnitOrderCommand's
    // directly, where the inherited cancelCommand would run the virtual one. Do not simplify it to the inherited
    // version.
    cancelCommand() {
      this.world.unregisterObject(this);
      return super.finishCommand();
    }

    // Original: sub_429b70 at 0x429b70
    getFactoryId() {
      return FACTORY_ID.PATROL;
    }

    // Original: sub_4292e0 at 0x4292e0
    /** Constructor (CPatrolCommand). */
    initPatrolCommand(world: CWorld, unit: CCharacter, firstPoint: CMapObject, secondPoint: CMapObject): this {
      const host = unit.getHostObject();
      this.initUnitOrderCommand(world, host, unit, ORDER_ACTION.ATTACK);
      setClass(this, CPatrolCommand);
      this.freeArgLists();                       // free the base class's argument lists
      this.allocArgLists(1, 3, 1);              // 1 actor, 3 targets, 1 param
      const unitId = unit.getObjectId();
      this.setActorId(0, unitId);
      const secondId = secondPoint.getObjectId();
      this.setTargetId(0, secondId);
      const firstId = firstPoint.getObjectId();
      this.setTargetId(1, firstId);
      const thirdTargetId = secondPoint.getObjectId();
      this.setTargetId(2, thirdTargetId);
      this.setParam(0, ORDER_ACTION.ATTACK);
      return this;
    }

    // Original: sub_430450 at 0x430450
    // Default constructor used by the command factory.
    /** Default constructor (CPatrolCommand). */
    initPatrolCommandDefault(): this {
      this.initUnitOrderCommandDefault();
      setClass(this, CPatrolCommand);
      return this;
    }
}

