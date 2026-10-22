// CCommand_Id33 — vtable 0x4859d0, base CCommandEx 0x480bac, size 0x6c, factory id 0x21
// (ControlsCommands.md §3.10 / §3.1.1). Own fields: +0x5c ptr (CCop2 built in Execute(1)), +0x60 ptr,
// +0x64 ptr (original destination), +0x68 int16 state. Heap buffers (sub_445ca4): +0x18 int16[1] = target id,
// +0x1c int32[1] = a3.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { localRef, ult } from "../runtime/mem.js";
import { fcomSW, fromDouble, toFloat32 } from "../runtime/x87.js";
import { sub_402cb0, sub_403430 } from "./CPtr.js";
import { sub_467000 } from "./CStringTable.js";
import { CCommand, CCommandEx, setClass, sub_426af5, sub_4278b5, sub_4278e0, sub_4459d0 } from "./classes.ts";
import { sub_46a378, sub_46af0c } from "./crt.js";
import { sub_408a70, sub_408a92, sub_408ab3 } from "./free_407e51.js";
import { sub_416790 } from "./free_40f126.js";
import { sub_4212c2 } from "./free_41bf1c.js";
// </imports>

// Port of sub_4303d0 — PseudoC-result/sub_4303d0.c; ghidra fcn.004303d0.c; disasm 0x4303d0
// factory default ctor (fastcall, ecx = this), plain ret (0x4303e7).
export function sub_4303d0(arg1: any) {
  const ebx = arg1;                       // 0x4303d4: mov ebx, ecx
  sub_4278b5(ebx);                        // 0x4303d6..0x4303d8: ecx = ebx; call sub_4278b5 (CCommandEx default ctor)
  setClass(ebx, CCommand_Id33);                 // 0x4303dd: mov dword [ebx], 0x4859d0
  return ebx;                             // 0x4303e3: mov eax, ebx
}

// vtable 0x4859d0
export class CCommand_Id33 extends CCommandEx {
    // Port of sub_4304d0 — PseudoC-result/sub_4304d0.c; ghidra fcn.004304d0.c (absent); disasm 0x4304d0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x21;                            // 0x4304d3: mov al, 0x21
    }

    // Port of sub_4304e0 — PseudoC-result/sub_4304e0.c; ghidra fcn.004304e0.c (absent); disasm 0x4304e0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x430510).
    destroyCommand(flags: any): any {
      if (this) {                              // 0x4304e6..0x4304e8: test ebx, ebx; je 0x43050c
        setClass(this, CCommand_Id33);               // 0x4304ea: mov dword [ebx], 0x4859d0
        setClass(this, CCommandEx);               // 0x4304f0: mov dword [ebx], 0x480bac (CCommandEx dtor inlined)
        sub_426af5(this);                      // 0x4304f6..0x4304f8: ecx = ebx; call sub_426af5 (CCommand dtor)
        if (flags & 0x1) {                     // 0x4304fd..0x430501: test byte [ebp+8], 1; je 0x43050c
          sub_46af0c(this);                    // 0x430503..0x430509: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                             // 0x43050c: mov eax, ebx
    }

    // Port of sub_445cf1 — PseudoC-result/sub_445cf1.c; ghidra fcn.00445cf1.c (absent); disasm 0x445cf1
    // vtable slot +0x90; fastcall (ecx = this), plain ret (0x445d32). Returns the object of world list 0xd
    // with the smallest +0x64->vt[+0x100] distance (strictly below 10000.0f), or 0.
    /** Returns the police station (world list 0xd) nearest the actor, within 10000. */
    findNearestPoliceStation(): any {
      let var_10: any = 0;                         // 0x445cfd..0x445cff: xor ecx, ecx; mov [ebp-0x10], ecx
      // 0x445d02..0x445d08: fld dword [0x48d920] (10000.0f, read-only); fstp dword [ebp-8]
      let var_8: any = toFloat32(fromDouble(ro_f32(0x48d920)));
      // [ebp-4]: float local written by the callee before it is read (slot +0x100 = sub_4387f6 / sub_432608:
      // returns the out pointer it stored through).
      const var_4 = localRef(0);
      // 0x445d0b..0x445d16: push ecx (0); push 4; push 0xd; ecx = [[ebp-0x14]+8] (world); call sub_43aef0 (ret 4;
      // the 4 and 0 stay on the stack for the iterator call below, _abi.md §8: sub_445cf1 0x445d21)
      const esi = this.field_0x8.getCategoryList(0xd);   // 0x445d1b: mov esi, eax
      let ebx: any = esi.vt0(4, 0);   // 0x445d1d..0x445d23: ecx = esi; call [edx]; mov ebx, eax
      if (ebx === 0) {                        // 0x445d25..0x445d27: test ebx, ebx; jne 0x445d33
        return var_10;                        // 0x445d29: mov eax, [ebp-0x10]
      }
      // 0x445d33..0x445d36: edi = &this->field_0x64 (re-read through [edi] each iteration)
      do {
        // 0x445d39..0x445d42: push ebx; lea ecx,[ebp-4]; push ecx; ecx = [edi] (field_0x64); call [vt+0x100]
        const eax_1 = this.field_0x64.vt100(var_4, ebx);
        const st0 = fromDouble(eax_1.get());  // 0x445d48: fld dword [eax] (float32 value, exact; §12a)
        const var_c = toFloat32(st0);         // 0x445d4a: fst dword [ebp-0xc]
        // 0x445d4d..0x445d52: fcomp dword [ebp-8]; fnstsw ax; sahf
        const sw = fcomSW(st0, fromDouble(var_8));
        // 0x445d53: jae 0x445d60 (CF = C0 clear); 0x445d55: jp 0x445d60 (PF = C2 set: unordered)
        if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
          var_8 = toFloat32(fromDouble(var_c)); // 0x445d57..0x445d5a: fld dword [ebp-0xc]; fstp dword [ebp-8]
          var_10 = ebx;                       // 0x445d5d: mov [ebp-0x10], ebx
        }
        ebx = esi.vt0(5, 0);     // 0x445d60..0x445d6a: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
      } while (ebx !== 0);                    // 0x445d6c..0x445d6e: test ebx, ebx; jne 0x445d39
      return var_10;                          // 0x445d70: jmp 0x445d29; 0x445d29: mov eax, [ebp-0x10]
    }

    // Port of sub_445d72 — PseudoC-result/sub_445d72.c; ghidra fcn.00445d72.c (absent); disasm 0x445d72
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x445f5c / 0x445fb0 / 0x445fbe / 0x445fcf).
    // `push edi` before each sub_4279e7 call pushes edi whose low word is [ebp+8] (0x445d7d: mov di, word [ebp+8]) and
    // whose high word is the caller's edi; sub_4279e7 reads only `word [ebp+8]` (0x4279f2), so arg2 is passed.
    onTimerEvent(eventCode: any): any {
      const var_1c = zeroInit({}, 'CPtr');    // [ebp-0x1c] stack CPtr (decision X2 / X3)
      const var_18 = zeroInit({}, 'CPtr');    // [ebp-0x18] stack CPtr (decision X2 / X3)
      const di = (eventCode << 16) >> 16;          // 0x445d7d: mov di, word [ebp+8]
      if (di === 1) {                         // 0x445d81..0x445d85: cmp di, 1; jne 0x445f5f
        // 0x445d8b..0x445d95: ecx = [esi+0x18]; push dword [ecx] (int16 element, argument-widening read);
        //                     ecx = [esi+8] (world); call [vt+0x4]
        const eax_1 = this.field_0x8.getObjectById(this.field_0x18[0]);
        this.field_0x2c = eax_1;               // 0x445d98..0x445d9b: lea ecx, [esi+0x2c]; mov [ecx], eax ([ebp-0x10] = ecx)
        if (!eax_1) {                         // 0x445d9d..0x445da2: test eax, eax; je 0x445fb3
          return 1;                           // 0x445fb3: mov eax, 1
        }
        // 0x445da8..0x445dac: ecx = eax; call [vt+0x54]
        if (!eax_1.vt54()) {     // 0x445daf..0x445db1: test eax, eax; je 0x445fb3
          return 1;                           // 0x445fb3
        }
        if (this.field_0x1c[0] !== 0) {        // 0x445db7..0x445dbd: ecx = [esi+0x1c]; cmp dword [ecx], 0; je 0x445ea8
          // 0x445dc3..0x445dca: ecx = [[ebp-0x10]] (field_0x2c); call [vt+0x16c]
          const var_28 = this.field_0x2c.vt16c();   // 0x445dd0: mov [ebp-0x28], eax
          // 0x445dd3..0x445dda: ecx = [[ebp-0x10]]; call [vt+0x194]
          const eax_2 = this.field_0x2c.getBusinessType();
          const var_24 = sub_4212c2(eax_2);   // 0x445de0..0x445de9: push eax; call sub_4212c2; mov [ebp-0x24], eax; add esp, 4
          const ebx = this.getIssuingPlayer();  // 0x445dec..0x445df3: ecx = esi; call [vt+0x78] (GetPlayer); mov ebx, eax
          if (!ebx) {                         // 0x445df5..0x445df7: test ebx, ebx; je 0x445fb3
            return 1;                         // 0x445fb3
          }
          // 0x445dfd..0x445e05: cmp dword [ebp-0x28], 1; sbb ecx, ecx; neg ecx (ecx = [ebp-0x28] <u 1); mov [ebp-0xc], ecx
          const var_c = ult(var_28, 1) ? 1 : 0;
          if (var_c !== 0) {                  // 0x445e08: je 0x445e24 (ZF from neg ecx)
            if (var_24 === 0) {               // 0x445e0a..0x445e0e: cmp dword [ebp-0x24], 0; jne 0x445e24
              // 0x445e10..0x445e16: push 0x26; ecx = ebx; call [vt+0xbc]
              if (!ebx.vtbc(0x26)) {   // 0x445e1c..0x445e1e: test eax, eax; je 0x445fb3
                return 1;                     // 0x445fb3
              }
            }
          }
          if (var_c !== 0) {                  // 0x445e24..0x445e28: cmp dword [ebp-0xc], 0; je 0x445e44
            if (var_24 === 1) {               // 0x445e2a..0x445e2e: cmp dword [ebp-0x24], 1; jne 0x445e44
              // 0x445e30..0x445e36: push 0x2b; ecx = ebx; call [vt+0xbc]
              if (!ebx.vtbc(0x2b)) {   // 0x445e3c..0x445e3e: test eax, eax; je 0x445fb3
                return 1;                     // 0x445fb3
              }
            }
          }
          if (var_c !== 0) {                  // 0x445e44..0x445e48: cmp dword [ebp-0xc], 0; je 0x445e64
            if (var_24 === 2) {               // 0x445e4a..0x445e4e: cmp dword [ebp-0x24], 2; jne 0x445e64
              // 0x445e50..0x445e56: push 0x2f; ecx = ebx; call [vt+0xbc]
              if (!ebx.vtbc(0x2f)) {   // 0x445e5c..0x445e5e: test eax, eax; je 0x445fb3
                return 1;                     // 0x445fb3
              }
            }
          }
          if (var_28 === 1) {                 // 0x445e64..0x445e6c: mov ecx, 1; cmp [ebp-0x28], ecx; jne 0x445e88
            if (var_24 === 0) {               // 0x445e6e..0x445e72: cmp dword [ebp-0x24], 0; jne 0x445e88
              // 0x445e74..0x445e7a: push 0x32; ecx = ebx; call [vt+0xbc]
              if (!ebx.vtbc(0x32)) {   // 0x445e80..0x445e82: test eax, eax; je 0x445fb3
                return 1;                     // 0x445fb3
              }
            }
          }
          if (var_28 === 1) {                 // 0x445e88..0x445e8c: cmp dword [ebp-0x28], 1; jne 0x445ea8
            if (var_24 === 1) {               // 0x445e8e..0x445e92: cmp dword [ebp-0x24], 1; jne 0x445ea8
              // 0x445e94..0x445e9a: push 0x35; ecx = ebx; call [vt+0xbc]
              if (!ebx.vtbc(0x35)) {   // 0x445ea0..0x445ea2: test eax, eax; je 0x445fb3
                return 1;                     // 0x445fb3
              }
            }
          }
        }
        if (this.field_0x1c[0] !== 0) {        // 0x445ea8..0x445eae: ecx = [esi+0x1c]; cmp dword [ecx], 0; je 0x445ebc
          sub_408a92(0x1d, 0);                // 0x445eb0..0x445eb9: push 0; push 0x1d; call sub_408a92; add esp, 8
        }
        const ecx_1 = this.field_0x2c;         // 0x445ebc: mov ecx, [esi+0x2c]
        this.field_0x64 = ecx_1;               // 0x445ebf: mov [esi+0x64], ecx
        // 0x445ec2..0x445ecb: push ecx; lea ecx,[esi+8]; [ebp-8] = ecx (&this->field_0x8); ecx = [ecx]; call sub_43ba34 (ret 4)
        this.field_0x2c = this.field_0x8.findFreeUnrestrictedRoadCellNearObject(ecx_1);   // 0x445ed0: mov [esi+0x2c], eax
        this.field_0x68 = 1;                   // 0x445ed3..0x445ed8: mov ecx, 1; mov word [esi+0x68], cx
        // 0x445edc..0x445ee0: ecx = esi; call [vt+0x90]
        const eax_3 = this.findNearestPoliceStation();
        this.field_0x60 = eax_3;               // 0x445ee6: mov [esi+0x60], eax
        // 0x445ee9..0x445eef: push eax; ecx = [[ebp-8]] (world); call sub_43ba34 (ret 4)
        const var_20 = this.field_0x8.findFreeUnrestrictedRoadCellNearObject(eax_3);   // 0x445ef4: mov [ebp-0x20], eax
        // 0x445ef7..0x445efe: push 0x44; call sub_46a378 (operator new); add esp, 4
        let ebx_2: any = sub_46a378(0x44);         // 0x445f01: mov ebx, eax
        if (ebx_2) {                          // 0x445f03..0x445f05: test ebx, ebx; je 0x445f18
          zeroInit(ebx_2, 'CCop2');           // decision X2: new memory is zero-filled (CCop2, size 0x44, Mobiles.md)
          // 0x445f07..0x445f11: push [ebp-0x20]; ecx = [ebp-8]; push dword [ecx] (world); ecx = ebx; call sub_4459d0 (ret 8)
          ebx_2 = sub_4459d0(ebx_2, this.field_0x8, var_20);   // 0x445f16: mov ebx, eax
        }
        this.field_0x5c = ebx_2;               // 0x445f18..0x445f1b: lea ecx, [esi+0x5c]; mov [ecx], ebx
        // 0x445f1d..0x445f26: push ebx; edx = [ebp-8]; [ebp-4] = ecx (&this->field_0x5c); ecx = [edx] (world);
        //                     call sub_43a990 (ret 4)
        this.field_0x8.registerObject(ebx_2);
        // 0x445f2b..0x445f34: push 1; ecx = [[ebp-4]] (field_0x5c); call [vt+0x15c]
        this.field_0x5c.vt15c(1);
        sub_408a92(8, 1);                     // 0x445f3a..0x445f3e: push 1; push 8; call sub_408a92 (add esp, 8 @0x445f4b)
        this.field_0x28 = this.field_0x5c;      // 0x445f43..0x445f48: ecx = [[ebp-4]]; mov [esi+0x28], ecx
        // 0x445f4e..0x445f51: push edi; ecx = esi; call sub_4279e7 (ret 4)
        return super.onTimerEvent(eventCode);         // 0x445f56..0x445f5c: eax = sub_4279e7's result
      }
      if (di === 0x3ea) {                     // 0x445f5f..0x445f64: cmp di, 0x3ea; je 0x445fc1
        // 0x445fc1..0x445fc4: push edi; ecx = esi; call sub_4279e7 (ret 4)
        return super.onTimerEvent(eventCode);         // 0x445fc9..0x445fcf: eax = sub_4279e7's result
      }
      if (di === 3) {                         // 0x445f66..0x445f6e: mov ecx, 3; cmp di, cx; je 0x445fd2
        sub_408ab3(8);                        // 0x445fd2..0x445fd9: push 8; call sub_408ab3; add esp, 4
        // 0x445fdc..0x445fe1: ecx = [esi+0x64]; call [vt+0x78]; 0x445fe4: push eax
        const eax_4 = this.field_0x64.vt78();
        // 0x445fe5..0x445fe8: ecx = [esi+8]; call sub_43c184; 0x445fed..0x445fef: mov ecx, eax; pop eax
        const ecx_2 = this.field_0x8.getLocalPlayer();
        if (eax_4 === ecx_2) {                // 0x445ff0..0x445ff2: cmp eax, ecx; jne 0x44601f
          // 0x445ff4..0x445ff8: push 0; push 0x1a; call sub_408a92 (its 2 slots are released by `add esp, 0x14` @0x44601c)
          sub_408a92(0x1a, 0);
          // 0x445ffd..0x446006: push 0; push 0x1c; ecx = 0x4a0cc0 (string table); call sub_467000 (ret 8); 0x44600b: push eax
          const eax_5 = sub_467000(G.data_4a0cc0, 0x1c, 0);
          // 0x44600c..0x446011: ecx = [esi+0x64]; call [vt+0x60] (position); 0x446014: push eax
          const eax_6 = this.field_0x64.vt60();
          // 0x446015..0x44601c: push 1; call sub_408a70; add esp, 0x14 (3 slots of this call + the 2 of sub_408a92)
          sub_408a70(1, eax_6, eax_5);
        }
        // 0x44601f..0x446026: lea eax,[ebp-0x1c]; push eax; ecx = [esi+8]; call sub_43c150 (ret 4)
        // 0x44602b..0x44602d: mov ecx, eax; call sub_403430; 0x446032: push eax
        const eax_7 = sub_403430(this.field_0x8.copyGameTimeTo(var_1c));
        const eax_8 = sub_416790();           // 0x446033: call sub_416790 (returns 0x3c)
        const ecx_3 = Math.imul(eax_8, 0xf);  // 0x446038: imul ecx, eax, 0xf
        const eax_9 = (eax_7 + ecx_3) | 0;    // 0x44603b..0x44603c: pop eax; add eax, ecx
        // 0x44603e..0x446042: push eax; lea ecx,[ebp-0x18]; call sub_402cb0 (ret 4); 0x446047: push dword [eax]
        const s2 = sub_402cb0(var_18, eax_9).field_0x0;
        // 0x446049..0x44604f: push 4; push esi; ecx = [esi+8]; call sub_43af10 (ret 0xc)
        this.field_0x8.scheduleEvent(this, 4, s2);
        return 1;                             // 0x446054: jmp 0x445fb3; 0x445fb3: mov eax, 1
      }
      if (di !== 4) {                         // 0x445f70..0x445f74: cmp di, 4; jne 0x445fb3
        return 1;                             // 0x445fb3: mov eax, 1
      }
      // 0x445f76..0x445f7b: ecx = [esi+0x64]; call [vt+0x1b0]
      this.field_0x64.vt1b0();
      // 0x445f81..0x445f87: push dword [esi+0x60]; ecx = [esi+8]; call sub_43ba34 (ret 4)
      this.field_0x2c = this.field_0x8.findFreeUnrestrictedRoadCellNearObject(this.field_0x60);   // 0x445f8c: mov [esi+0x2c], eax
      this.field_0x68 = 3;                     // 0x445f8f: mov word [esi+0x68], 3
      // 0x445f95..0x445f9c: push 0; ecx = [esi+0x5c]; call [vt+0x15c]
      this.field_0x5c.vt15c(0);
      // 0x445fa2..0x445fa5: push edi; ecx = esi; call sub_4279e7 (ret 4)
      return super.onTimerEvent(eventCode);           // 0x445faa..0x445fb0: eax = sub_4279e7's result
    }

    // Port of sub_446060 — PseudoC-result/sub_446060.c; ghidra fcn.00446060.c (absent); disasm 0x446060
    // vtable slot +0x88; fastcall (ecx = this), plain ret (0x4460c4).
    finishCommand(): any {
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr (decision X2 / X3)
      if (this.field_0x68 === 1) {             // 0x446069..0x44606e: cmp word [ebx+0x68], 1; jne 0x4460a1
        this.field_0x68 = 2;                   // 0x446070: mov word [ebx+0x68], 2
        // 0x446076..0x44607d: lea eax,[ebp-8]; push eax; ecx = [ebx+8] (world); call sub_43c150 (ret 4)
        // 0x446082..0x446084: mov ecx, eax; call sub_403430; 0x446089: push eax
        const eax_1 = sub_403430(this.field_0x8.copyGameTimeTo(var_8));
        // 0x44608a..0x44608d: lea ecx,[ebp-4]; call sub_402cb0 (ret 4); 0x446092: push dword [eax]
        const s2 = sub_402cb0(var_4, eax_1).field_0x0;
        // 0x446094..0x44609a: push 3; push ebx; ecx = [ebx+8]; call sub_43af10 (ret 0xc)
        return this.field_0x8.scheduleEvent(this, 3, s2);   // 0x44609f: jmp 0x4460c0; eax = its result
      }
      super.finishCommand();                        // 0x4460a1..0x4460a3: ecx = ebx; call sub_428490
      // 0x4460a8..0x4460ae: push dword [ebx+0x5c]; ecx = [ebx+8]; call sub_43ab50 (ret 4)
      this.field_0x8.unregisterObject(this.field_0x5c);
      // 0x4460b3..0x4460bb: push 0xf; push dword [ebx+0x5c]; ecx = [ebx+8]; call sub_43ae61 (ret 8)
      return this.field_0x8.addToCategoryList(this.field_0x5c, 0xf);   // 0x4460c0..0x4460c4: eax = its result
    }

    vt90(...args: any[]): any { return (this as any).findNearestPoliceStation(...args); }   // call sites not yet resolved
}

// Port of sub_445ca4 — PseudoC-result/sub_445ca4.c; ghidra fcn.00445ca4.c; disasm 0x445ca4
// ctor: thiscall (this, world, target, a3), ret 0xc (0x445cee).
export function sub_445ca4(arg1: any, arg2: any, arg3: any, arg4: any) {
  const ebx = arg1;                       // 0x445ca9: mov ebx, ecx
  const esi = arg3;                       // 0x445cab: mov esi, [ebp+0xc]
  sub_4278e0(ebx, arg2);                  // 0x445cae..0x445cb3: push [ebp+8]; ecx = ebx; call sub_4278e0 (CCommandEx ctor, ret 4)
  setClass(ebx, CCommand_Id33);                 // 0x445cb8: mov dword [ebx], 0x4859d0
  CCommand.prototype.allocArgLists.call(ebx, 0, 1, 1);               // 0x445cbe..0x445cc6: push 1; push 1; push 0; ecx = ebx (AllocBuffers n14=0, n18=1, n1c=1)
  ebx.field_0x2c = esi;                   // 0x445ccb: mov [ebx+0x2c], esi
  ebx.field_0x68 = 1;                     // 0x445cce: mov word [ebx+0x68], 1
  const ax = esi.vt8();        // 0x445cd4..0x445cd8: ecx = esi; call [vt+0x8] (id, returns ax)
  ebx.field_0x18[0] = (ax << 16) >> 16;   // 0x445cdb..0x445cde: ecx = [ebx+0x18]; mov word [ecx], ax (int16 element)
  ebx.field_0x1c[0] = arg4 | 0;           // 0x445ce1..0x445ce7: ecx = [ebp+0x10]; edx = [ebx+0x1c]; mov [edx], ecx
  return ebx;                             // 0x445ce9: mov eax, ebx
}
