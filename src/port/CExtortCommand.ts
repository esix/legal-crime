// Unit order to extort (capture) a business: the unit walks to the building and keeps attacking until the
// capture succeeds, counting failed attempts. Extends CUnitOrderCommand (mode 2). Factory id 0x22.
// Original: vtable 0x483d24, size 0x64.
// <imports>
import { fromDouble, fromInt32, x87LtOrUnordered } from "../runtime/x87.ts";
import { CUnitOrderCommand, MOVEMENT_EVENT, ORDER_ACTION, setClass } from "./classes.ts";
import { getBaseTimeInterval } from "./gameTime.ts";
import { FACTORY_ID } from "./ids.ts";
// </imports>
import type { CBusinessBuilding, CCharacter, CWorld } from "./classes.ts";

// vtable 0x483d24
export class CExtortCommand extends CUnitOrderCommand {
    declare attemptCount: number;           // failed capture attempts
    // Original: sub_428c11 at 0x428c11
    // Called when the unit arrives: attempts the capture if within 1.0 of the building, else attacks and
    // reschedules itself.
    finishCommand() {
      if (!(this.actor as CCharacter).isAlive()) {
        return super.finishCommand();
      }
      const target = this.destination;
      if (!target) {
        return super.finishCommand();
      }
      const distance = (this.actor as CCharacter).getDistanceTo(target);
      const distanceFp = fromDouble(distance);    // float32 value, exact
      const one = fromInt32(1);
      // 1.0 < distance, or unordered
      if (x87LtOrUnordered(one, distanceFp)) {
        return super.finishCommand();
      }
      if ((this.destination as CBusinessBuilding).attemptCapture(this.actor as CCharacter, this.attemptCount)) {
        return super.finishCommand();
      }
      this.attemptCount = ((this.attemptCount + 1) << 16) >> 16;
      (this.actor as CCharacter).attack(this.destination as CBusinessBuilding);
      const alive = (this.actor as CCharacter).isAlive();
      if (!alive) {
        return alive;
      }
      const now = this.world.getGameTimeValue();
      const wakeTime = (now + getBaseTimeInterval()) | 0;
      const wake = wakeTime >>> 0;
      return this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, wake);
    }

    // Original: sub_428cd5 at 0x428cd5
    // Deliberately skips this class's finishCommand (the capture attempt): it calls CUnitOrderCommand's directly,
    // where the inherited cancelCommand would run the virtual one. Do not simplify it to the inherited version.
    cancelCommand() {
      this.world.unregisterObject(this);
      return super.finishCommand();
    }

    // Original: sub_429a50 at 0x429a50
    getFactoryId() {
      return FACTORY_ID.EXTORT;
    }

    // Original: sub_429aa0 at 0x429aa0
    /** Returns the failed-attempt counter. */
    getAttemptCount() {
      return this.attemptCount;
    }

    // Original: sub_429ac0 at 0x429ac0
    /** Sets the failed-attempt counter. */
    setAttemptCount(count: number) {
      this.attemptCount = (count << 16) >> 16;
      return this.attemptCount;
    }

    // Original: sub_428bc8 at 0x428bc8
    /** Constructor (CExtortCommand). */
    initExtortCommand(world: CWorld, target: CBusinessBuilding, actor: CCharacter): this {
      this.initUnitOrderCommand(world, target, actor, ORDER_ACTION.MOVE_ENGAGE);
      setClass(this, CExtortCommand);
      this.attemptCount = 0;
      return this;
    }

    // Original: sub_428bf3 at 0x428bf3
    // Default constructor used by the command factory.
    /** Default constructor (CExtortCommand). */
    initExtortCommandDefault(): this {
      this.initUnitOrderCommandDefault();
      setClass(this, CExtortCommand);
      this.attemptCount = 0;
      return this;
    }

}
