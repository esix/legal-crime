// CControl_Id05 — vtable 0x476284, base CControl 0x475ec4, size 0x14, factory id 5
// (ControlsCommands.md §2.8 / §0). Fields: +0x10 int8.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { ref } from "../runtime/mem.js";
import { CControl, setClass, randomBelow } from "./classes.ts";
// </imports>

// vtable 0x476284
export class CControl_Id05 extends CControl {
    // Port of sub_404756 — PseudoC-result/sub_404756.c; ghidra fcn.00404756.c (absent); disasm 0x404756
    // vtable slot +0x50 (type id). No stack inputs, plain `ret`. Returns al only. ecx is not read, but as a
    // vtable-slot target it takes ecx first (_conventions.md §7a Q1; _abi.json vslot_ecx_added).
    getFactoryId(): any {
      return 0x5;                             // 0x404759: mov al, 0x5
    }

    // Port of sub_404760 — PseudoC-result/sub_404760.c; ghidra fcn.00404760.c (absent); disasm 0x404760
    // vtable slot +0x2c (Execute); thiscall (this, s0), ret 4 (0x404785). s0 is never read.
    onTimerEvent(eventCode: any): any {
      // 0x404766..0x40476e: push 0x7fff; ecx = [ebx+0x8]; call sub_43b187 (ret 4). sub_43b187 never reads ecx
      // (0x43b187..0x43b199: rand() % (movsx word [ebp+8])), so the world pointer is not one of its params.
      // Its result (eax) is discarded.
      randomBelow(0x7fff);
      // 0x404773..0x404779: push dword [ebx+0x10] (int8 field, widened push; sub_43b460 reads byte [ebp+8]
      //                     @0x43b46b — decision X1: narrow read); ecx = [ebx+0x8] (world); call sub_43b460 (ret 4)
      this.world.beginLockstepTurn(this.lockstepTurn);
      return 1;                               // 0x40477e: mov eax, 0x1
    }

    // Port of sub_404788 — PseudoC-result/sub_404788.c; ghidra fcn.00404788.c (absent); disasm 0x404788
    // vtable slot +0x4c (Write); thiscall (this, stream), ret 4 (0x4047a0).
    // The `push eax` @0x40478b only reserves the local [ebp-0x4] (= this spill); eax is not a param.
    writeToStream(stream: any): any {
      // 0x40478f..0x40479a: push dword [this+0x10] (int8 field, widened push; stream slot +0x08 reads
      //                     `movsx byte [ebp+8]` @0x405407 — decision X1); ecx = [ebp+0x8]; call [vt+0x8]
      return stream.writeInt8(this.lockstepTurn); // eax = result of the call (0x40479d..0x4047a0)
    }

    // Port of sub_4047a3 — PseudoC-result/sub_4047a3.c; ghidra fcn.004047a3.c (absent); disasm 0x4047a3
    // vtable slot +0x48 (Read); thiscall (this, stream), ret 4 (0x4047bc).
    readFromStream(stream: any): any {
      // 0x4047aa..0x4047b6: push this+0x10 (&int8 field); ecx = [ebp+0x8]; call [vt+0x18] (stream reads int8*)
      return stream.readInt8(ref(this, 'field_0x10')); // eax = result of the call (0x4047b9..0x4047bc)
    }

    // Port of sub_4047c0 — PseudoC-result/sub_4047c0.c; ghidra fcn.004047c0.c (absent); disasm 0x4047c0
    // default ctor (factory id 5, sub_42fec2): ecx = this, plain `ret` (0x4047e1).
    /** Default constructor (CControl_Id05). */
    initControlId05Default(): any {
      this.initFactoryObject();                       // 0x4047c6..0x4047c8: ecx = ebx; call sub_404ba0 (CFactoryObject ctor)
      setClass(this, CControl);                // 0x4047cd: mov dword [ebx], 0x475ec4 (CControl)
      setClass(this, CControl_Id05);                // 0x4047d3: mov dword [ebx], 0x476284 (CControl_Id05)
      this.lockstepTurn = 0;                    // 0x4047d9: mov byte [ebx+0x10], 0x0
      return this;                            // 0x4047dd: mov eax, ebx
    }

    // Port of sub_4047e2 — PseudoC-result/sub_4047e2.c; ghidra fcn.004047e2.c (absent); disasm 0x4047e2
    // ctor: thiscall (this, a), ret 4 (0x404805).
    /** Constructor (CControl_Id05). */
    initControlId05(arg2: any): any {
      this.initFactoryObject();                       // 0x4047e8..0x4047ea: ecx = ebx; call sub_404ba0 (CFactoryObject ctor)
      setClass(this, CControl);                // 0x4047ef: mov dword [ebx], 0x475ec4 (CControl)
      setClass(this, CControl_Id05);                // 0x4047f5: mov dword [ebx], 0x476284 (CControl_Id05)
      this.lockstepTurn = (arg2 << 24) >> 24;   // 0x4047fb..0x4047fe: mov al, byte [ebp+0x8]; mov byte [ebx+0x10], al
      return this;                            // 0x404801: mov eax, ebx
    }
}

