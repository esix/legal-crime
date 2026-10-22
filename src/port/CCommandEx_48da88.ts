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
      let nearest: any = 0;                         // 0x44612f..0x446131: xor ecx, ecx; mov [ebp-0x10], ecx
      // 0x446134..0x44613a: fld dword [0x48d920] (read-only float32 10000.0); fstp dword [ebp-0x8]
      let bestDist: any = toFloat32(fromDouble(ro_f32(0x48d920)));
      // [ebp-0x4]: float local written by the callee (slot +0x100 = sub_4387f6: `fstp dword [eax]` with
      // eax = [ebp+8] @0x438865..0x438868, returns that pointer).
      // Its stack garbage is never observed: +0x2c is the cell object returned by sub_43ba34 (0x4460f8..0x446101 /
      // 0x446360 / 0x446489, a world object looked up through sub_43ab00 + world vt+0x4) or the ctor's object +0x5c
      // (0x4462f8; the attacking character from 0x423222 / 0x42c698), i.e. a CMapObject descendant, and every CMapObject-derived
      // vtable in _vtables.json has sub_4387f6 at +0x100, which stores [s0] unconditionally (0x438865..0x438868)
      // before 0x44617a reads it.
      const distRef = localRef(0);
      let dist: any = 0;                          // [ebp-0xc] float32 local
      // 0x44613d..0x446148: push ecx (0); push 4; push 0xd; ecx = [this+8] (world); call sub_43aef0 (ret 4)
      const stations = this.world.getCategoryList(0xd);   // 0x44614d: mov esi, eax
      // 0x44614f..0x446153: ecx = esi; call [vt+0x0] — its 2 args are the slots pushed at 0x44613e (4) and
      // 0x44613d (0) that survive sub_43aef0 (_abi.md §8 stack-sharing, proven)
      let station: any = stations.seek(4, 0);   // 0x446155: mov ebx, eax
      if (station === 0) {                        // 0x446157..0x446159: test ebx, ebx; jne 0x446165
        return nearest;                        // 0x44615b: eax = [ebp-0x10]
      }
      do {
        // 0x446165..0x446168: edi = [ebp-0x14] + 0x2c (pointer to the +0x2c field)
        // 0x44616b..0x446174: push ebx; lea ecx,[ebp-4]; push ecx; ecx = [edi]; call [vt+0x100]
        const distPtr = this.destination.getDistanceTo(distRef, station);
        const st0 = fromDouble(distPtr.get());    // 0x44617a: fld dword [eax] (float32 value, exact; §12a)
        dist = toFloat32(st0);               // 0x44617c: fst dword [ebp-0xc]
        // 0x44617f..0x446184: fcomp dword [ebp-0x8]; fnstsw ax; sahf
        const sw = fcomSW(st0, fromDouble(bestDist));
        // 0x446185: jae 0x446192 (CF = C0 clear); 0x446187: jp 0x446192 (PF = C2 set: unordered)
        if (!((sw & 0x100) === 0) && !((sw & 0x400) !== 0)) {
          bestDist = toFloat32(fromDouble(dist));   // 0x446189..0x44618c: fld dword [ebp-0xc]; fstp dword [ebp-0x8]
          nearest = station;                       // 0x44618f: mov [ebp-0x10], ebx
        }
        // 0x446192..0x44619a: push 0; push 5; ecx = esi; call [vt+0x0] (next)
        station = stations.seek(5, 0);     // 0x44619c: mov ebx, eax
      } while (station !== 0);                    // 0x44619e..0x4461a0: test ebx, ebx; jne 0x44616b
      return nearest;                          // 0x4461a2: jmp 0x44615b (eax = [ebp-0x10])
    }

    // Original: sub_4461a4 at 0x4461a4
    // vtable slot +0x2c (Execute(int16 event)); thiscall (this, event), ret 4 (0x446244 / 0x4462a0 / 0x4462b1).
    onTimerEvent(eventCode: any): any {
      const distRef = localRef(0);              // [ebp-0xc] float local written by the callee (sub_4387f6) before it is read
      // 0x4461af: mov si, word [ebp+8] — only si is loaded; the upper half of esi is the caller's.
      // The event is pushed again below (`push esi` @0x446236 / @0x4462a3); sub_4279e7 reads only
      // `word [ebp+8]` (0x4279f2), so the int16 value is passed.
      const evt = lo16s(eventCode);
      if (evt === 1) {                         // 0x4461b3..0x4461bb: ecx = 1; cmp si, cx; jne 0x446247
        // 0x4461c1..0x4461cb: ecx = ebx; call [vt+0x90]; mov [ebx+0x64], eax
        const station = this.findNearestPoliceStation();
        this.policeStation = station;
        // 0x4461ce..0x4461d7: push eax; lea ecx,[ebx+8]; [ebp-8] = ecx; ecx = [ecx] (world); call sub_43ba34 (ret 4)
        const spawnCell = this.world.findFreeUnrestrictedRoadCellNearObject(station);   // 0x4461dc: mov [ebp-0x10], eax
        let car: any = new CCop2().initCop2(this.world, spawnCell);           // 0x4461df..0x4461e6: push 0x44; call operator new; add esp, 4
        this.policeCar = car;                 // 0x446200..0x446203: lea ecx,[ebx+0x60]; mov [ecx], edi
        // 0x446205..0x44620e: push edi; edx = [ebp-8]; [ebp-4] = &this->+0x60; ecx = [edx] (world); call sub_43a990 (ret 4)
        this.world.registerObject(car);
        // 0x446213..0x44621c: push 1; ecx = [[ebp-4]] (= [ebx+0x60]); call [vt+0x15c]
        this.policeCar.setMinimapFlash(1);
        // 0x446222..0x446226: push 1; push 8; call sub_408a92 (cdecl; add esp, 8 @0x446233)
        playGameSound(0x8, 0x1);
        this.actor = this.policeCar;      // 0x44622b..0x446230: ecx = [[ebp-4]]; mov [ebx+0x28], ecx
        // 0x446236..0x446239: push esi; ecx = ebx; call sub_4279e7 (ret 4); eax = its result
        return super.onTimerEvent(evt);
      }
      if (evt !== 0x3ea) {                     // 0x446247..0x44624c: cmp si, 0x3ea; jne 0x446295
        return 1;                             // 0x446295: mov eax, 1
      }
      if (this.arrestPhase === 0xb) {           // 0x44624e..0x446253: cmp word [ebx+0x70], 0xb; jne 0x4462a3
        // 0x446255..0x446261: push [ebx+0x5c]; lea ecx,[ebp-0xc]; push ecx; ecx = [ebx+0x60]; call [vt+0x100]
        const distPtr = this.policeCar.getDistanceTo(distRef, this.suspect);
        const st1 = fromDouble(distPtr.get());  // 0x446267: fld dword [eax] (float32 value, exact; §12a)
        const st0 = fromInt32(1);             // 0x446269: fld1
        // 0x44626b..0x44626f: fcompp (compare ST0 = 1.0 with ST1 = value, pop both); fnstsw ax; sahf
        const sw = fcomSW(st0, st1);
        let doStop: any = false;
        if ((sw & 0x100) === 0) {             // 0x446270: jae 0x44628b (CF = C0 clear: value <= 1.0)
          doStop = true;
        } else {
          // 0x446272..0x446275: ecx = [ebx+8]; call sub_43c170; 0x44627a: push eax
          const now = this.world.getGameTimeValue();
          // 0x44627b..0x446283: call sub_416790; imul ecx, eax, 0xc; add ecx, [ebx+0x74]
          const deadline = (Math.imul(getBaseTimeInterval(), 0xc) + this.phaseStartTime) | 0;
          // 0x446286..0x446289: pop eax; cmp eax, ecx; jbe 0x4462a3 (unsigned)
          if (!ule(now, deadline)) {
            doStop = true;
          }
        }
        if (doStop) {
          this.finishCommand();              // 0x44628b..0x44628f: ecx = ebx; call [vt+0x88]
          return 1;                           // 0x446295: mov eax, 1
        }
      }
      // 0x4462a3..0x4462a6: push esi; ecx = ebx; call sub_4279e7 (ret 4); eax = its result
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
      this.resetPositionHistory();                        // 0x4462bf..0x4462c1: ecx = ebx; call sub_427910
      if (this.arrestPhase === 0xa) {           // 0x4462c6..0x4462cb: cmp word [ebx+0x70], 0xa; jne 0x44639b
        // 0x4462d1..0x4462dd: push [ebx+0x5c]; lea eax,[ebp-0x38]; push eax; ecx = [ebx+0x60]; call [vt+0x100]
        const distPtr = this.policeCar.getDistanceTo(distRef, this.suspect);
        const st0 = fromDouble(distPtr.get());  // 0x4462e3: fld dword [eax] (float32 value, exact; §12a)
        // 0x4462e5..0x4462ed: fcomp dword [0x48d924] (read-only float32 5.0); fnstsw ax; sahf
        const sw = fcomSW(st0, fromDouble(ro_f32(0x48d924)));
        // 0x4462ee: ja 0x446343 (CF and ZF clear: value > 5.0); 0x4462f0: jp 0x446343 (unordered)
        if ((sw & 0x4100) === 0 || (sw & 0x400) !== 0) {
          stopGameSound(0x8);                    // 0x446343..0x446345: push 8; call sub_408ab3 (its slot is removed by add esp, 4 @0x446393)
          this.arrestPhase = 0xc;               // 0x44634a: mov word [ebx+0x70], 0xc
          // 0x446350..0x44635b: push [ebx+0x64]; lea eax,[ebx+8]; ecx = [eax] (world); [ebp-0x14] = eax; call sub_43ba34 (ret 4)
          this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(this.policeStation);   // 0x446360: mov [ebx+0x2c], eax
          // 0x446363..0x44636c: lea eax,[ebp-0x2c]; push eax; ecx = [[ebp-0x14]]; call sub_43c150 (ret 4)
          const gameTime2 = this.world.copyGameTimeTo(gameTimeBuf2);
          const timeVal2 = gameTime2.getValue();    // 0x446371..0x446373: mov ecx, eax; call sub_403430
          // 0x446378..0x44637c: push eax; lea ecx,[ebp-0x28]; call sub_402cb0 (ret 4)
          const wake2 = wakeBuf2.setValue(timeVal2);
          // 0x446381..0x44638e: push dword [eax]; push 0x3ea; push ebx; ecx = [[ebp-0x14]]; call sub_43af10 (ret 0xc)
          // 0x446393: add esp, 4; jmp 0x4465f5 — eax = sub_43af10's result
          return this.world.scheduleEvent(this, 0x3ea, wake2.field_0x0);
        }
        this.arrestPhase = 0xb;                 // 0x4462f2: mov word [ebx+0x70], 0xb
        this.destination = this.suspect;      // 0x4462f8..0x4462fb: eax = [ebx+0x5c]; mov [ebx+0x2c], eax
        // 0x4462fe..0x44630b: lea eax,[ebx+8]; ecx = [eax]; [ebp-0x18] = eax; call sub_43c170; mov [ebx+0x74], eax
        this.phaseStartTime = this.world.getGameTimeValue() | 0;
        // 0x44630e..0x446317: lea eax,[ebp-0x34]; push eax; ecx = [[ebp-0x18]]; call sub_43c150 (ret 4)
        const gameTime = this.world.copyGameTimeTo(gameTimeBuf);
        const timeVal = gameTime.getValue();      // 0x44631c..0x44631e: mov ecx, eax; call sub_403430
        // 0x446323..0x446327: push eax; lea ecx,[ebp-0x30]; call sub_402cb0 (ret 4)
        const wake = wakeBuf.setValue(timeVal);
        // 0x44632c..0x446339: push dword [eax]; push 0x3ea; push ebx; ecx = [[ebp-0x18]]; call sub_43af10 (ret 0xc)
        // 0x44633e: jmp 0x4465f5 — eax = sub_43af10's result
        return this.world.scheduleEvent(this, 0x3ea, wake.field_0x0);
      }
      if (this.arrestPhase === 0xb) {           // 0x44639b..0x4463a0: cmp word [ebx+0x70], 0xb; jne 0x4464c1
        stopGameSound(0x8);                      // 0x4463a6..0x4463ad: push 8; call sub_408ab3; add esp, 4
        // 0x4463b0..0x4463bc: push [ebx+0x5c]; lea eax,[ebp-0x24]; push eax; ecx = [ebx+0x60]; call [vt+0x100]
        const distPtr2 = this.policeCar.getDistanceTo(distRef2, this.suspect);
        const st1 = fromDouble(distPtr2.get());  // 0x4463c2: fld dword [eax] (float32 value, exact; §12a)
        const st0b = fromInt32(1);            // 0x4463c4: fld1
        // 0x4463c6..0x4463ca: fcompp (compare ST0 = 1.0 with ST1 = value, pop both); fnstsw ax; sahf
        const sw2 = fcomSW(st0b, st1);
        if ((sw2 & 0x100) === 0) {            // 0x4463cb: jb 0x446473 (CF = C0: 1.0 < value, or unordered)
          // 0x4463d1..0x4463d9: ecx = [ebx+0x5c]; call [vt+0x78] (owning player); push eax
          const suspectOwner = this.suspect.getOwner();
          // 0x4463da..0x4463e7: ecx = [ebx+8]; call sub_43c184 (local player); mov ecx, eax; pop eax; cmp eax, ecx; jne 0x446416
          const localPlayer = this.world.getLocalPlayer();
          if (suspectOwner === localPlayer) {
            let tick: any = readTickCount();        // 0x4463e9: call sub_408b87
            let sign: any = tick >> 31;           // 0x4463ee: cdq
            tick = (tick ^ sign) & 0x1;    // 0x4463ef..0x4463f1: xor eax, edx; and eax, 1
            sign = (sign + tick) | 0;         // 0x4463f6: add edx, eax
            if (sign !== 0) {                  // 0x4463f8..0x4463fa: test edx, edx; je 0x44640a
              playGameSound(0x1b, 0);            // 0x4463fc..0x446405: push 0; push 0x1b; call sub_408a92; add esp, 8
            } else {
              playGameSound(0x1c, 0);            // 0x44640a..0x446413: push 0; push 0x1c; call sub_408a92; add esp, 8
            }
          }
          // 0x446416..0x44641c: lea ecx,[ebx+0x5c]; edx = [ecx]; push edx; [ebp-0x10] = &this->+0x5c
          const captive = this.suspect;
          // 0x44641f..0x446423: ecx = edx; call [vt+0x12c] (GetHost; CCharacter sub_424120 takes no stack argument,
          // `ret` @0x424130); 0x446429: mov esi, eax
          const host = captive.getHostObject();
          // 0x44642b..0x44642f: ecx = esi; call [vt+0x84] (detach mobile) — its argument is the slot pushed at
          // 0x44641b (edx = the +0x5c object), which survives the GetHost call (stack sharing, §7a)
          host.removeOccupant(captive);
          // 0x446435..0x44643f: push [ebx+0x60]; ecx = [[ebp-0x10]]; call [vt+0x130] (SetHost)
          this.suspect.setHostObject(this.policeCar);
          // 0x446445..0x44644c: ecx = [[ebp-0x10]]; call [vt+0xa0] (current command); test eax, eax; je 0x44646c
          if (this.suspect.getCurrentCommand()) {
            // 0x446456..0x446463: ecx = [[ebp-0x10]]; call [vt+0xa0]; mov esi, eax
            const cmd = this.suspect.getCurrentCommand();
            cmd.cancelCommand();        // 0x446465..0x446469: ecx = esi; call [vt+0x7c]
          }
          this.hasSuspectAboard = 1;                 // 0x44646c: mov dword [ebx+0x6c], 1
        }
        this.arrestPhase = 0xc;                 // 0x446473: mov word [ebx+0x70], 0xc
        // 0x446479..0x446484: push [ebx+0x64]; lea eax,[ebx+8]; ecx = [eax]; [ebp-0xc] = eax; call sub_43ba34 (ret 4)
        this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(this.policeStation);   // 0x446489: mov [ebx+0x2c], eax
        // 0x44648c..0x446495: lea eax,[ebp-0x20]; push eax; ecx = [[ebp-0xc]]; call sub_43c150 (ret 4)
        const gameTime3 = this.world.copyGameTimeTo(gameTimeBuf3);
        const timeVal3 = gameTime3.getValue();    // 0x44649a..0x44649c: mov ecx, eax; call sub_403430
        // 0x4464a1..0x4464a5: push eax; lea ecx,[ebp-0x1c]; call sub_402cb0 (ret 4)
        const wake3 = wakeBuf3.setValue(timeVal3);
        // 0x4464aa..0x4464b7: push dword [eax]; push 0x3ea; push ebx; ecx = [[ebp-0xc]]; call sub_43af10 (ret 0xc)
        // 0x4464bc: jmp 0x4465f5 — eax = sub_43af10's result
        return this.world.scheduleEvent(this, 0x3ea, wake3.field_0x0);
      }
      // 0x4464c1..0x4464c5: cmp dword [ebx+0x6c], 0; je 0x4465d6
      if (this.hasSuspectAboard !== 0) {
        let doArrest: any = 1;                          // 0x4464cb: mov edi, 1
        // 0x4464d0..0x4464d8: ecx = [ebx+0x5c]; call [vt+0x78] (owning player); mov esi, eax
        const owner = this.suspect.getOwner();
        // 0x4464da..0x4464e2: test esi, esi; je 0x44653a; cmp dword [ebx+0x68], 0; jne 0x44653a
        if (owner && this.bypassFavours === 0) {
          // 0x4464e4..0x4464f2: push 0x29; ecx = esi; call [vt+0xb8]; test eax, eax; jne 0x4465fc
          if (owner.hasFavoursFor(0x29)) {
            owner.spendFavoursFor(0x29);      // 0x4465fc..0x446602: push 0x29; ecx = esi; call [vt+0xbc]
            // 0x446608..0x44660d: push 0x64; ecx = [ebx+8] (not read, _abi.json); call sub_43b187 (ret 4)
            // 0x446612..0x44661c: cmp ax, 0x46; jg 0x44653a (signed); jmp 0x446538
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x46)) {
              doArrest = 0;                        // 0x446538: xor edi, edi
            }
          // 0x4464f8..0x446506: push 0x27; ecx = esi; call [vt+0xb8]; test eax, eax; jne 0x446621
          } else if (owner.hasFavoursFor(0x27)) {
            owner.spendFavoursFor(0x27);      // 0x446621..0x446627: push 0x27; ecx = esi; call [vt+0xbc]
            // 0x44662d..0x446632: push 0x64; ecx = [ebx+8]; call sub_43b187
            // 0x446637..0x446641: cmp ax, 0x32; jg 0x44653a (signed); jmp 0x446538
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x32)) {
              doArrest = 0;                        // 0x446538: xor edi, edi
            }
          // 0x44650c..0x44651a: push 0x24; ecx = esi; call [vt+0xb8]; test eax, eax; je 0x44653a
          } else if (owner.hasFavoursFor(0x24)) {
            owner.spendFavoursFor(0x24);      // 0x44651c..0x446522: push 0x24; ecx = esi; call [vt+0xbc]
            // 0x446528..0x44652d: push 0x64; ecx = [ebx+8]; call sub_43b187
            // 0x446532..0x446536: cmp ax, 0x1e; jg 0x44653a (signed)
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x1e)) {
              doArrest = 0;                        // 0x446538: xor edi, edi
            }
          }
        }
        // 0x44653a..0x44653d: test di, di; je 0x44654f
        if ((doArrest & 0xffff) !== 0) {
          // 0x44653f..0x446544: ecx = [ebx+0x5c]; call [vt+0x1a0]; jmp 0x4465d6
          this.suspect.arrest();
        } else {
          // 0x44654f..0x446559: lea ecx,[ebx+0x60]; [ebp-8] = ecx; ecx = [ecx]; call [vt+0x12c] (GetHost)
          const carHost = this.policeCar.getHostObject();
          // 0x44655f..0x44656a: push eax; lea ecx,[ebx+0x5c]; [ebp-4] = ecx; ecx = [ecx]; call [vt+0x130] (SetHost)
          this.suspect.setHostObject(carHost);
          // 0x446570..0x446573: ecx = [ebp-4]; push dword [ecx] (= [ebx+0x5c])
          const s_5c = this.suspect;
          // 0x446575..0x44657c: ecx = [[ebp-8]] (= [ebx+0x60]); call [vt+0x12c] (GetHost; CCop2 sub_424120 takes no
          // stack argument, `ret` @0x424130); 0x446582: mov edi, eax
          const carHost2 = this.policeCar.getHostObject();
          // 0x446584..0x446588: ecx = edi; call [vt+0x80] (attach mobile) — its argument is the slot pushed at
          // 0x446573, which survives the GetHost call (stack sharing, §7a)
          carHost2.addOccupant(s_5c);
          // 0x44658e..0x446595: ecx = [[ebp-8]]; call [vt+0x60] (position)
          const carPos = this.policeCar.getPosition();
          // 0x446598..0x4465a0: push eax; ecx = [[ebp-4]]; call [vt+0x134] (SetPos)
          this.suspect.setCellPosition(carPos);
          // 0x4465a6..0x4465b0: ecx = [ebx+8]; call sub_43c184 (local player); cmp eax, esi; jne 0x4465d6
          if (this.world.getLocalPlayer() === owner) {
            // 0x4465b2..0x4465bb: push 1; push 0x1c; ecx = 0x4a0cc0 (string table); call sub_467000 (ret 8)
            const msg = G.data_4a0cc0.getString(0x1c, 1);
            // 0x4465c0: push eax (kept for sub_408a70, survives the next call: _abi.md §8 stack-sharing, proven)
            // 0x4465c1..0x4465c8: ecx = [[ebp-4]]; call [vt+0x60] (position)
            const pos = this.suspect.getPosition();
            // 0x4465cb..0x4465d3: push eax; push 0; call sub_408a70; add esp, 0xc (3 slots pushed)
            postGameMessage(0, pos, msg);
          }
        }
      }
      // 0x4465d6
      super.finishCommand();                        // 0x4465d6..0x4465d8: ecx = ebx; call sub_428490
      this.world.unregisterObject(this.policeCar);   // 0x4465dd..0x4465e3: push [ebx+0x60]; ecx = [ebx+8]; call sub_43ab50 (ret 4)
      // 0x4465e8..0x4465f0: push 0xf; push [ebx+0x60]; ecx = [ebx+8]; call sub_43ae61 (ret 8); eax = its result
      return this.world.addToCategoryList(this.policeCar, 0xf);
    }

    // Original: sub_4466d0 at 0x4466d0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x21;                            // 0x4466d3: mov al, 0x21
    }

    // Original: sub_4466e0 at 0x4466e0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x446710).
    destroyCommand(flags: any): any {
      if (this) {                              // 0x4466e6..0x4466e8: test ebx, ebx; je 0x44670c
        setClass(this, CCommandEx_48da88);               // 0x4466ea: mov dword [ebx], 0x48da88
        setClass(this, CCommandEx);               // 0x4466f0: mov dword [ebx], 0x480bac (CCommandEx, inlined)
        this.destructCommand();                      // 0x4466f6..0x4466f8: ecx = ebx; call sub_426af5 (CCommand dtor)
        if (flags & 0x1) {                     // 0x4466fd..0x446701: test byte [ebp+8], 1; je 0x44670c
          crtOperatorDelete(this);                    // 0x446703..0x446709: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                             // 0x44670c: mov eax, ebx
    }

    // Original: sub_4460c5 at 0x4460c5
    // ctor; thiscall (this, world, obj, a3), ret 0xc (0x446120).
    /** Constructor (CCommandEx_48da88). */
    initCommandEx48da88(world: any, obj: any, a3: any): any {
      this.initCommandEx(world);                   // 0x4460d3..0x4460d6: push esi; ecx = ebx; call sub_4278e0 (CCommandEx ctor, ret 4)
      setClass(this, CCommandEx_48da88);                 // 0x4460db: mov dword [ebx], 0x48da88
      let cell: any = obj.getPosition();        // 0x4460e1..0x4460e5: ecx = edi; call [vt+0x60] (position)
      cell = world.getCellObjectId(cell);             // 0x4460e8..0x4460eb: push eax; ecx = esi; call sub_43ab00 (ret 4)
      cell = world.getObjectById(cell);        // 0x4460f0..0x4460f5: push eax; ecx = esi; call [vt+0x4]
      // 0x4460f8..0x446101: push eax; ecx = [ebx+8] (world); call sub_43ba34 (ret 4); mov [ebx+0x2c], eax
      this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(cell);
      this.arrestPhase = 0xa;                   // 0x446104: mov word [ebx+0x70], 0xa
      this.suspect = obj;                   // 0x44610a: mov [ebx+0x5c], edi
      this.bypassFavours = a3 | 0;              // 0x44610d..0x446110: ecx = [ebp+0x10]; mov [ebx+0x68], ecx
      this.hasSuspectAboard = 0;                     // 0x446113: mov dword [ebx+0x6c], 0
      return this;                             // 0x44611a: mov eax, ebx
    }
}
