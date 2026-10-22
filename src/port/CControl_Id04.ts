// CControl_Id04 — vtable 0x476218, base CControl 0x475ec4, size 0x14, factory id 4
// (ControlsCommands.md §2.7 / §0). Fields: +0x10 int16, +0x12 int8.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
// </imports>

// vtable 0x476218
export class CControl_Id04 extends CControl {
    // Port of sub_404680 — PseudoC-result/sub_404680.c; ghidra fcn.00404680.c (absent); disasm 0x404680
    // vtable slot +0x50 (type id). No stack inputs, plain `ret`. ecx is not read but is the first param
    // (vtable-slot target, _conventions.md §7a Q1). Returns al only.
    getFactoryId(): any {
      return 0x4;                             // 0x404683: mov al, 0x4
    }

    // Port of sub_404687 — PseudoC-result/sub_404687.c; ghidra fcn.00404687.c (absent); disasm 0x404687
    // vtable slot +0x2c (Execute); thiscall (this, s0), ret 4 (0x4046a2). s0 is never read.
    onTimerEvent(eventCode: any): any {
      // 0x40468d: push dword [ebx+0x12] (int8 field, widened push reading +0x12..+0x15, 2 bytes past the
      //           0x14-byte object; sub_43b3e1 reads only byte [ebp+0xc] @0x43b3f8 — decision X1: narrow read)
      // 0x404690: push dword [ebx+0x10] (int16 field, widened push; sub_43b3e1 never reads [ebp+0x8])
      // 0x404693..0x404696: ecx = [ebx+0x8] (world); call sub_43b3e1 (ret 8)
      this.world.acknowledgeSyncPhase(this.senderPlayerNumber, this.syncPhase);
      return 1;                               // 0x40469b: mov eax, 0x1
    }

    // Port of sub_4046a5 — PseudoC-result/sub_4046a5.c; ghidra fcn.004046a5.c (absent); disasm 0x4046a5
    // vtable slot +0x4c (Write); thiscall (this, stream), ret 4 (0x4046ce).
    // The `push eax` @0x4046a8 only reserves the local [ebp-0x4] (= this spill @0x4046aa); eax is not a param.
    writeToStream(stream: any): any {
      // 0x4046b0..0x4046ba: push dword [this+0x10] (int16 field, widened push; stream slot +0x0c writes int16
      //                     — ControlsCommands.md "Write side"); ecx = ebx; call [vt+0xc]
      stream.writeInt16(this.senderPlayerNumber);
      // 0x4046bd..0x4046c7: push dword [this+0x12] (int8 field, widened push reading 2 bytes past the object end;
      //                     stream slot +0x08 reads only `movsx byte [ebp+8]` @0x405407 — decision X1); call [vt+0x8]
      return stream.writeInt8(this.syncPhase); // eax = result of the last call (0x4046ca..0x4046ce: no eax write)
    }

    // Port of sub_4046d1 — PseudoC-result/sub_4046d1.c; ghidra fcn.004046d1.c (absent); disasm 0x4046d1
    // vtable slot +0x48 (Read); thiscall (this, stream), ret 4 (0x4046fc).
    readFromStream(stream: any): any {
      // 0x4046dc..0x4046e7: push this+0x10 (&int16 field); ecx = ebx; call [vt+0x10] (stream reads int16*)
      stream.readInt16(ref(this, 'field_0x10'));
      // 0x4046ea..0x4046f5: push this+0x12 (&int8 field); ecx = ebx; call [vt+0x18] (stream reads int8*)
      return stream.readInt8(ref(this, 'field_0x12')); // eax = result of the last call (0x4046f8..0x4046fc)
    }

    // Port of sub_404700 — PseudoC-result/sub_404700.c; ghidra fcn.00404700.c (absent); disasm 0x404700
    // default ctor (factory id 4, sub_42fea2): ecx = this, plain `ret` (0x404727).
    /** Default constructor (CControl_Id04). */
    initControlId04Default(): any {
      this.initFactoryObject();                       // 0x404706..0x404708: ecx = ebx; call sub_404ba0 (CFactoryObject ctor)
      setClass(this, CControl);                // 0x40470d: mov dword [ebx], 0x475ec4 (CControl)
      setClass(this, CControl_Id04);                // 0x404713: mov dword [ebx], 0x476218 (CControl_Id04)
      this.senderPlayerNumber = 0;                    // 0x404719: mov word [ebx+0x10], 0x0
      this.syncPhase = 0;                    // 0x40471f: mov byte [ebx+0x12], 0x0
      return this;                            // 0x404723: mov eax, ebx
    }

    // Port of sub_404728 — PseudoC-result/sub_404728.c; ghidra fcn.00404728.c (absent); disasm 0x404728
    // ctor: thiscall (this, a, b), ret 8 (0x404753).
    /** Constructor (CControl_Id04). */
    initControlId04(arg2: any, arg3: any): any {
      this.initFactoryObject();                       // 0x40472e..0x404730: ecx = ebx; call sub_404ba0 (CFactoryObject ctor)
      setClass(this, CControl);                // 0x404735: mov dword [ebx], 0x475ec4 (CControl)
      setClass(this, CControl_Id04);                // 0x40473b: mov dword [ebx], 0x476218 (CControl_Id04)
      this.senderPlayerNumber = (arg2 << 16) >> 16;   // 0x404741..0x404745: mov ax, word [ebp+0x8]; mov word [ebx+0x10], ax
      this.syncPhase = (arg3 << 24) >> 24;   // 0x404749..0x40474c: mov al, byte [ebp+0xc]; mov byte [ebx+0x12], al
      return this;                            // 0x40474f: mov eax, ebx
    }
}

