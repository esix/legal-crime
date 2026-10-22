// CCommand_Id36 — vtable 0x485a64, base CCommand 0x483830, size 0x28, factory id 0x24
// (ControlsCommands.md §0 row 36 / §3.1.1). No own fields; parameter in the CCommand heap buffer
// +0x1c int32[1] = s2 (index 0..7 into the sound jump table of Execute).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { ro_u32 } from "../runtime/image.js";
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { playGameSound } from "./free_407e51.js";
// </imports>

// vtable 0x485a64
export class CCommand_Id36 extends CCommand {
    // Port of sub_430520 — PseudoC-result/sub_430520.c; ghidra fcn.00430520.c (absent); disasm 0x430520
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x24;                            // 0x430523: mov al, 0x24
    }

    // Port of sub_430530 — PseudoC-result/sub_430530.c; ghidra fcn.00430530.c (absent); disasm 0x430530
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x43055a).
    destroyCommand(flags: any): any {
      if (this) {                              // 0x430536..0x430538: test ebx, ebx; je 0x430556
        setClass(this, CCommand_Id36);               // 0x43053a: mov dword [ebx], 0x485a64
        this.destructCommand();                      // 0x430540..0x430542: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x430547..0x43054b: test byte [ebp+8], 1; je 0x430556
          crtOperatorDelete(this);                    // 0x43054d..0x430553: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                             // 0x430556: mov eax, ebx
    }

    // Port of sub_447962 — PseudoC-result/sub_447962.c (PseudoC shows only the tail, as "sub_4479e0");
    // ghidra fcn.00447962.c (absent); disasm 0x447962
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x4479f5). s0 is never read.
    onTimerEvent(eventCode: any): any {
      // 0x44796a..0x447970: eax = [ebp-4]; eax = [eax+0x1c]; ebx = [eax]
      const ebx = this.field_0x1c[0];
      // 0x447972..0x447975: cmp ebx, 7; ja 0x4479ec (unsigned)
      if (!((ebx >>> 0) > 7)) {
        // 0x447977: jmp dword [4*ebx + 0x48db54]. Table (image 0x48db54, 8 dwords):
        // 0x44797e, 0x44798c, 0x44799a, 0x4479a8, 0x4479b6, 0x4479c4, 0x4479d2, 0x4479e0
        switch (ro_u32(0x48db54 + 4 * ebx)) {
          case 0x44797e:
            playGameSound(0xb, 0);               // 0x44797e..0x447987: push 0; push 0xb; call sub_408a92; add esp, 8
            break;                            // 0x44798a: jmp 0x4479ec
          case 0x44798c:
            playGameSound(0xc, 0);               // 0x44798c..0x447995: push 0; push 0xc; call sub_408a92; add esp, 8
            break;                            // 0x447998: jmp 0x4479ec
          case 0x44799a:
            playGameSound(0xd, 0);               // 0x44799a..0x4479a3: push 0; push 0xd; call sub_408a92; add esp, 8
            break;                            // 0x4479a6: jmp 0x4479ec
          case 0x4479a8:
            playGameSound(0xe, 0);               // 0x4479a8..0x4479b1: push 0; push 0xe; call sub_408a92; add esp, 8
            break;                            // 0x4479b4: jmp 0x4479ec
          case 0x4479b6:
            playGameSound(0xf, 0);               // 0x4479b6..0x4479bf: push 0; push 0xf; call sub_408a92; add esp, 8
            break;                            // 0x4479c2: jmp 0x4479ec
          case 0x4479c4:
            playGameSound(0x10, 0);              // 0x4479c4..0x4479cd: push 0; push 0x10; call sub_408a92; add esp, 8
            break;                            // 0x4479d0: jmp 0x4479ec
          case 0x4479d2:
            playGameSound(0xa, 0);               // 0x4479d2..0x4479db: push 0; push 0xa; call sub_408a92; add esp, 8
            break;                            // 0x4479de: jmp 0x4479ec
          case 0x4479e0:
            playGameSound(0x16, 0);              // 0x4479e0..0x4479e9: push 0; push 0x16; call sub_408a92; add esp, 8
            break;                            // falls through to 0x4479ec
          default:
            // not reachable: the image table at 0x48db54 holds only the eight targets above
            throw new Error('sub_447962: unexpected jump target in table 0x48db54');
        }
      }
      return 1;                               // 0x4479ec: mov eax, 1
    }

    // Port of sub_4303f0 — PseudoC-result/sub_4303f0.c; ghidra fcn.004303f0.c; disasm 0x4303f0
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430409).
    /** Default constructor (CCommand_Id36). */
    initCommandId36Default(): any {
      this.initCommand(0);                     // 0x4303f6..0x4303fa: push 0; ecx = ebx; CCommand ctor(world = 0)
      setClass(this, CCommand_Id36);                 // 0x4303ff: mov dword [ebx], 0x485a64
      return this;                             // 0x430405: mov eax, ebx
    }

    // Port of sub_447930 — PseudoC-result/sub_447930.c; ghidra fcn.00447930.c; disasm 0x447930
    // ctor: thiscall (this, world, value), ret 8 (0x44795f).
    /** Constructor (CCommand_Id36). */
    initCommandId36(world: any, arg3: any): any {
      this.initCommand(world);                  // 0x447936..0x44793b: push [ebp+8]; ecx = ebx; CCommand ctor(world)
      setClass(this, CCommand_Id36);                 // 0x447940: mov dword [ebx], 0x485a64
      CCommand.prototype.allocArgLists.call(this, 0, 0, 1);               // 0x447946..0x44794e: push 1; push 0; push 0; ecx = ebx (n14=0, n18=0, n1c=1)
      // 0x447953..0x447959: eax = [ebp+0xc]; ecx = [ebx+0x1c]; mov dword [ecx], eax
      this.field_0x1c[0] = arg3 | 0;
      return this;                             // 0x44795b: mov eax, ebx
    }
}

