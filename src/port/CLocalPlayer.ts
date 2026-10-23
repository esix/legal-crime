// CLocalPlayer — vtable 0x488f5c, base CPlayer, size 0x1d4 (Players.md §2 "CLocalPlayer").
// <imports>
import { int16, urem32 } from "../runtime/mem.js";
import { CBribeAllocationCommand, CPlayer, CPtr, setClass } from "./classes.ts";
import { addGameTime } from "./free_402d20.js";
import { getBaseTimeInterval } from "./free_40f126.js";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x488f5c
export class CLocalPlayer extends CPlayer {
    // Original: sub_438410 at 0x438410
    // vtable slot +0x80; ret 0xc (0x438434): 3 stack slots. ecx is never read (Players.md §2), but as a
    // vtable-slot target it takes ecx first (§7a Q1; _abi.json vslot_ecx_added): arg1 = ecx (unused),
    // s0 = [ebp+8] (unused), s1 = [ebp+0xc] (read as int16), s2 = [ebp+0x10] (object).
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
    // vtable slot +0x24; fastcall (this), plain ret (0x438488).
    onAddedToWorld() {
      const gameTimePtr = new CPtr();   // [ebp-0x8] stack CPtr (decision X2 / X3)
      const wakeTimePtr = new CPtr();   // [ebp-0x4] stack CPtr (decision X2 / X3)
      const gameTime = this.world.copyGameTimeTo(gameTimePtr);
      const now = gameTime.getValue();
      // pushes the object's own pointer value
      // UNVERIFIED (Players.md Q7): the dividend is (uint32)this, the heap address of the object.
      // JS objects have no address; 0 is used as a stand-in, so the remainder below is always 0.
      const thisAddr = 0;
      const baseInterval = getBaseTimeInterval();           // does not read ecx; returns 0x3c
      const period = Math.imul(baseInterval, 0x1e);
      const phase = urem32(thisAddr, period, 0x438462);
      const wakeTime = (now + phase) | 0;
      const wakeTimeRef = wakeTimePtr.setValue(wakeTime);
      this.world.scheduleEvent(this, 0x65, wakeTimeRef.value);
      return super.onAddedToWorld();              // its eax is returned
    }

    // Original: sub_438490 at 0x438490
    // vtable slot +0x2c; thiscall (this, s0), ret 4 (0x438529 / 0x43853b). s0 is compared as a word.
    onTimerEvent(eventCode: number) {
      if (int16(eventCode) !== 0x65) {
        // eax is not reloaded afterwards, so sub_430a58's result is returned (PseudoC's `return 1` is wrong).
        return super.onTimerEvent(eventCode);
      }
      let command = new CBribeAllocationCommand();
      const categoryFactors = this.world.getCategoryFactors();
      command = command.initBribeAllocationCommand(this.world, categoryFactors);
      // only, Players.md §1 "&+0x8"); ecx = [ecx]; call sub_43b297
      this.world.issueCommand(command);
      const delayPtr = new CPtr();   // [ebp-0xc] stack CPtr (decision X2 / X3)
      const gameTimePtr = new CPtr();  // [ebp-0x10] stack CPtr (decision X2 / X3)
      const wakeTimePtr = new CPtr();   // [ebp-0x8] stack CPtr (decision X2 / X3)
      const baseInterval = getBaseTimeInterval();           // does not read ecx; returns 0x3c
      const period = Math.imul(baseInterval, 0x1e);
      const delayRef = delayPtr.setValue(period);
      const delay = delayRef.value;           // becomes sub_402d20's 2nd slot
      const gameTime = this.world.copyGameTimeTo(gameTimePtr);
      const wakeTime = addGameTime(gameTime.value, delay);
      const wakeTimeRef = wakeTimePtr.setValue(wakeTime);
      this.world.scheduleEvent(this, 0x65, wakeTimeRef.value);
      return 1;
    }

    // Original: sub_4383e0 at 0x4383e0
    // ctor: thiscall (this, s0, s1, s2), ret 0xc (0x438407).
    /** Constructor (CLocalPlayer). */
    initLocalPlayer(cash: number, world: CWorld, index: number): any {
      // CPlayer ctor
      this.initPlayer(cash, world, index);
      setClass(this, CLocalPlayer);
      this.auxFlag = 1;
      return this;
    }
}
