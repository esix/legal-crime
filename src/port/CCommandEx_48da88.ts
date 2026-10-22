// CCommandEx_48da88 — vtable 0x48da88, base CCommandEx 0x480bac, size 0x78 (ControlsCommands.md §3.11).
// Not created by the factory. +0x5c source object (character), +0x60 CCop2 created in Execute(1),
// +0x64 nearest map object (slot +0x90), +0x68 ctor arg, +0x6c flag, +0x70 state word (0xa/0xb/0xc), +0x74 timestamp.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { lo16s, localRef, ule } from "../runtime/mem.js";
import { fcomSW, fromDouble, fromInt32, toFloat32 } from "../runtime/x87.js";
import { CCommandEx, setClass, randomBelow } from "./classes.ts";
import { crtOperatorNew, crtOperatorDelete } from "./crt.js";
import { postGameMessage, playGameSound, stopGameSound, readTickCount } from "./free_407e51.js";
import { getBaseTimeInterval } from "./free_40f126.js";
// </imports>

// vtable 0x48da88
export class CCommandEx_48da88 extends CCommandEx {
    // Port of sub_446123 — PseudoC-result/sub_446123.c; ghidra fcn.00446123.c (absent); disasm 0x446123
    // vtable slot +0x90; fastcall (ecx = this), plain ret (0x446164). Iterates the world's objects of kind 0xd and
    // returns the one with the smallest +0x2c->vt[+0x100] distance below 10000.0 (0 if none).
    /** Returns the police station (world list 0xd) nearest the target, within 10000. */
    findNearestPoliceStation(): any {
      let var_10: any = 0;                         // 0x44612f..0x446131: xor ecx, ecx; mov [ebp-0x10], ecx
      // 0x446134..0x44613a: fld dword [0x48d920] (read-only float32 10000.0); fstp dword [ebp-0x8]
      let var_8: any = toFloat32(fromDouble(ro_f32(0x48d920)));
      // [ebp-0x4]: float local written by the callee (slot +0x100 = sub_4387f6: `fstp dword [eax]` with
      // eax = [ebp+8] @0x438865..0x438868, returns that pointer).
      // Its stack garbage is never observed: +0x2c is the cell object returned by sub_43ba34 (0x4460f8..0x446101 /
      // 0x446360 / 0x446489, a world object looked up through sub_43ab00 + world vt+0x4) or the ctor's object +0x5c
      // (0x4462f8; the attacking character from 0x423222 / 0x42c698), i.e. a CMapObject descendant, and every CMapObject-derived
      // vtable in _vtables.json has sub_4387f6 at +0x100, which stores [s0] unconditionally (0x438865..0x438868)
      // before 0x44617a reads it.
      const var_4 = localRef(0);
      let var_c: any = 0;                          // [ebp-0xc] float32 local
      // 0x44613d..0x446148: push ecx (0); push 4; push 0xd; ecx = [this+8] (world); call sub_43aef0 (ret 4)
      const esi = this.field_0x8.getCategoryList(0xd);   // 0x44614d: mov esi, eax
      // 0x44614f..0x446153: ecx = esi; call [vt+0x0] — its 2 args are the slots pushed at 0x44613e (4) and
      // 0x44613d (0) that survive sub_43aef0 (_abi.md §8 stack-sharing, proven)
      let ebx: any = esi.seek(4, 0);   // 0x446155: mov ebx, eax
      if (ebx === 0) {                        // 0x446157..0x446159: test ebx, ebx; jne 0x446165
        return var_10;                        // 0x44615b: eax = [ebp-0x10]
      }
      do {
        // 0x446165..0x446168: edi = [ebp-0x14] + 0x2c (pointer to the +0x2c field)
        // 0x44616b..0x446174: push ebx; lea ecx,[ebp-4]; push ecx; ecx = [edi]; call [vt+0x100]
        const eax = this.field_0x2c.getDistanceTo(var_4, ebx);
        const st0 = fromDouble(eax.get());    // 0x44617a: fld dword [eax] (float32 value, exact; §12a)
        var_c = toFloat32(st0);               // 0x44617c: fst dword [ebp-0xc]
        // 0x44617f..0x446184: fcomp dword [ebp-0x8]; fnstsw ax; sahf
        const sw = fcomSW(st0, fromDouble(var_8));
        // 0x446185: jae 0x446192 (CF = C0 clear); 0x446187: jp 0x446192 (PF = C2 set: unordered)
        if (!((sw & 0x100) === 0) && !((sw & 0x400) !== 0)) {
          var_8 = toFloat32(fromDouble(var_c));   // 0x446189..0x44618c: fld dword [ebp-0xc]; fstp dword [ebp-0x8]
          var_10 = ebx;                       // 0x44618f: mov [ebp-0x10], ebx
        }
        // 0x446192..0x44619a: push 0; push 5; ecx = esi; call [vt+0x0] (next)
        ebx = esi.seek(5, 0);     // 0x44619c: mov ebx, eax
      } while (ebx !== 0);                    // 0x44619e..0x4461a0: test ebx, ebx; jne 0x44616b
      return var_10;                          // 0x4461a2: jmp 0x44615b (eax = [ebp-0x10])
    }

    // Port of sub_4461a4 — PseudoC-result/sub_4461a4.c; ghidra fcn.004461a4.c (absent); disasm 0x4461a4
    // vtable slot +0x2c (Execute(int16 event)); thiscall (this, event), ret 4 (0x446244 / 0x4462a0 / 0x4462b1).
    onTimerEvent(eventCode: any): any {
      const var_c = localRef(0);              // [ebp-0xc] float local written by the callee (sub_4387f6) before it is read
      // 0x4461af: mov si, word [ebp+8] — only si is loaded; the upper half of esi is the caller's.
      // The event is pushed again below (`push esi` @0x446236 / @0x4462a3); sub_4279e7 reads only
      // `word [ebp+8]` (0x4279f2), so the int16 value is passed.
      const si = lo16s(eventCode);
      if (si === 1) {                         // 0x4461b3..0x4461bb: ecx = 1; cmp si, cx; jne 0x446247
        // 0x4461c1..0x4461cb: ecx = ebx; call [vt+0x90]; mov [ebx+0x64], eax
        const eax_1 = this.findNearestPoliceStation();
        this.field_0x64 = eax_1;
        // 0x4461ce..0x4461d7: push eax; lea ecx,[ebx+8]; [ebp-8] = ecx; ecx = [ecx] (world); call sub_43ba34 (ret 4)
        const var_10 = this.field_0x8.findFreeUnrestrictedRoadCellNearObject(eax_1);   // 0x4461dc: mov [ebp-0x10], eax
        let edi: any = crtOperatorNew(0x44);           // 0x4461df..0x4461e6: push 0x44; call operator new; add esp, 4
        zeroInit(edi, 'CCop2');               // decision X2 (ctor sub_4459d0 = CCop2, size 0x44)
        if (edi) {                            // 0x4461e9..0x4461ed: mov edi, eax; test edi, edi; je 0x446200
          // 0x4461ef..0x4461f9: push [ebp-0x10]; ecx = [ebp-8]; push [ecx] (world); ecx = edi; call sub_4459d0 (ret 8)
          edi = edi.initCop2(this.field_0x8, var_10);    // 0x4461fe: mov edi, eax
        }
        this.field_0x60 = edi;                 // 0x446200..0x446203: lea ecx,[ebx+0x60]; mov [ecx], edi
        // 0x446205..0x44620e: push edi; edx = [ebp-8]; [ebp-4] = &this->+0x60; ecx = [edx] (world); call sub_43a990 (ret 4)
        this.field_0x8.registerObject(edi);
        // 0x446213..0x44621c: push 1; ecx = [[ebp-4]] (= [ebx+0x60]); call [vt+0x15c]
        this.field_0x60.setMinimapFlash(1);
        // 0x446222..0x446226: push 1; push 8; call sub_408a92 (cdecl; add esp, 8 @0x446233)
        playGameSound(0x8, 0x1);
        this.field_0x28 = this.field_0x60;      // 0x44622b..0x446230: ecx = [[ebp-4]]; mov [ebx+0x28], ecx
        // 0x446236..0x446239: push esi; ecx = ebx; call sub_4279e7 (ret 4); eax = its result
        return super.onTimerEvent(si);
      }
      if (si !== 0x3ea) {                     // 0x446247..0x44624c: cmp si, 0x3ea; jne 0x446295
        return 1;                             // 0x446295: mov eax, 1
      }
      if (this.field_0x70 === 0xb) {           // 0x44624e..0x446253: cmp word [ebx+0x70], 0xb; jne 0x4462a3
        // 0x446255..0x446261: push [ebx+0x5c]; lea ecx,[ebp-0xc]; push ecx; ecx = [ebx+0x60]; call [vt+0x100]
        const eax_2 = this.field_0x60.getDistanceTo(var_c, this.field_0x5c);
        const st1 = fromDouble(eax_2.get());  // 0x446267: fld dword [eax] (float32 value, exact; §12a)
        const st0 = fromInt32(1);             // 0x446269: fld1
        // 0x44626b..0x44626f: fcompp (compare ST0 = 1.0 with ST1 = value, pop both); fnstsw ax; sahf
        const sw = fcomSW(st0, st1);
        let doStop: any = false;
        if ((sw & 0x100) === 0) {             // 0x446270: jae 0x44628b (CF = C0 clear: value <= 1.0)
          doStop = true;
        } else {
          // 0x446272..0x446275: ecx = [ebx+8]; call sub_43c170; 0x44627a: push eax
          const eax_3 = this.field_0x8.getGameTimeValue();
          // 0x44627b..0x446283: call sub_416790; imul ecx, eax, 0xc; add ecx, [ebx+0x74]
          const ecx_1 = (Math.imul(getBaseTimeInterval(), 0xc) + this.field_0x74) | 0;
          // 0x446286..0x446289: pop eax; cmp eax, ecx; jbe 0x4462a3 (unsigned)
          if (!ule(eax_3, ecx_1)) {
            doStop = true;
          }
        }
        if (doStop) {
          this.finishCommand();              // 0x44628b..0x44628f: ecx = ebx; call [vt+0x88]
          return 1;                           // 0x446295: mov eax, 1
        }
      }
      // 0x4462a3..0x4462a6: push esi; ecx = ebx; call sub_4279e7 (ret 4); eax = its result
      return super.onTimerEvent(si);
    }

    // Port of sub_4462b4 — PseudoC-result/sub_4462b4.c; ghidra fcn.004462b4.c (absent); disasm 0x4462b4
    // vtable slot +0x88; fastcall (ecx = this), plain ret (0x4465fb). State machine on +0x70: 0xa → approach,
    // 0xb → arrival / transfer of the source object to the CCop2, else → finish (cleanup of the CCop2).
    finishCommand(): any {
      const var_38 = localRef(0);             // [ebp-0x38] float local written by the callee (sub_4387f6) before it is read
      const var_34 = zeroInit({}, 'CPtr');    // [ebp-0x34] stack CPtr (decision X2 / X3)
      const var_30 = zeroInit({}, 'CPtr');    // [ebp-0x30] stack CPtr
      const var_2c = zeroInit({}, 'CPtr');    // [ebp-0x2c] stack CPtr
      const var_28 = zeroInit({}, 'CPtr');    // [ebp-0x28] stack CPtr
      const var_24 = localRef(0);             // [ebp-0x24] float local written by the callee (sub_4387f6) before it is read
      const var_20 = zeroInit({}, 'CPtr');    // [ebp-0x20] stack CPtr
      const var_1c = zeroInit({}, 'CPtr');    // [ebp-0x1c] stack CPtr
      this.resetPositionHistory();                        // 0x4462bf..0x4462c1: ecx = ebx; call sub_427910
      if (this.field_0x70 === 0xa) {           // 0x4462c6..0x4462cb: cmp word [ebx+0x70], 0xa; jne 0x44639b
        // 0x4462d1..0x4462dd: push [ebx+0x5c]; lea eax,[ebp-0x38]; push eax; ecx = [ebx+0x60]; call [vt+0x100]
        const eax_1 = this.field_0x60.getDistanceTo(var_38, this.field_0x5c);
        const st0 = fromDouble(eax_1.get());  // 0x4462e3: fld dword [eax] (float32 value, exact; §12a)
        // 0x4462e5..0x4462ed: fcomp dword [0x48d924] (read-only float32 5.0); fnstsw ax; sahf
        const sw = fcomSW(st0, fromDouble(ro_f32(0x48d924)));
        // 0x4462ee: ja 0x446343 (CF and ZF clear: value > 5.0); 0x4462f0: jp 0x446343 (unordered)
        if ((sw & 0x4100) === 0 || (sw & 0x400) !== 0) {
          stopGameSound(0x8);                    // 0x446343..0x446345: push 8; call sub_408ab3 (its slot is removed by add esp, 4 @0x446393)
          this.field_0x70 = 0xc;               // 0x44634a: mov word [ebx+0x70], 0xc
          // 0x446350..0x44635b: push [ebx+0x64]; lea eax,[ebx+8]; ecx = [eax] (world); [ebp-0x14] = eax; call sub_43ba34 (ret 4)
          this.field_0x2c = this.field_0x8.findFreeUnrestrictedRoadCellNearObject(this.field_0x64);   // 0x446360: mov [ebx+0x2c], eax
          // 0x446363..0x44636c: lea eax,[ebp-0x2c]; push eax; ecx = [[ebp-0x14]]; call sub_43c150 (ret 4)
          const eax_2 = this.field_0x8.copyGameTimeTo(var_2c);
          const eax_3 = eax_2.getValue();    // 0x446371..0x446373: mov ecx, eax; call sub_403430
          // 0x446378..0x44637c: push eax; lea ecx,[ebp-0x28]; call sub_402cb0 (ret 4)
          const eax_4 = var_28.setValue(eax_3);
          // 0x446381..0x44638e: push dword [eax]; push 0x3ea; push ebx; ecx = [[ebp-0x14]]; call sub_43af10 (ret 0xc)
          // 0x446393: add esp, 4; jmp 0x4465f5 — eax = sub_43af10's result
          return this.field_0x8.scheduleEvent(this, 0x3ea, eax_4.field_0x0);
        }
        this.field_0x70 = 0xb;                 // 0x4462f2: mov word [ebx+0x70], 0xb
        this.field_0x2c = this.field_0x5c;      // 0x4462f8..0x4462fb: eax = [ebx+0x5c]; mov [ebx+0x2c], eax
        // 0x4462fe..0x44630b: lea eax,[ebx+8]; ecx = [eax]; [ebp-0x18] = eax; call sub_43c170; mov [ebx+0x74], eax
        this.field_0x74 = this.field_0x8.getGameTimeValue() | 0;
        // 0x44630e..0x446317: lea eax,[ebp-0x34]; push eax; ecx = [[ebp-0x18]]; call sub_43c150 (ret 4)
        const eax_5 = this.field_0x8.copyGameTimeTo(var_34);
        const eax_6 = eax_5.getValue();      // 0x44631c..0x44631e: mov ecx, eax; call sub_403430
        // 0x446323..0x446327: push eax; lea ecx,[ebp-0x30]; call sub_402cb0 (ret 4)
        const eax_7 = var_30.setValue(eax_6);
        // 0x44632c..0x446339: push dword [eax]; push 0x3ea; push ebx; ecx = [[ebp-0x18]]; call sub_43af10 (ret 0xc)
        // 0x44633e: jmp 0x4465f5 — eax = sub_43af10's result
        return this.field_0x8.scheduleEvent(this, 0x3ea, eax_7.field_0x0);
      }
      if (this.field_0x70 === 0xb) {           // 0x44639b..0x4463a0: cmp word [ebx+0x70], 0xb; jne 0x4464c1
        stopGameSound(0x8);                      // 0x4463a6..0x4463ad: push 8; call sub_408ab3; add esp, 4
        // 0x4463b0..0x4463bc: push [ebx+0x5c]; lea eax,[ebp-0x24]; push eax; ecx = [ebx+0x60]; call [vt+0x100]
        const eax_8 = this.field_0x60.getDistanceTo(var_24, this.field_0x5c);
        const st1 = fromDouble(eax_8.get());  // 0x4463c2: fld dword [eax] (float32 value, exact; §12a)
        const st0b = fromInt32(1);            // 0x4463c4: fld1
        // 0x4463c6..0x4463ca: fcompp (compare ST0 = 1.0 with ST1 = value, pop both); fnstsw ax; sahf
        const sw2 = fcomSW(st0b, st1);
        if ((sw2 & 0x100) === 0) {            // 0x4463cb: jb 0x446473 (CF = C0: 1.0 < value, or unordered)
          // 0x4463d1..0x4463d9: ecx = [ebx+0x5c]; call [vt+0x78] (owning player); push eax
          const eax_9 = this.field_0x5c.getOwner();
          // 0x4463da..0x4463e7: ecx = [ebx+8]; call sub_43c184 (local player); mov ecx, eax; pop eax; cmp eax, ecx; jne 0x446416
          const ecx_2 = this.field_0x8.getLocalPlayer();
          if (eax_9 === ecx_2) {
            let eax_10: any = readTickCount();        // 0x4463e9: call sub_408b87
            let edx: any = eax_10 >> 31;           // 0x4463ee: cdq
            eax_10 = (eax_10 ^ edx) & 0x1;    // 0x4463ef..0x4463f1: xor eax, edx; and eax, 1
            edx = (edx + eax_10) | 0;         // 0x4463f6: add edx, eax
            if (edx !== 0) {                  // 0x4463f8..0x4463fa: test edx, edx; je 0x44640a
              playGameSound(0x1b, 0);            // 0x4463fc..0x446405: push 0; push 0x1b; call sub_408a92; add esp, 8
            } else {
              playGameSound(0x1c, 0);            // 0x44640a..0x446413: push 0; push 0x1c; call sub_408a92; add esp, 8
            }
          }
          // 0x446416..0x44641c: lea ecx,[ebx+0x5c]; edx = [ecx]; push edx; [ebp-0x10] = &this->+0x5c
          const edx_1 = this.field_0x5c;
          // 0x44641f..0x446423: ecx = edx; call [vt+0x12c] (GetHost; CCharacter sub_424120 takes no stack argument,
          // `ret` @0x424130); 0x446429: mov esi, eax
          const esi_1 = edx_1.getHostObject();
          // 0x44642b..0x44642f: ecx = esi; call [vt+0x84] (detach mobile) — its argument is the slot pushed at
          // 0x44641b (edx = the +0x5c object), which survives the GetHost call (stack sharing, §7a)
          esi_1.removeOccupant(edx_1);
          // 0x446435..0x44643f: push [ebx+0x60]; ecx = [[ebp-0x10]]; call [vt+0x130] (SetHost)
          this.field_0x5c.setHostObject(this.field_0x60);
          // 0x446445..0x44644c: ecx = [[ebp-0x10]]; call [vt+0xa0] (current command); test eax, eax; je 0x44646c
          if (this.field_0x5c.getCurrentCommand()) {
            // 0x446456..0x446463: ecx = [[ebp-0x10]]; call [vt+0xa0]; mov esi, eax
            const esi_2 = this.field_0x5c.getCurrentCommand();
            esi_2.cancelCommand();        // 0x446465..0x446469: ecx = esi; call [vt+0x7c]
          }
          this.field_0x6c = 1;                 // 0x44646c: mov dword [ebx+0x6c], 1
        }
        this.field_0x70 = 0xc;                 // 0x446473: mov word [ebx+0x70], 0xc
        // 0x446479..0x446484: push [ebx+0x64]; lea eax,[ebx+8]; ecx = [eax]; [ebp-0xc] = eax; call sub_43ba34 (ret 4)
        this.field_0x2c = this.field_0x8.findFreeUnrestrictedRoadCellNearObject(this.field_0x64);   // 0x446489: mov [ebx+0x2c], eax
        // 0x44648c..0x446495: lea eax,[ebp-0x20]; push eax; ecx = [[ebp-0xc]]; call sub_43c150 (ret 4)
        const eax_11 = this.field_0x8.copyGameTimeTo(var_20);
        const eax_12 = eax_11.getValue();    // 0x44649a..0x44649c: mov ecx, eax; call sub_403430
        // 0x4464a1..0x4464a5: push eax; lea ecx,[ebp-0x1c]; call sub_402cb0 (ret 4)
        const eax_13 = var_1c.setValue(eax_12);
        // 0x4464aa..0x4464b7: push dword [eax]; push 0x3ea; push ebx; ecx = [[ebp-0xc]]; call sub_43af10 (ret 0xc)
        // 0x4464bc: jmp 0x4465f5 — eax = sub_43af10's result
        return this.field_0x8.scheduleEvent(this, 0x3ea, eax_13.field_0x0);
      }
      // 0x4464c1..0x4464c5: cmp dword [ebx+0x6c], 0; je 0x4465d6
      if (this.field_0x6c !== 0) {
        let edi: any = 1;                          // 0x4464cb: mov edi, 1
        // 0x4464d0..0x4464d8: ecx = [ebx+0x5c]; call [vt+0x78] (owning player); mov esi, eax
        const esi = this.field_0x5c.getOwner();
        // 0x4464da..0x4464e2: test esi, esi; je 0x44653a; cmp dword [ebx+0x68], 0; jne 0x44653a
        if (esi && this.field_0x68 === 0) {
          // 0x4464e4..0x4464f2: push 0x29; ecx = esi; call [vt+0xb8]; test eax, eax; jne 0x4465fc
          if (esi.hasFavoursFor(0x29)) {
            esi.spendFavoursFor(0x29);      // 0x4465fc..0x446602: push 0x29; ecx = esi; call [vt+0xbc]
            // 0x446608..0x44660d: push 0x64; ecx = [ebx+8] (not read, _abi.json); call sub_43b187 (ret 4)
            // 0x446612..0x44661c: cmp ax, 0x46; jg 0x44653a (signed); jmp 0x446538
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x46)) {
              edi = 0;                        // 0x446538: xor edi, edi
            }
          // 0x4464f8..0x446506: push 0x27; ecx = esi; call [vt+0xb8]; test eax, eax; jne 0x446621
          } else if (esi.hasFavoursFor(0x27)) {
            esi.spendFavoursFor(0x27);      // 0x446621..0x446627: push 0x27; ecx = esi; call [vt+0xbc]
            // 0x44662d..0x446632: push 0x64; ecx = [ebx+8]; call sub_43b187
            // 0x446637..0x446641: cmp ax, 0x32; jg 0x44653a (signed); jmp 0x446538
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x32)) {
              edi = 0;                        // 0x446538: xor edi, edi
            }
          // 0x44650c..0x44651a: push 0x24; ecx = esi; call [vt+0xb8]; test eax, eax; je 0x44653a
          } else if (esi.hasFavoursFor(0x24)) {
            esi.spendFavoursFor(0x24);      // 0x44651c..0x446522: push 0x24; ecx = esi; call [vt+0xbc]
            // 0x446528..0x44652d: push 0x64; ecx = [ebx+8]; call sub_43b187
            // 0x446532..0x446536: cmp ax, 0x1e; jg 0x44653a (signed)
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x1e)) {
              edi = 0;                        // 0x446538: xor edi, edi
            }
          }
        }
        // 0x44653a..0x44653d: test di, di; je 0x44654f
        if ((edi & 0xffff) !== 0) {
          // 0x44653f..0x446544: ecx = [ebx+0x5c]; call [vt+0x1a0]; jmp 0x4465d6
          this.field_0x5c.arrest();
        } else {
          // 0x44654f..0x446559: lea ecx,[ebx+0x60]; [ebp-8] = ecx; ecx = [ecx]; call [vt+0x12c] (GetHost)
          const eax_14 = this.field_0x60.getHostObject();
          // 0x44655f..0x44656a: push eax; lea ecx,[ebx+0x5c]; [ebp-4] = ecx; ecx = [ecx]; call [vt+0x130] (SetHost)
          this.field_0x5c.setHostObject(eax_14);
          // 0x446570..0x446573: ecx = [ebp-4]; push dword [ecx] (= [ebx+0x5c])
          const s_5c = this.field_0x5c;
          // 0x446575..0x44657c: ecx = [[ebp-8]] (= [ebx+0x60]); call [vt+0x12c] (GetHost; CCop2 sub_424120 takes no
          // stack argument, `ret` @0x424130); 0x446582: mov edi, eax
          const edi_1 = this.field_0x60.getHostObject();
          // 0x446584..0x446588: ecx = edi; call [vt+0x80] (attach mobile) — its argument is the slot pushed at
          // 0x446573, which survives the GetHost call (stack sharing, §7a)
          edi_1.addOccupant(s_5c);
          // 0x44658e..0x446595: ecx = [[ebp-8]]; call [vt+0x60] (position)
          const eax_15 = this.field_0x60.getPosition();
          // 0x446598..0x4465a0: push eax; ecx = [[ebp-4]]; call [vt+0x134] (SetPos)
          this.field_0x5c.setCellPosition(eax_15);
          // 0x4465a6..0x4465b0: ecx = [ebx+8]; call sub_43c184 (local player); cmp eax, esi; jne 0x4465d6
          if (this.field_0x8.getLocalPlayer() === esi) {
            // 0x4465b2..0x4465bb: push 1; push 0x1c; ecx = 0x4a0cc0 (string table); call sub_467000 (ret 8)
            const eax_16 = G.data_4a0cc0.getString(0x1c, 1);
            // 0x4465c0: push eax (kept for sub_408a70, survives the next call: _abi.md §8 stack-sharing, proven)
            // 0x4465c1..0x4465c8: ecx = [[ebp-4]]; call [vt+0x60] (position)
            const eax_17 = this.field_0x5c.getPosition();
            // 0x4465cb..0x4465d3: push eax; push 0; call sub_408a70; add esp, 0xc (3 slots pushed)
            postGameMessage(0, eax_17, eax_16);
          }
        }
      }
      // 0x4465d6
      super.finishCommand();                        // 0x4465d6..0x4465d8: ecx = ebx; call sub_428490
      this.field_0x8.unregisterObject(this.field_0x60);   // 0x4465dd..0x4465e3: push [ebx+0x60]; ecx = [ebx+8]; call sub_43ab50 (ret 4)
      // 0x4465e8..0x4465f0: push 0xf; push [ebx+0x60]; ecx = [ebx+8]; call sub_43ae61 (ret 8); eax = its result
      return this.field_0x8.addToCategoryList(this.field_0x60, 0xf);
    }

    // Port of sub_4466d0 — PseudoC-result/sub_4466d0.c; ghidra fcn.004466d0.c (absent); disasm 0x4466d0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x21;                            // 0x4466d3: mov al, 0x21
    }

    // Port of sub_4466e0 — PseudoC-result/sub_4466e0.c; ghidra fcn.004466e0.c (absent); disasm 0x4466e0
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

    // Port of sub_4460c5 — PseudoC-result/sub_4460c5.c; ghidra fcn.004460c5.c; disasm 0x4460c5
    // ctor; thiscall (this, world, obj, a3), ret 0xc (0x446120).
    /** Constructor (CCommandEx_48da88). */
    initCommandEx48da88(world: any, obj: any, a3: any): any {
      this.initCommandEx(world);                   // 0x4460d3..0x4460d6: push esi; ecx = ebx; call sub_4278e0 (CCommandEx ctor, ret 4)
      setClass(this, CCommandEx_48da88);                 // 0x4460db: mov dword [ebx], 0x48da88
      let eax: any = obj.getPosition();        // 0x4460e1..0x4460e5: ecx = edi; call [vt+0x60] (position)
      eax = world.getCellObjectId(eax);             // 0x4460e8..0x4460eb: push eax; ecx = esi; call sub_43ab00 (ret 4)
      eax = world.getObjectById(eax);        // 0x4460f0..0x4460f5: push eax; ecx = esi; call [vt+0x4]
      // 0x4460f8..0x446101: push eax; ecx = [ebx+8] (world); call sub_43ba34 (ret 4); mov [ebx+0x2c], eax
      this.field_0x2c = this.field_0x8.findFreeUnrestrictedRoadCellNearObject(eax);
      this.field_0x70 = 0xa;                   // 0x446104: mov word [ebx+0x70], 0xa
      this.field_0x5c = obj;                   // 0x44610a: mov [ebx+0x5c], edi
      this.field_0x68 = a3 | 0;              // 0x44610d..0x446110: ecx = [ebp+0x10]; mov [ebx+0x68], ecx
      this.field_0x6c = 0;                     // 0x446113: mov dword [ebx+0x6c], 0
      return this;                             // 0x44611a: mov eax, ebx
    }

    vt90(...args: any[]): any { return (this as any).findNearestPoliceStation(...args); }   // call sites not yet resolved
}
