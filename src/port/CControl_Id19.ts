// CControl_Id19 — vtable 0x485964, base CControl_Id07 0x47635c, size 0x18, factory id 0x13
// (ControlsCommands.md §2.11). No own fields: +0x10 int32, +0x14 int16 inherited from CControl_Id07.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { lo16u } from "../runtime/mem.js";
import { CControl_Id07, setClass, sub_404c80, sub_43b1a0 } from "./classes.ts";
// </imports>

// vtable 0x485964
export class CControl_Id19 extends CControl_Id07 {
    // Port of sub_404a10 — PseudoC-result/sub_404a10.c; ghidra fcn.00404a10.c (absent); disasm 0x404a10
    // vtable slot +0x50 (type id). No stack inputs; ecx is not read but is the first param (vtable-slot
    // target, _conventions.md §7a Q1). Returns al only.
    getFactoryId(): any {
      return 0x13;                            // 0x404a13: mov al, 0x13
    }

    // Port of sub_404a17 — PseudoC-result/sub_404a17.c; ghidra fcn.00404a17.c (absent); disasm 0x404a17
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x404a53). s0 is never read.
    // [ebp-4] = &this->+0x08; the world pointer is re-loaded from it before every call.
    onTimerEvent(eventCode: any): any {
      // 0x404a1e..0x404a26: eax = &this->+8; ecx = *eax; call sub_404c00 (returns ax only)
      const ax = this.field_0x8.getLocalPlayerNumber();
      if (lo16u(ax) === lo16u(this.field_0x14)) {                   // 0x404a2b..0x404a2f: cmp ax, word [ebx+0x14]; jne 0x404a4a (16-bit equality)
        const eax = sub_404c80(this.field_0x8);                     // 0x404a31..0x404a36: ecx = *[ebp-4]; call sub_404c80
        if ((eax | 0) === (this.field_0x10 | 0)) {                  // 0x404a3b..0x404a3e: cmp eax, dword [ebx+0x10]; jne 0x404a4a
          sub_43b1a0(this.field_0x8);                               // 0x404a40..0x404a45: ecx = *[ebp-4]; call sub_43b1a0
        }
      }
      return 1;                                                     // 0x404a4a: mov eax, 0x1
    }

    // Port of sub_4302a0 — PseudoC-result/sub_4302a0.c; ghidra fcn.004302a0.c; disasm 0x4302a0
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x4302b7).
    /** Default constructor (CControl_Id19). */
    initControlId19Default(): any {
      this.initControlId07Default();                       // 0x4302a4..0x4302a8: ecx = this; CControl_Id07 default ctor
      setClass(this, CControl_Id19);                // 0x4302ad: mov dword [ebx], 0x485964
      return this;                            // 0x4302b3: mov eax, ebx
    }

    // Port of sub_43c340 — PseudoC-result/sub_43c340.c; ghidra fcn.0043c340.c; disasm 0x43c340
    // ctor: thiscall (this, a, b), ret 8 (0x43c35d). Both stack slots are forwarded unchanged.
    /** Constructor (CControl_Id19). */
    initControlId19(arg2: any, arg3: any): any {
      this.initControlId07(arg2, arg3);           // 0x43c346..0x43c34e: push [ebp+0xc]; push [ebp+8]; ecx = this; CControl_Id07 ctor(a, b)
      setClass(this, CControl_Id19);                // 0x43c353: mov dword [ebx], 0x485964
      return this;                            // 0x43c359: mov eax, ebx
    }
}

