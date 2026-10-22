// CCommand_Id34 — vtable 0x483d24, base CCommand_Id23 0x483a60, size 0x64, factory id 0x22
// (ControlsCommands.md §3.5). Own field: +0x60 int16 counter (sign undetermined; only equality /
// increment / pass-through). Parameters live in the CCommand heap buffers (§3.1.1, "as Id23", mode 2).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { localRef } from "../runtime/mem.js";
import { fcomSW, fromDouble, fromInt32 } from "../runtime/x87.js";
import { sub_402cb0, sub_403430 } from "./CPtr.js";
import { CCommandEx, CCommand_Id23, setClass } from "./classes.ts";
import { sub_46af0c } from "./crt.js";
import { sub_416790 } from "./free_40f126.js";
// </imports>

// vtable 0x483d24
export class CCommand_Id34 extends CCommand_Id23 {
    // Port of sub_428c11 — PseudoC-result/sub_428c11.c; ghidra fcn.00428c11.c (absent); disasm 0x428c11
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` (0x428cd4), no stack slots.
    // [ebp-4] = &this->field_0x28 (0x428c1a/0x428c21); the actor pointer is re-read through it at every use.
    finishCommand(): any {
      // 0x428c1a..0x428c24: ecx = this->field_0x28 (actor); call [vt+0x54]
      if (!this.field_0x28.isAlive()) {   // 0x428c27..0x428c29: test eax, eax; je 0x428cc9
        return super.finishCommand();              // 0x428cc9..0x428ccb: ecx = ebx; call sub_4286f0 (eax = its result)
      }
      const eax_2 = this.field_0x2c;          // 0x428c2f: eax = [ebx+0x2c] (target)
      if (!eax_2) {                           // 0x428c32..0x428c34: test eax, eax; je 0x428cc9
        return super.finishCommand();              // 0x428cc9..0x428ccb
      }
      // [ebp-0x10]: uninitialised float local, written by the callee (CCharacter slot +0x100 = sub_4387f6:
      // `fstp dword [eax]` with eax = [ebp+8] @0x438865..0x438868, returns that pointer).
      const var_10 = localRef(0);
      // 0x428c3a..0x428c46: push eax (target); lea eax,[ebp-0x10]; push eax; ecx = actor; call [vt+0x100]
      const eax_4 = this.field_0x28.getDistanceTo(var_10, eax_2);
      const st1 = fromDouble(eax_4.get());    // 0x428c4c: fld dword [eax] (float32 value, exact; §12a)
      const st0 = fromInt32(1);               // 0x428c4e: fld1
      // 0x428c50..0x428c54: fcompp (compare ST0 = 1.0 with ST1 = value, pop both); fnstsw ax; sahf
      const sw = fcomSW(st0, st1);
      // 0x428c55: jb 0x428cc9 — CF = C0, set when 1.0 < value or unordered.
      if ((sw & 0x100) !== 0) {
        return super.finishCommand();              // 0x428cc9..0x428ccb
      }
      // 0x428c57..0x428c64: push dword [ebx+0x60]; push dword [actor]; ecx = [ebx+0x2c] (target); call [vt+0x164]
      // The +0x60 push is an argument-widening read: CBusinessBuilding sub_422fb4 reads `word [ebp+0xc]`
      // (0x422fc5). CCharacter sub_42a8e1 is `ret 4` (0x42a9c8) and CCop sub_423e80 is plain `ret` (0x423e89):
      // for those the unconsumed slot(s) stay on the stack until `mov esp, ebp` (0x428cd1) and are never read.
      if (this.field_0x2c.attemptCapture(this.field_0x28, this.field_0x60)) {  // 0x428c6a..0x428c6c: test eax; jne 0x428cc9
        return super.finishCommand();              // 0x428cc9..0x428ccb
      }
      this.field_0x60 = ((this.field_0x60 + 1) << 16) >> 16;   // 0x428c6e: inc word [ebx+0x60]
      // 0x428c72..0x428c7c: push dword [ebx+0x2c]; ecx = actor; call [vt+0x104]
      this.field_0x28.attack(this.field_0x2c);
      // 0x428c82..0x428c89: ecx = actor; call [vt+0x54]
      const eax_6 = this.field_0x28.isAlive();
      if (!eax_6) {                           // 0x428c8c..0x428c8e: test eax, eax; je 0x428cd0
        return eax_6;                         // 0x428cd0..0x428cd4: eax = 0
      }
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr (decision X2 / X3)
      // 0x428c90..0x428c9e: lea eax,[ebp-0xc]; push eax; ecx = [ebx+8] (world); call sub_43c150 (ret 4);
      //                     ecx = eax; call sub_403430 (returns *ptr)
      const eax_7 = sub_403430(this.field_0x8.copyGameTimeTo(var_c));
      // 0x428ca3..0x428cac: push eax; call sub_416790 (no inputs, returns 0x3c); mov ecx, eax; pop eax; add eax, ecx
      const eax_8 = (eax_7 + sub_416790()) | 0;
      // 0x428cae..0x428cb7: push eax; lea ecx,[ebp-8]; call sub_402cb0 (ret 4); push dword [eax]
      const var_1c = sub_402cb0(var_8, eax_8).field_0x0;
      // 0x428cb9..0x428cc2: push 0x3ea; push ebx; ecx = [ebx+8] (world); call sub_43af10 (ret 0xc)
      return this.field_0x8.scheduleEvent(this, 0x3ea, var_1c);  // 0x428cc7: jmp 0x428cd0 (eax = its result)
    }

    // Port of sub_428cd5 — PseudoC-result/sub_428cd5.c; ghidra fcn.00428cd5.c (absent); disasm 0x428cd5
    // fastcall (ecx = this), plain `ret` (0x428ced), no stack slots.
    cancelCommand(): any {
      this.field_0x8.unregisterObject(this);       // 0x428cdb..0x428cdf: push ebx; ecx = [ebx+8] (world); call sub_43ab50 (ret 4)
      return super.finishCommand();                // 0x428ce4..0x428ce6: ecx = ebx; call sub_4286f0 (eax = its result)
    }

    // Port of sub_429a50 — PseudoC-result/sub_429a50.c; ghidra fcn.00429a50.c (absent); disasm 0x429a50
    // vtable slot +0x50 (type id). No stack inputs; ecx is not read but is the first param (vtable-slot
    // target, _conventions.md §7a Q1). Returns al only.
    getFactoryId(): any {
      return 0x22;                            // 0x429a53: mov al, 0x22
    }

    // Port of sub_429a60 — PseudoC-result/sub_429a60.c; ghidra fcn.00429a60.c (absent); disasm 0x429a60
    // deleting dtor; thiscall (this, flags), ret 4 (0x429a96).
    destroyCommand(flags: any): any {
      if (this) {                             // 0x429a66..0x429a68: test ebx, ebx; je 0x429a92
        setClass(this, CCommand_Id34);              // 0x429a6a: mov dword [ebx], 0x483d24
        setClass(this, CCommand_Id23);              // 0x429a70: mov dword [ebx], 0x483a60 (CCommand_Id23, inlined)
        setClass(this, CCommandEx);              // 0x429a76: mov dword [ebx], 0x480bac (CCommandEx, inlined)
        this.destructCommand();                     // 0x429a7c..0x429a7e: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x429a83..0x429a87: test byte [ebp+8], 1; je 0x429a92
          sub_46af0c(this);                   // 0x429a89..0x429a8f: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                            // 0x429a92: mov eax, ebx
    }

    // Port of sub_429aa0 — PseudoC-result/sub_429aa0.c; ghidra fcn.00429aa0.c (absent); disasm 0x429aa0
    // vtable slot +0x94; fastcall (ecx = this), plain `ret` (0x429ab1). Returns ax only (word [this+0x60]);
    // the upper 16 bits of eax are the upper half of `this` (0x429aa7: eax = this) — a caller that uses
    // them would need an UNVERIFIED note there.
    /** Returns the failed-attempt counter (+0x60). */
    getAttemptCount(): any {
      return this.field_0x60;                 // 0x429aaa: mov ax, word [eax+0x60]
    }

    // Port of sub_429ac0 — PseudoC-result/sub_429ac0.c; ghidra fcn.00429ac0.c (absent); disasm 0x429ac0
    // vtable slot +0x98; thiscall (this, value), ret 4 (0x429ad5).
    /** Sets the failed-attempt counter (+0x60). */
    setAttemptCount(count: any): any {
      this.field_0x60 = (count << 16) >> 16;   // 0x429ac7..0x429ace: ax = word [ebp+8]; mov word [ecx+0x60], ax
      // ax-only: ax = word s0; the upper 16 bits of eax are the caller's stale eax.
      return this.field_0x60;
    }

    // Port of sub_428bc8 — PseudoC-result/sub_428bc8.c; ghidra fcn.00428bc8.c; disasm 0x428bc8
    // ctor: thiscall (this, world, target, actor), ret 0xc (0x428bf0).
    /** Constructor (CCommand_Id34). */
    initCommandId34(world: any, target: any, actor: any): any {
      // 0x428bce..0x428bdb: push 2; push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]; ecx = this;
      //                     call sub_4284b0 (CCommand_Id23 ctor, ret 0x10) -> (world, target, actor, mode 2)
      this.initCommandId23(world, target, actor, 2);
      setClass(this, CCommand_Id34);                // 0x428be0: mov dword [ebx], 0x483d24
      this.field_0x60 = 0;                    // 0x428be6: mov word [ebx+0x60], 0
      return this;                            // 0x428bec: mov eax, ebx
    }

    // Port of sub_428bf3 — PseudoC-result/sub_428bf3.c; ghidra fcn.00428bf3.c; disasm 0x428bf3
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x428c10).
    /** Default constructor (CCommand_Id34). */
    initCommandId34Default(): any {
      this.initCommandId23Default();                       // 0x428bf9..0x428bfb: ecx = this; CCommand_Id23 default ctor
      setClass(this, CCommand_Id34);                // 0x428c00: mov dword [ebx], 0x483d24
      this.field_0x60 = 0;                    // 0x428c06: mov word [ebx+0x60], 0
      return this;                            // 0x428c0c: mov eax, ebx
    }

    vt94(...args: any[]): any { return (this as any).getAttemptCount(...args); }   // call sites not yet resolved

    vt98(...args: any[]): any { return (this as any).setAttemptCount(...args); }   // call sites not yet resolved
}
