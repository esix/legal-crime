// CControl_Id06 — vtable 0x4762f0, base CControl 0x475ec4, size 0x18, factory id 6
// (ControlsCommands.md §2.9 / §0). Fields: +0x10 int16, +0x14 int32.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
// </imports>

// vtable 0x4762f0
export class CControl_Id06 extends CControl {
    // Port of sub_404808 — PseudoC-result/sub_404808.c; ghidra fcn.00404808.c (absent); disasm 0x404808
    // vtable slot +0x50 (type id). ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack
    // inputs, plain `ret`. Returns al only.
    getFactoryId(): any {
      return 0x6;                             // 0x40480b: mov al, 0x6
    }

    // Port of sub_404810 — PseudoC-result/sub_404810.c; ghidra fcn.00404810.c (absent); disasm 0x404810
    // vtable slot +0x2c (Execute); thiscall (this, s0), ret 4 (0x40482d). s0 is never read.
    // The `push eax` @0x404813 only reserves the local [ebp-0x4] (= this spill @0x404814); eax is not a param.
    onTimerEvent(eventCode: any): any {
      // 0x404817..0x404820: push dword [this+0x14] (int32); ecx = [this+0x8] (world); call sub_43b500 (ret 4)
      this.field_0x8.addNetworkPlayer(this.field_0x14);
      return 1;                               // 0x404825: mov eax, 0x1
    }

    // Port of sub_404830 — PseudoC-result/sub_404830.c; ghidra fcn.00404830.c (absent); disasm 0x404830
    // vtable slot +0x4c (Write); thiscall (this, stream), ret 4 (0x404859).
    writeToStream(stream: any): any {
      // 0x40483b..0x404845: push dword [this+0x10] (int16 field, widened push; stream slot +0x0c writes int16
      //                     — decision X1: narrow read); ecx = ebx; call [vt+0xc]
      stream.writeInt16(this.field_0x10);
      // 0x404848..0x404852: push dword [this+0x14] (int32); ecx = ebx; call [vt+0x10] (stream writes int32)
      return stream.writeInt32(this.field_0x14); // eax = result of the last call (0x404855..0x404859)
    }

    // Port of sub_404860 — PseudoC-result/sub_404860.c; ghidra fcn.00404860.c (absent); disasm 0x404860
    // vtable slot +0x48 (Read); thiscall (this, stream), ret 4 (0x40488b).
    readFromStream(stream: any): any {
      // 0x40486b..0x404876: push this+0x10 (&int16 field); ecx = ebx; call [vt+0x10] (stream reads int16*)
      stream.readInt16(ref(this, 'field_0x10'));
      // 0x404879..0x404884: push this+0x14 (&int32 field); ecx = ebx; call [vt+0x14] (stream reads int32*)
      return stream.readInt32(ref(this, 'field_0x14')); // eax = result of the last call (0x404887..0x40488b)
    }

    // Port of sub_404890 — PseudoC-result/sub_404890.c; ghidra fcn.00404890.c (absent); disasm 0x404890
    // default ctor (factory id 6, sub_42fee2): ecx = this, plain `ret` (0x4048ba).
    /** Default constructor (CControl_Id06). */
    initControlId06Default(): any {
      this.initFactoryObject();                       // 0x404896..0x404898: ecx = ebx; call sub_404ba0 (CFactoryObject ctor)
      setClass(this, CControl);                // 0x40489d: mov dword [ebx], 0x475ec4 (CControl)
      setClass(this, CControl_Id06);                // 0x4048a3: mov dword [ebx], 0x4762f0 (CControl_Id06)
      this.field_0x10 = 0;                    // 0x4048a9: mov word [ebx+0x10], 0x0
      this.field_0x14 = 0;                    // 0x4048af: mov dword [ebx+0x14], 0x0
      return this;                            // 0x4048b6: mov eax, ebx
    }

    // Port of sub_4048c0 — PseudoC-result/sub_4048c0.c; ghidra fcn.004048c0.c (absent); disasm 0x4048c0
    // ctor: thiscall (this, b), ret 4 (0x4048e9).
    /** Constructor (CControl_Id06). */
    initControlId06Single(arg2: any): any {
      this.initFactoryObject();                       // 0x4048c6..0x4048c8: ecx = ebx; call sub_404ba0 (CFactoryObject ctor)
      setClass(this, CControl);                // 0x4048cd: mov dword [ebx], 0x475ec4 (CControl)
      setClass(this, CControl_Id06);                // 0x4048d3: mov dword [ebx], 0x4762f0 (CControl_Id06)
      this.field_0x10 = 0;                    // 0x4048d9: mov word [ebx+0x10], 0x0
      this.field_0x14 = arg2 | 0;             // 0x4048df..0x4048e2: mov eax, [ebp+0x8]; mov dword [ebx+0x14], eax
      return this;                            // 0x4048e5: mov eax, ebx
    }

    // Port of sub_4048f0 — PseudoC-result/sub_4048f0.c; ghidra fcn.004048f0.c (absent); disasm 0x4048f0
    // ctor: thiscall (this, a, b), ret 8 (0x40491b).
    /** Constructor (CControl_Id06). */
    initControlId06(arg2: any, arg3: any): any {
      this.initFactoryObject();                       // 0x4048f6..0x4048f8: ecx = ebx; call sub_404ba0 (CFactoryObject ctor)
      setClass(this, CControl);                // 0x4048fd: mov dword [ebx], 0x475ec4 (CControl)
      setClass(this, CControl_Id06);                // 0x404903: mov dword [ebx], 0x4762f0 (CControl_Id06)
      this.field_0x10 = (arg2 << 16) >> 16;   // 0x404909..0x40490d: mov ax, word [ebp+0x8]; mov word [ebx+0x10], ax
      this.field_0x14 = arg3 | 0;             // 0x404911..0x404914: mov eax, [ebp+0xc]; mov dword [ebx+0x14], eax
      return this;                            // 0x404917: mov eax, ebx
    }
}

