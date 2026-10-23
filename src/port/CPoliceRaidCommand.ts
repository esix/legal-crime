// CPoliceRaidCommand — vtable 0x4859d0, base CMovementCommand 0x480bac, size 0x6c, factory id 0x21
// (ControlsCommands.md §3.10 / §3.1.1). Own fields: +0x5c ptr (CPoliceCar built in Execute(1)), +0x60 ptr,
// +0x64 ptr (original destination), +0x68 int16 state. Heap buffers (sub_445ca4): +0x18 int16[1] = target id,
// +0x1c int32[1] = a3.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32 } from "../runtime/image.js";
import { localRef, ult } from "../runtime/mem.js";
import { fcomSW, fromDouble, toFloat32 } from "../runtime/x87.js";
import { CCommand, CMovementCommand, CPoliceCar, CPtr, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { playGameSound, postGameMessage, stopGameSound } from "./free_407e51.js";
import { getBaseTimeInterval } from "./free_40f126.js";
import { getBusinessValueTier } from "./free_41bf1c.js";
// </imports>

// vtable 0x4859d0
export class CPoliceRaidCommand extends CMovementCommand {
    // Original: sub_4304d0 at 0x4304d0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId() {
      return 0x21;
    }

    // Original: sub_4304e0 at 0x4304e0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x430510).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CPoliceRaidCommand);
        setClass(this, CMovementCommand);               // CMovementCommand dtor inlined
        this.destructCommand();                      // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_445cf1 at 0x445cf1
    // vtable slot +0x90; fastcall (ecx = this), plain ret (0x445d32). Returns the object of world list 0xd
    // with the smallest +0x64->vt[+0x100] distance (strictly below 10000.0f), or 0.
    /** Returns the police station (world list 0xd) nearest the actor, within 10000. */
    findNearestPoliceStation() {
      let best = 0;
      let bestDist = toFloat32(fromDouble(ro_f32(0x48d920)));
      // [ebp-4]: float local written by the callee before it is read (slot +0x100 = sub_4387f6 / sub_432608:
      // returns the out pointer it stored through).
      const distBuf = localRef(0);
      // the 4 and 0 stay on the stack for the iterator call below, _abi.md §8: sub_445cf1 0x445d21)
      const list = this.world.getCategoryList(0xd);
      let station = list.seek(4, 0);
      if (station === 0) {
        return best;
      }
      // re-read through [edi] each iteration
      do {
        const distPtr = this.raidTarget.getDistanceTo(distBuf, station);
        const st0 = fromDouble(distPtr.get());  // float32 value, exact; §12a
        const dist = toFloat32(st0);
        const sw = fcomSW(st0, fromDouble(bestDist));
        // CF = C0 clear; PF = C2 set: unordered
        if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
          bestDist = toFloat32(fromDouble(dist));
          best = station;
        }
        station = list.seek(5, 0);
      } while (station !== 0);
      return best;
    }

    // Original: sub_445d72 at 0x445d72
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x445f5c / 0x445fb0 / 0x445fbe / 0x445fcf).
    // `push edi` before each sub_4279e7 call pushes edi whose low word is [ebp+8] (0x445d7d: mov di, word [ebp+8]) and
    // whose high word is the caller's edi; sub_4279e7 reads only `word [ebp+8]` (0x4279f2), so arg2 is passed.
    onTimerEvent(eventCode: any) {
      const nowPtr = new CPtr();    // [ebp-0x1c] stack CPtr (decision X2 / X3)
      const wakePtr = new CPtr();    // [ebp-0x18] stack CPtr (decision X2 / X3)
      const code = (eventCode << 16) >> 16;
      if (code === 1) {
        // int16 element, argument-widening read
        const target = this.world.getObjectById(this.targetIds[0]);
        this.destination = target;
        if (!target) {
          return 1;
        }
        if (!target.isAlive()) {
          return 1;
        }
        if (this.params[0] !== 0) {
          const district = this.destination.getDistrictClass();
          const bizType = this.destination.getBusinessType();
          const tier = getBusinessValueTier(bizType);
          const player = this.getIssuingPlayer();
          if (!player) {
            return 1;
          }
          const isLowDistrict = ult(district, 1) ? 1 : 0;
          if (isLowDistrict !== 0) {                  // ZF from neg ecx
            if (tier === 0) {
              if (!player.spendFavoursFor(0x26)) {
                return 1;
              }
            }
          }
          if (isLowDistrict !== 0) {
            if (tier === 1) {
              if (!player.spendFavoursFor(0x2b)) {
                return 1;
              }
            }
          }
          if (isLowDistrict !== 0) {
            if (tier === 2) {
              if (!player.spendFavoursFor(0x2f)) {
                return 1;
              }
            }
          }
          if (district === 1) {
            if (tier === 0) {
              if (!player.spendFavoursFor(0x32)) {
                return 1;
              }
            }
          }
          if (district === 1) {
            if (tier === 1) {
              if (!player.spendFavoursFor(0x35)) {
                return 1;
              }
            }
          }
        }
        if (this.params[0] !== 0) {
          playGameSound(0x1d, 0);
        }
        const business = this.destination;
        this.raidTarget = business;
        this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(business);
        this.raidPhase = 1;
        const station = this.findNearestPoliceStation();
        this.policeStation = station;
        const spawnCell = this.world.findFreeUnrestrictedRoadCellNearObject(station);
        let car = new CPoliceCar().initPoliceCar(this.world, spawnCell);
        this.policeCar = car;
        this.world.registerObject(car);
        this.policeCar.setMinimapFlash(1);
        playGameSound(8, 1);                     // add esp, 8 @0x445f4b
        this.actor = this.policeCar;
        return super.onTimerEvent(eventCode);
      }
      if (code === 0x3ea) {
        return super.onTimerEvent(eventCode);
      }
      if (code === 3) {
        stopGameSound(8);
        const owner = this.raidTarget.getOwner();
        const localPlayer = this.world.getLocalPlayer();
        if (owner === localPlayer) {
          // its 2 slots are released by `add esp, 0x14` @0x44601c
          playGameSound(0x1a, 0);
          const msg = G.data_4a0cc0.getString(0x1c, 0);
          const pos = this.raidTarget.getPosition();
          // 3 slots of this call + the 2 of sub_408a92
          postGameMessage(1, pos, msg);
        }
        const now = this.world.copyGameTimeTo(nowPtr).getValue();
        const interval = getBaseTimeInterval();
        const delay = Math.imul(interval, 0xf);
        const wakeTime = (now + delay) | 0;
        const wake = wakePtr.setValue(wakeTime).field_0x0;
        this.world.scheduleEvent(this, 4, wake);
        return 1;
      }
      if (code !== 4) {
        return 1;
      }
      this.raidTarget.rerollBusinessType();
      this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(this.policeStation);
      this.raidPhase = 3;
      this.policeCar.setMinimapFlash(0);
      return super.onTimerEvent(eventCode);
    }

    // Original: sub_446060 at 0x446060
    // vtable slot +0x88; fastcall (ecx = this), plain ret (0x4460c4).
    finishCommand() {
      const nowPtr = new CPtr();     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const wakePtr = new CPtr();     // [ebp-0x4] stack CPtr (decision X2 / X3)
      if (this.raidPhase === 1) {
        this.raidPhase = 2;
        const now = this.world.copyGameTimeTo(nowPtr).getValue();
        const wake = wakePtr.setValue(now).field_0x0;
        return this.world.scheduleEvent(this, 3, wake);
      }
      super.finishCommand();
      this.world.unregisterObject(this.policeCar);
      return this.world.addToCategoryList(this.policeCar, 0xf);
    }

    // Original: sub_4303d0 at 0x4303d0
    // factory default ctor (fastcall, ecx = this), plain ret (0x4303e7).
    /** Default constructor (CPoliceRaidCommand). */
    initPoliceRaidCommandDefault(): any {
      this.initMovementCommandDefault();                        // CMovementCommand default ctor
      setClass(this, CPoliceRaidCommand);
      return this;
    }

    // Original: sub_445ca4 at 0x445ca4
    // ctor: thiscall (this, world, target, a3), ret 0xc (0x445cee).
    /** Constructor (CPoliceRaidCommand). */
    initPoliceRaidCommand(world: any, target: any, a3: any): any {
      this.initMovementCommand(world);                  // CMovementCommand ctor, ret 4
      setClass(this, CPoliceRaidCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);               // AllocBuffers n14=0, n18=1, n1c=1
      this.destination = target;
      this.raidPhase = 1;
      const id = target.getObjectId();        // id, returns ax
      this.targetIds[0] = (id << 16) >> 16;
      this.params[0] = a3 | 0;
      return this;
    }
}

