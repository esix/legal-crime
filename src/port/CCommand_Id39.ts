// CCommand_Id39 — vtable 0x483e54, base CCommand_Id23 0x483a60, size 0x68, factory id 0x27
// (ControlsCommands.md §3.7). Own fields: +0x60 ptr, +0x64 ptr (the two alternating destinations,
// not initialised by either ctor). Heap buffers (§3.1.1): +0x14 int16[1], +0x18 int16[3], +0x1c int32[1].
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { sub_402cb0 } from "./CPtr.js";
import { CCommand, CCommandEx, CCommand_Id23, setClass } from "./classes.ts";
import { sub_46af0c } from "./crt.js";
import { sub_402d20 } from "./free_402d20.js";
import { sub_416790 } from "./free_40f126.js";
// </imports>

// vtable 0x483e54
export class CCommand_Id39 extends CCommand_Id23 {
    // Port of sub_429375 — PseudoC-result/sub_429375.c; ghidra fcn.00429375.c (absent); disasm 0x429375
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x4293b5 / 0x4293c4).
    onTimerEvent(eventCode: any): any {
      if (((eventCode << 16) >> 16) === 0x1) {     // 0x42937b..0x429380: cmp word [ebp+8], 1; jne 0x4293b8
        // 0x429382..0x42938d: push dword [[ebx+0x18]+2] (int16 element [1], widened push; world vt+4 =
        //                     sub_43ab22 reads `word [ebp+8]`); ecx = [ebx+8] (world); call [vt+4]
        this.field_0x60 = this.field_0x8.getObjectById(this.field_0x18[1]);   // 0x429390
        // 0x429393..0x42939e: push dword [[ebx+0x18]+4] (element [2], widened push); call world [vt+4]
        const eax_2 = this.field_0x8.getObjectById(this.field_0x18[2]);
        this.field_0x64 = eax_2;              // 0x4293a1: mov dword [ebx+0x64], eax
        if (this.field_0x60 === 0) {          // 0x4293a4..0x4293a8: cmp dword [ebx+0x60], 0; je 0x4293ae
          return 1;                           // 0x4293ae..0x4293b5: mov eax, 1; ret 4
        }
        if (!eax_2) {                         // 0x4293aa..0x4293ac: test eax, eax; jne 0x4293b8
          return 1;                           // 0x4293ae..0x4293b5
        }
      }
      // 0x4293b8..0x4293bd: push dword [ebp+8]; ecx = ebx; call sub_428500 (CCommand_Id23 Execute, ret 4)
      return super.onTimerEvent(eventCode);          // eax = its result
    }

    // Port of sub_4293c7 — PseudoC-result/sub_4293c7.c; ghidra fcn.004293c7.c (absent); disasm 0x4293c7
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` (0x42943c / 0x429448), no stack slots.
    finishCommand(): any {
      this.resetPositionHistory();                       // 0x4293d0..0x4293d2: ecx = ebx; call sub_427910 (reset history)
      // 0x4293d7..0x4293dc: ecx = [ebx+0x28] (actor); call [vt+0x54]
      if (!this.field_0x28.isAlive()) {   // 0x4293df..0x4293e1: test eax, eax; je 0x42943d
        return super.finishCommand();              // 0x42943d..0x42943f: ecx = ebx; call sub_4286f0 (eax = its result)
      }
      if (this.field_0x2c === this.field_0x64) {   // 0x4293e3..0x4293e9: cmp eax=[ebx+0x2c], [ebx+0x64]; jne 0x4293f3
        this.field_0x2c = this.field_0x60;    // 0x4293eb..0x4293ee: [ebx+0x2c] = [ebx+0x60]
      } else {
        this.field_0x2c = this.field_0x64;    // 0x4293f3..0x4293f6: [ebx+0x2c] = [ebx+0x64]
      }
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr (decision X2 / X3)
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const eax_1 = sub_416790();             // 0x4293f9: call sub_416790 (no inputs, returns 0x3c)
      // 0x4293fe..0x429407: push eax; lea ecx,[ebp-8]; call sub_402cb0 (ret 4); push dword [eax]
      // (this dword stays on the stack as sub_402d20's 2nd cdecl arg)
      const s1 = sub_402cb0(var_8, eax_1).field_0x0;
      // 0x429409..0x429415: lea eax,[ebp-0xc]; push eax; ecx = [ebx+8] (world); call sub_43c150 (ret 4); push dword [eax]
      const s0 = this.field_0x8.copyGameTimeTo(var_c).field_0x0;
      // 0x429417..0x42941c: call sub_402d20 (cdecl, returns s0 + s1); add esp, 8
      const eax_3 = sub_402d20(s0, s1);
      // 0x42941f..0x429428: push eax; lea ecx,[ebp-4]; call sub_402cb0 (ret 4); push dword [eax]
      const var_18 = sub_402cb0(var_4, eax_3).field_0x0;
      // 0x42942a..0x429433: push 0x3ea; push ebx; ecx = [ebx+8] (world); call sub_43af10 (ret 0xc)
      return this.field_0x8.scheduleEvent(this, 0x3ea, var_18);  // 0x429438..0x42943c: eax = its result
    }

    // Port of sub_429450 — PseudoC-result/sub_429450.c; ghidra fcn.00429450.c (absent); disasm 0x429450
    // fastcall (ecx = this), plain `ret` (0x429468), no stack slots.
    cancelCommand(): any {
      this.field_0x8.unregisterObject(this);       // 0x429456..0x42945a: push ebx; ecx = [ebx+8] (world); call sub_43ab50 (ret 4)
      return super.finishCommand();                // 0x42945f..0x429461: ecx = ebx; call sub_4286f0 (eax = its result)
    }

    // Port of sub_429b70 — PseudoC-result/sub_429b70.c; ghidra fcn.00429b70.c (absent); disasm 0x429b70
    // vtable slot +0x50 (type id). ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack
    // inputs. Returns al only.
    getFactoryId(): any {
      return 0x27;                            // 0x429b73: mov al, 0x27
    }

    // Port of sub_429b80 — PseudoC-result/sub_429b80.c; ghidra fcn.00429b80.c (absent); disasm 0x429b80
    // deleting dtor; thiscall (this, flags), ret 4 (0x429bb6).
    destroyCommand(flags: any): any {
      if (this) {                             // 0x429b86..0x429b88: test ebx, ebx; je 0x429bb2
        setClass(this, CCommand_Id39);              // 0x429b8a: mov dword [ebx], 0x483e54
        setClass(this, CCommand_Id23);              // 0x429b90: mov dword [ebx], 0x483a60 (CCommand_Id23, inlined)
        setClass(this, CCommandEx);              // 0x429b96: mov dword [ebx], 0x480bac (CCommandEx, inlined)
        this.destructCommand();                     // 0x429b9c..0x429b9e: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x429ba3..0x429ba7: test byte [ebp+8], 1; je 0x429bb2
          sub_46af0c(this);                   // 0x429ba9..0x429baf: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                            // 0x429bb2: mov eax, ebx
    }

    // Port of sub_4292e0 — PseudoC-result/sub_4292e0.c; ghidra fcn.004292e0.c; disasm 0x4292e0
    // ctor: thiscall (this, world, s1, s2, s3), ret 0x10 (0x429372).
    /** Constructor (CCommand_Id39). */
    initCommandId39(world: any, arg3: any, arg4: any, arg5: any): any {
      // 0x4292ef..0x4292f1: push 3; push esi  (stay on the stack as sub_4284b0's 3rd/4th slots)
      // 0x4292f2..0x4292f6: ecx = esi; call [vt+0x12c] (CCharacter/CCop sub_424120, plain `ret` 0x424130: no stack slot)
      // s1 is always a CCharacter: the only caller (0x42c494) is sub_42c1f6 = CCharacter vt+0xc0, passing its own
      // `this` (esi). Building classes' slot +0x12c (sub_439320) is `ret 4` and would shift the slots, but is not reached.
      const eax_1 = arg3.getHostObject();
      // 0x4292fc..0x429302: push eax; push [ebp+8]; ecx = this; call sub_4284b0 (ret 0x10)
      //                     -> (world, s1->vt[0x12c](), s1, mode 3)
      this.initCommandId23(world, eax_1, arg3, 3);
      setClass(this, CCommand_Id39);                // 0x429307: mov dword [ebx], 0x483e54
      CCommand.prototype.freeArgLists.call(this);                       // 0x42930d..0x42930f: ecx = ebx; free the three heap buffers
      CCommand.prototype.allocArgLists.call(this, 1, 3, 1);              // 0x429314..0x42931c: push 1; push 3; push 1; ecx = ebx (n14=1, n18=3, n1c=1)
      const ax_1 = arg3.getObjectId();      // 0x429321..0x429325: ecx = esi; call [vt+8] (returns ax)
      this.field_0x14[0] = (ax_1 << 16) >> 16;   // 0x429328..0x42932b: mov word [[ebx+0x14]], ax
      const ax_2 = arg5.getObjectId();      // 0x42932e..0x429332: ecx = edi; call [vt+8]
      // 0x429335..0x42933d: lea ecx,[ebx+0x18] (local alias, saved in [ebp-4]); mov word [[ebx+0x18]], ax
      this.field_0x18[0] = (ax_2 << 16) >> 16;
      const ax_3 = arg4.getObjectId();    // 0x429340..0x429345: ecx = [ebp+0x10]; call [vt+8]
      this.field_0x18[1] = (ax_3 << 16) >> 16;   // 0x429348..0x42934d: mov word [[ebx+0x18]+2], ax
      const ax_4 = arg5.getObjectId();      // 0x429351..0x429355: ecx = edi; call [vt+8]
      this.field_0x18[2] = (ax_4 << 16) >> 16;   // 0x429358..0x42935d: mov word [[ebx+0x18]+4], ax
      this.field_0x1c[0] = 3;                 // 0x429361..0x429364: mov dword [[ebx+0x1c]], 3
      return this;                            // 0x42936a: mov eax, ebx
    }

    // Port of sub_430450 — PseudoC-result/sub_430450.c; ghidra fcn.00430450.c; disasm 0x430450
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430467).
    /** Default constructor (CCommand_Id39). */
    initCommandId39Default(): any {
      this.initCommandId23Default();                       // 0x430456..0x430458: ecx = ebx; CCommand_Id23 default ctor
      setClass(this, CCommand_Id39);                // 0x43045d: mov dword [ebx], 0x483e54
      return this;                            // 0x430463: mov eax, ebx
    }
}

