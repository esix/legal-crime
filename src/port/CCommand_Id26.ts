// CCommand_Id26 — vtable 0x483b80, base CCommand 0x483830, size 0x28, factory id 0x1a
// (ControlsCommands.md §3.12 / §3.1.1). No own fields; parameters live in the CCommand heap buffers:
// +0x1c int32[5] = __ftol(float[i] * 1000.0f), read back as fild / 1000.0f.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { ro_f32 } from "../runtime/image.js";
import { div, fromDouble, fromInt32, mul, toFloat32 } from "../runtime/x87.js";
import { CCommand, setClass } from "./classes.ts";
import { crtFtol, crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x483b80
export class CCommand_Id26 extends CCommand {
    // Port of sub_428851 — PseudoC-result/sub_428851.c; ghidra fcn.00428851.c (absent); disasm 0x428851
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x428874 / 0x4288bd). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: any): any {
      const esi = this.getIssuingPlayer();    // 0x42885b..0x428863: ecx = [ebp-4]; call [vt+0x78] (GetPlayer); esi = eax
      if (!esi) {                             // 0x428865..0x428867: test esi, esi; jne 0x428877
        return 1;                             // 0x428869: mov eax, 1
      }
      let ebx: any = 0;                            // 0x428877: xor ebx, ebx (upper 16 bits stay 0; bx = loop index)
      // 0x428879..0x42887c: edi = &this->field_0x1c (re-read through [edi] each iteration)
      do {
        const ecx = (ebx << 16) >> 16;        // 0x42887f: movsx ecx, bx
        // 0x428882..0x428884: edx = [edi]; fild dword [edx+4*ecx]
        // 0x428887: fdiv dword [0x48381c] (1000.0f, read-only)
        const st0 = div(fromInt32(this.field_0x1c[ecx]), fromDouble(ro_f32(0x48381c)));
        const s1 = toFloat32(st0);            // 0x42888d..0x428890: sub esp, 4; fstp dword [esp] (float32 stack slot)
        // 0x428894..0x428899: push ebx (dword, = bx zero-extended); ecx = esi; call [vt+0xb4] (player, index, value)
        esi.setBribeShare(ebx, s1);
        ebx = (ebx + 1) & 0xffff;             // 0x42889f: inc bx
      } while (ebx < 5);                      // 0x4288a1..0x4288a5: cmp bx, 5; jb 0x42887f (unsigned)
      this.finishCommand();                // 0x4288a7..0x4288ac: ecx = [ebp-4]; call [vt+0x88]
      return 1;                               // 0x4288b2: mov eax, 1
    }

    // Port of sub_429990 — PseudoC-result/sub_429990.c; ghidra fcn.00429990.c (absent); disasm 0x429990
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x1a;                            // 0x429993: mov al, 0x1a
    }

    // Port of sub_4299a0 — PseudoC-result/sub_4299a0.c; ghidra fcn.004299a0.c (absent); disasm 0x4299a0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x4299ca).
    destroyCommand(flags: any): any {
      if (this) {                             // 0x4299a6..0x4299a8: test ebx, ebx; je 0x4299c6
        setClass(this, CCommand_Id26);              // 0x4299aa: mov dword [ebx], 0x483b80
        this.destructCommand();                     // 0x4299b0..0x4299b2: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x4299b7..0x4299bb: test byte [ebp+8], 1; je 0x4299c6
          crtOperatorDelete(this);                   // 0x4299bd..0x4299c3: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                            // 0x4299c6: mov eax, ebx
    }

    // Port of sub_4287f0 — PseudoC-result/sub_4287f0.c; ghidra fcn.004287f0.c; disasm 0x4287f0
    // ctor: thiscall (this, world, float *values), ret 8 (0x42884e). [ebp-4] = this.
    // arg3 = float[5] (callers: &CWorld.field_0x4d6 via sub_438540 @0x4384bc, local float[5] [ebp-0x14] @0x46242b).
    /** Constructor (CCommand_Id26). */
    initCommandId26(world: any, values: any): any {
      this.initCommand(world);                 // 0x4287fd..0x428803: push [ebp+8]; ecx = [ebp-4]; CCommand ctor(world)
      setClass(this, CCommand_Id26);                // 0x428808..0x42880b: ecx = [ebp-4]; mov dword [ecx], 0x483b80
      CCommand.prototype.allocArgLists.call(this, 0, 0, 5);              // 0x428811..0x428817: push 5; push 0; push 0; ecx = this (AllocBuffers n14=0, n18=0, n1c=5)
      let ebx: any = 0;                            // 0x42881c: xor ebx, ebx (bx = loop index)
      // 0x42881e..0x428821: esi = &this->field_0x1c (re-read through [esi] each iteration)
      do {
        const ecx = (ebx << 16) >> 16;        // 0x428824: movsx ecx, bx (index; shl 2 @0x428827 = float stride)
        // 0x42882a: fld dword [ecx+edi] (float32 value, exact; §12a); 0x42882d: fmul dword [0x48381c] (1000.0f, read-only)
        const st0 = mul(fromDouble(values[ecx]), fromDouble(ro_f32(0x48381c)));
        const eax = crtFtol(st0);          // 0x428833: call sub_469efb (__ftol, chop; preserves ecx)
        this.field_0x1c[ecx] = eax | 0;       // 0x428838..0x42883a: edx = [esi]; mov dword [ecx+edx], eax
        ebx = (ebx + 1) & 0xffff;             // 0x42883d: inc bx
      } while (ebx < 5);                      // 0x42883f..0x428843: cmp bx, 5; jb 0x428824 (unsigned)
      return this;                            // 0x428845: mov eax, [ebp-4]
    }

    // Port of sub_430360 — PseudoC-result/sub_430360.c; ghidra fcn.00430360.c; disasm 0x430360
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430379).
    /** Default constructor (CCommand_Id26). */
    initCommandId26Default(): any {
      this.initCommand(0);                    // 0x430366..0x43036a: push 0; ecx = ebx; CCommand ctor(world = 0)
      setClass(this, CCommand_Id26);                // 0x43036f: mov dword [ebx], 0x483b80
      return this;                            // 0x430375: mov eax, ebx
    }
}

