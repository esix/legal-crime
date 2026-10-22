// CCommandEx_48da88 — vtable 0x48da88, base CCommandEx 0x480bac, size 0x78 (ControlsCommands.md §3.11).
// Not created by the factory. +0x5c source object (character), +0x60 CCop2 created in Execute(1),
// +0x64 nearest map object (slot +0x90), +0x68 ctor arg, +0x6c flag, +0x70 state word (0xa/0xb/0xc), +0x74 timestamp.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32 } from "../runtime/image.js";
import { lo16s, localRef, ule } from "../runtime/mem.js";
import { fcomSW, fromDouble, fromInt32, toFloat32 } from "../runtime/x87.js";
import { CCommandEx, CCop2, CPtr, randomBelow, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { playGameSound, postGameMessage, readTickCount, stopGameSound } from "./free_407e51.js";
import { getBaseTimeInterval } from "./free_40f126.js";
// </imports>

// vtable 0x48da88
export class CCommandEx_48da88 extends CCommandEx {
    // Original: sub_446123 at 0x446123
    // vtable slot +0x90; fastcall (ecx = this), plain ret (0x446164). Iterates the world's objects of kind 0xd and
    // returns the one with the smallest +0x2c->vt[+0x100] distance below 10000.0 (0 if none).
    /** Returns the police station (world list 0xd) nearest the target, within 10000. */
    findNearestPoliceStation(): any {
      let nearest: any = 0;
      let bestDist: any = toFloat32(fromDouble(ro_f32(0x48d920)));
      // [ebp-0x4]: float local written by the callee (slot +0x100 = sub_4387f6: `fstp dword [eax]` with
      // Its stack garbage is never observed: +0x2c is the cell object returned by sub_43ba34 (0x4460f8..0x446101 /
      // 0x446360 / 0x446489, a world object looked up through sub_43ab00 + world vt+0x4) or the ctor's object +0x5c
      // (0x4462f8; the attacking character from 0x423222 / 0x42c698), i.e. a CMapObject descendant, and every CMapObject-derived
      // vtable in _vtables.json has sub_4387f6 at +0x100, which stores [s0] unconditionally (0x438865..0x438868)
      // before 0x44617a reads it.
      const distRef = localRef(0);
      let dist: any = 0;                          // [ebp-0xc] float32 local
      const stations = this.world.getCategoryList(0xd);
      // its 2 args are the slots pushed at 0x44613e (4) and
      // 0x44613d (0) that survive sub_43aef0 (_abi.md §8 stack-sharing, proven)
      let station: any = stations.seek(4, 0);
      if (station === 0) {
        return nearest;
      }
      do {
        // pointer to the +0x2c field
        const distPtr = this.destination.getDistanceTo(distRef, station);
        const st0 = fromDouble(distPtr.get());    // float32 value, exact; §12a
        dist = toFloat32(st0);
        const sw = fcomSW(st0, fromDouble(bestDist));
        // CF = C0 clear; PF = C2 set: unordered
        if (!((sw & 0x100) === 0) && !((sw & 0x400) !== 0)) {
          bestDist = toFloat32(fromDouble(dist));
          nearest = station;
        }
        station = stations.seek(5, 0);
      } while (station !== 0);
      return nearest;
    }

    // Original: sub_4461a4 at 0x4461a4
    // vtable slot +0x2c (Execute(int16 event)); thiscall (this, event), ret 4 (0x446244 / 0x4462a0 / 0x4462b1).
    onTimerEvent(eventCode: any): any {
      const distRef = localRef(0);              // [ebp-0xc] float local written by the callee (sub_4387f6) before it is read
      // only si is loaded; the upper half of esi is the caller's.
      // The event is pushed again below (`push esi` @0x446236 / @0x4462a3); sub_4279e7 reads only
      // `word [ebp+8]` (0x4279f2), so the int16 value is passed.
      const evt = lo16s(eventCode);
      if (evt === 1) {
        const station = this.findNearestPoliceStation();
        this.policeStation = station;
        const spawnCell = this.world.findFreeUnrestrictedRoadCellNearObject(station);
        let car: any = new CCop2().initCop2(this.world, spawnCell);
        this.policeCar = car;
        this.world.registerObject(car);
        this.policeCar.setMinimapFlash(1);
        // cdecl; add esp, 8 @0x446233
        playGameSound(0x8, 0x1);
        this.actor = this.policeCar;
        return super.onTimerEvent(evt);
      }
      if (evt !== 0x3ea) {
        return 1;
      }
      if (this.arrestPhase === 0xb) {
        const distPtr = this.policeCar.getDistanceTo(distRef, this.suspect);
        const st1 = fromDouble(distPtr.get());  // float32 value, exact; §12a
        const st0 = fromInt32(1);
        // compare ST0 = 1.0 with ST1 = value, pop both
        const sw = fcomSW(st0, st1);
        let doStop: any = false;
        if ((sw & 0x100) === 0) {             // CF = C0 clear: value <= 1.0
          doStop = true;
        } else {
          const now = this.world.getGameTimeValue();
          const deadline = (Math.imul(getBaseTimeInterval(), 0xc) + this.phaseStartTime) | 0;
          if (!ule(now, deadline)) {
            doStop = true;
          }
        }
        if (doStop) {
          this.finishCommand();
          return 1;
        }
      }
      return super.onTimerEvent(evt);
    }

    // Original: sub_4462b4 at 0x4462b4
    // vtable slot +0x88; fastcall (ecx = this), plain ret (0x4465fb). State machine on +0x70: 0xa → approach,
    // 0xb → arrival / transfer of the source object to the CCop2, else → finish (cleanup of the CCop2).
    finishCommand(): any {
      const distRef = localRef(0);             // [ebp-0x38] float local written by the callee (sub_4387f6) before it is read
      const gameTimeBuf = new CPtr();    // [ebp-0x34] stack CPtr (decision X2 / X3)
      const wakeBuf = new CPtr();    // [ebp-0x30] stack CPtr
      const gameTimeBuf2 = new CPtr();    // [ebp-0x2c] stack CPtr
      const wakeBuf2 = new CPtr();    // [ebp-0x28] stack CPtr
      const distRef2 = localRef(0);             // [ebp-0x24] float local written by the callee (sub_4387f6) before it is read
      const gameTimeBuf3 = new CPtr();    // [ebp-0x20] stack CPtr
      const wakeBuf3 = new CPtr();    // [ebp-0x1c] stack CPtr
      this.resetPositionHistory();
      if (this.arrestPhase === 0xa) {
        const distPtr = this.policeCar.getDistanceTo(distRef, this.suspect);
        const st0 = fromDouble(distPtr.get());  // float32 value, exact; §12a
        const sw = fcomSW(st0, fromDouble(ro_f32(0x48d924)));
        // CF and ZF clear: value > 5.0
        if ((sw & 0x4100) === 0 || (sw & 0x400) !== 0) {
          stopGameSound(0x8);                    // its slot is removed by add esp, 4 @0x446393
          this.arrestPhase = 0xc;
          this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(this.policeStation);
          const gameTime2 = this.world.copyGameTimeTo(gameTimeBuf2);
          const timeVal2 = gameTime2.getValue();
          const wake2 = wakeBuf2.setValue(timeVal2);
          return this.world.scheduleEvent(this, 0x3ea, wake2.field_0x0);
        }
        this.arrestPhase = 0xb;
        this.destination = this.suspect;
        this.phaseStartTime = this.world.getGameTimeValue() | 0;
        const gameTime = this.world.copyGameTimeTo(gameTimeBuf);
        const timeVal = gameTime.getValue();
        const wake = wakeBuf.setValue(timeVal);
        return this.world.scheduleEvent(this, 0x3ea, wake.field_0x0);
      }
      if (this.arrestPhase === 0xb) {
        stopGameSound(0x8);
        const distPtr2 = this.policeCar.getDistanceTo(distRef2, this.suspect);
        const st1 = fromDouble(distPtr2.get());  // float32 value, exact; §12a
        const st0b = fromInt32(1);
        // compare ST0 = 1.0 with ST1 = value, pop both
        const sw2 = fcomSW(st0b, st1);
        if ((sw2 & 0x100) === 0) {            // CF = C0: 1.0 < value, or unordered
          const suspectOwner = this.suspect.getOwner();
          const localPlayer = this.world.getLocalPlayer();
          if (suspectOwner === localPlayer) {
            let tick: any = readTickCount();
            let sign: any = tick >> 31;
            tick = (tick ^ sign) & 0x1;
            sign = (sign + tick) | 0;
            if (sign !== 0) {
              playGameSound(0x1b, 0);
            } else {
              playGameSound(0x1c, 0);
            }
          }
          const captive = this.suspect;
          // call [vt+0x12c] (GetHost; CCharacter sub_424120 takes no stack argument,
          // `ret` @0x424130); 0x446429: mov esi, eax
          const host = captive.getHostObject();
          // its argument is the slot pushed at
          // 0x44641b (edx = the +0x5c object), which survives the GetHost call (stack sharing, §7a)
          host.removeOccupant(captive);
          this.suspect.setHostObject(this.policeCar);
          if (this.suspect.getCurrentCommand()) {
            const cmd = this.suspect.getCurrentCommand();
            cmd.cancelCommand();
          }
          this.hasSuspectAboard = 1;
        }
        this.arrestPhase = 0xc;
        this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(this.policeStation);
        const gameTime3 = this.world.copyGameTimeTo(gameTimeBuf3);
        const timeVal3 = gameTime3.getValue();
        const wake3 = wakeBuf3.setValue(timeVal3);
        return this.world.scheduleEvent(this, 0x3ea, wake3.field_0x0);
      }
      if (this.hasSuspectAboard !== 0) {
        let doArrest: any = 1;
        const owner = this.suspect.getOwner();
        if (owner && this.bypassFavours === 0) {
          if (owner.hasFavoursFor(0x29)) {
            owner.spendFavoursFor(0x29);
            // not read, _abi.json
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x46)) {
              doArrest = 0;
            }
          } else if (owner.hasFavoursFor(0x27)) {
            owner.spendFavoursFor(0x27);
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x32)) {
              doArrest = 0;
            }
          } else if (owner.hasFavoursFor(0x24)) {
            owner.spendFavoursFor(0x24);
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x1e)) {
              doArrest = 0;
            }
          }
        }
        if ((doArrest & 0xffff) !== 0) {
          this.suspect.arrest();
        } else {
          const carHost = this.policeCar.getHostObject();
          this.suspect.setHostObject(carHost);
          const s_5c = this.suspect;
          // call [vt+0x12c] (GetHost; CCop2 sub_424120 takes no
          // stack argument, `ret` @0x424130); 0x446582: mov edi, eax
          const carHost2 = this.policeCar.getHostObject();
          // its argument is the slot pushed at
          // 0x446573, which survives the GetHost call (stack sharing, §7a)
          carHost2.addOccupant(s_5c);
          const carPos = this.policeCar.getPosition();
          this.suspect.setCellPosition(carPos);
          if (this.world.getLocalPlayer() === owner) {
            const msg = G.data_4a0cc0.getString(0x1c, 1);
            // kept for sub_408a70, survives the next call: _abi.md §8 stack-sharing, proven
            const pos = this.suspect.getPosition();
            postGameMessage(0, pos, msg);
          }
        }
      }
      super.finishCommand();
      this.world.unregisterObject(this.policeCar);
      return this.world.addToCategoryList(this.policeCar, 0xf);
    }

    // Original: sub_4466d0 at 0x4466d0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x21;
    }

    // Original: sub_4466e0 at 0x4466e0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x446710).
    destroyCommand(flags: any): any {
      if (this) {
        setClass(this, CCommandEx_48da88);
        setClass(this, CCommandEx);               // CCommandEx, inlined
        this.destructCommand();                      // CCommand dtor
        if (flags & 0x1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_4460c5 at 0x4460c5
    // ctor; thiscall (this, world, obj, a3), ret 0xc (0x446120).
    /** Constructor (CCommandEx_48da88). */
    initCommandEx48da88(world: any, obj: any, a3: any): any {
      this.initCommandEx(world);                   // CCommandEx ctor, ret 4
      setClass(this, CCommandEx_48da88);
      let cell: any = obj.getPosition();
      cell = world.getCellObjectId(cell);
      cell = world.getObjectById(cell);
      this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(cell);
      this.arrestPhase = 0xa;
      this.suspect = obj;
      this.bypassFavours = a3 | 0;
      this.hasSuspectAboard = 0;
      return this;
    }
}
