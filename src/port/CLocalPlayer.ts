// The human player on this machine (extends CPlayer): periodically issues a bribe allocation command.
// Original: vtable 0x488f5c, size 0x1d4.
// <imports>
import { int16, urem32 } from "../runtime/mem.js";
import { CBribeAllocationCommand, CPlayer, CPtr, setClass } from "./classes.ts";
import { addGameTime, getBaseTimeInterval } from "./gameTime.js";
// </imports>
import type { CWorld } from "./classes.ts";

export class CLocalPlayer extends CPlayer {
    // Original: sub_438410 at 0x438410
    // vtable slot +0x80. Neither this nor unit is read; code is read as int16.
    onUnitNotify(unit: any, code: any, target: any) {
      const notifyCode = int16(code);
      if (notifyCode === 1) {
        return target.updateRelation();
      }
      if (notifyCode === 2) {
        return target.updateRelation();
      }
      if (notifyCode === 3) {
        return notifyCode;
      }
      return notifyCode;
    }

    // Original: sub_438437 at 0x438437
    // vtable slot +0x24.
    onAddedToWorld() {
      const gameTimePtr = new CPtr();   // stack-local CPtr
      const wakeTimePtr = new CPtr();   // stack-local CPtr
      const gameTime = this.world.copyGameTimeTo(gameTimePtr);
      const now = gameTime.getValue();
      // UNVERIFIED: the dividend is (uint32)this, the heap address of the object.
      // JS objects have no address; 0 is used as a stand-in, so the remainder below is always 0.
      const thisAddr = 0;
      const baseInterval = getBaseTimeInterval();           // returns 0x3c
      const period = Math.imul(baseInterval, 0x1e);
      const phase = urem32(thisAddr, period, 0x438462);
      const wakeTime = (now + phase) | 0;
      const wakeTimeRef = wakeTimePtr.setValue(wakeTime);
      this.world.scheduleEvent(this, 0x65, wakeTimeRef.value);
      return super.onAddedToWorld();
    }

    // Original: sub_438490 at 0x438490
    // vtable slot +0x2c. eventCode is compared as a 16-bit value.
    onTimerEvent(eventCode: number) {
      if (int16(eventCode) !== 0x65) {
        // the base class result is returned (not 1)
        return super.onTimerEvent(eventCode);
      }
      let command = new CBribeAllocationCommand();
      const categoryFactors = this.world.getCategoryFactors();
      command = command.initBribeAllocationCommand(this.world, categoryFactors);
      this.world.issueCommand(command);
      const delayPtr = new CPtr();   // stack-local CPtrs
      const gameTimePtr = new CPtr();
      const wakeTimePtr = new CPtr();
      const baseInterval = getBaseTimeInterval();           // returns 0x3c
      const period = Math.imul(baseInterval, 0x1e);
      const delayRef = delayPtr.setValue(period);
      const delay = delayRef.value;
      const gameTime = this.world.copyGameTimeTo(gameTimePtr);
      const wakeTime = addGameTime(gameTime.value, delay);
      const wakeTimeRef = wakeTimePtr.setValue(wakeTime);
      this.world.scheduleEvent(this, 0x65, wakeTimeRef.value);
      return 1;
    }

    // Original: sub_4383e0 at 0x4383e0
    /** Constructor (CLocalPlayer). */
    initLocalPlayer(cash: number, world: CWorld, index: number): any {
      // CPlayer ctor
      this.initPlayer(cash, world, index);
      setClass(this, CLocalPlayer);
      this.auxFlag = 1;
      return this;
    }
}
