// Unit order to extort (capture) a business: the unit walks to the building and keeps attacking until the
// capture succeeds, counting failed attempts. Extends CUnitOrderCommand (mode 2). Factory id 0x22.
// Original: vtable 0x483d24, size 0x64.
// <imports>
import { fcomSW, fromDouble, fromInt32 } from "../runtime/x87.ts";
import { CUnitOrderCommand, setClass } from "./classes.ts";
import { getBaseTimeInterval } from "./gameTime.ts";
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
      // getDistanceTo writes the float distance into this out-buffer and returns it.
      const distance = (this.actor as CCharacter).getDistanceTo(target);
      const st1 = fromDouble(distance);    // float32 value, exact
      const st0 = fromInt32(1);
      // compare 1.0 with the distance
      const sw = fcomSW(st0, st1);
      // C0 is set when 1.0 < distance or unordered.
      if ((sw & 0x100) !== 0) {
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
      return this.world.scheduleEvent(this, 0x3ea, wake);
    }

    // Original: sub_428cd5 at 0x428cd5
    cancelCommand() {
      this.world.unregisterObject(this);
      return super.finishCommand();
    }

    // Original: sub_429a50 at 0x429a50
    getFactoryId() {
      return 0x22;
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
      this.initUnitOrderCommand(world, target, actor, 2);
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
