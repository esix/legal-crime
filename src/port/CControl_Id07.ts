// CControl_Id07 — vtable 0x47635c, base CControl 0x475ec4, size 0x18, factory id 7
// (ControlsCommands.md §2.10 / §0). Fields: +0x10 int32, +0x14 int16.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
// </imports>

// vtable 0x47635c
export class CControl_Id07 extends CControl {
    // Port of sub_404927 — PseudoC-result/sub_404927.c; ghidra fcn.00404927.c (absent); disasm 0x404927
    // vtable slot +0x50 (type id). No register/stack inputs (ecx not read), plain `ret` (0x40492d). Returns al only.
    // Vtable-slot target: takes ecx first although the body never reads it (_conventions.md §7a Q1).
    getFactoryId(): any {
      return 0x7;                             // 0x40492a: mov al, 0x7
    }

    // Port of sub_404930 — PseudoC-result/sub_404930.c; ghidra fcn.00404930.c (absent); disasm 0x404930
    // vtable slot +0x2c (Execute); thiscall (this, s0), ret 4 (0x40494b). s0 is never read.
    onTimerEvent(eventCode: any): any {
      // 0x404936: push dword [ebx+0x14] (int16 field, widened push; sub_43b5b0 reads word [ebp+0xc] @0x43b5c9
      //           — decision X1: narrow read)
      // 0x404939: push dword [ebx+0x10] (int32)
      // 0x40493c..0x40493f: ecx = [ebx+0x8] (world); call sub_43b5b0 (ret 8)
      this.world.assignLocalPlayerNumber(this.sessionId, this.playerNumber);
      return 1;                               // 0x404944: mov eax, 0x1
    }

    // Port of sub_404950 — PseudoC-result/sub_404950.c; ghidra fcn.00404950.c (absent); disasm 0x404950
    // vtable slot +0x4c (Write); thiscall (this, stream), ret 4 (0x404979).
    writeToStream(stream: any): any {
      // 0x40495b..0x404965: push dword [this+0x10] (int32); ecx = ebx; call [vt+0x10] (stream writes int32)
      stream.writeInt32(this.sessionId);
      // 0x404968..0x404972: push dword [this+0x14] (int16 field, widened push; stream slot +0x0c writes int16
      //                     — decision X1: narrow read); ecx = ebx; call [vt+0xc]
      return stream.writeInt16(this.playerNumber); // eax = result of the last call (0x404975..0x404979)
    }

    // Port of sub_404980 — PseudoC-result/sub_404980.c; ghidra fcn.00404980.c (absent); disasm 0x404980
    // vtable slot +0x48 (Read); thiscall (this, stream), ret 4 (0x4049ab).
    readFromStream(stream: any): any {
      // 0x40498b..0x404996: push this+0x10 (&int32 field); ecx = ebx; call [vt+0x14] (stream reads int32*)
      stream.readInt32(ref(this, 'field_0x10'));
      // 0x404999..0x4049a4: push this+0x14 (&int16 field); ecx = ebx; call [vt+0x10] (stream reads int16*)
      return stream.readInt16(ref(this, 'field_0x14')); // eax = result of the last call (0x4049a7..0x4049ab)
    }

    // Port of sub_4049b0 — PseudoC-result/sub_4049b0.c; ghidra fcn.004049b0.c (absent); disasm 0x4049b0
    // default ctor (factory id 7, sub_42ff02): ecx = this, plain `ret` (0x4049da).
    /** Default constructor (CControl_Id07). */
    initControlId07Default(): any {
      this.initFactoryObject();                       // 0x4049b6..0x4049b8: ecx = ebx; call sub_404ba0 (CFactoryObject ctor)
      setClass(this, CControl);                // 0x4049bd: mov dword [ebx], 0x475ec4 (CControl)
      setClass(this, CControl_Id07);                // 0x4049c3: mov dword [ebx], 0x47635c (CControl_Id07)
      this.sessionId = 0;                    // 0x4049c9: mov dword [ebx+0x10], 0x0
      this.playerNumber = 0;                    // 0x4049d0: mov word [ebx+0x14], 0x0
      return this;                            // 0x4049d6: mov eax, ebx
    }

    // Port of sub_4049e0 — PseudoC-result/sub_4049e0.c; ghidra fcn.004049e0.c (absent); disasm 0x4049e0
    // ctor: thiscall (this, a, b), ret 8 (0x404a0b).
    /** Constructor (CControl_Id07). */
    initControlId07(arg2: any, arg3: any): any {
      this.initFactoryObject();                       // 0x4049e6..0x4049e8: ecx = ebx; call sub_404ba0 (CFactoryObject ctor)
      setClass(this, CControl);                // 0x4049ed: mov dword [ebx], 0x475ec4 (CControl)
      setClass(this, CControl_Id07);                // 0x4049f3: mov dword [ebx], 0x47635c (CControl_Id07)
      this.sessionId = arg2 | 0;             // 0x4049f9..0x4049fc: mov eax, [ebp+0x8]; mov dword [ebx+0x10], eax
      this.playerNumber = (arg3 << 16) >> 16;   // 0x4049ff..0x404a03: mov ax, word [ebp+0xc]; mov word [ebx+0x14], ax
      return this;                            // 0x404a07: mov eax, ebx
    }
}

