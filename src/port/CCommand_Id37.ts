// CCommand_Id37 — vtable 0x485af0, base CCommand 0x483830, size 0x28, factory id 0x25
// (ControlsCommands.md §0 row 37 / §3.1.1). No own fields; parameters live in the CCommand heap buffers:
// +0x18 int16[1] = object id (s2->vt[+8]()), +0x1c int32[1] = s3.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x485af0
export class CCommand_Id37 extends CCommand {
    // Port of sub_430560 — PseudoC-result/sub_430560.c; ghidra fcn.00430560.c (absent); disasm 0x430560
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x25;                            // 0x430563: mov al, 0x25
    }

    // Port of sub_430570 — PseudoC-result/sub_430570.c; ghidra fcn.00430570.c (absent); disasm 0x430570
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x43059a).
    destroyCommand(flags: any): any {
      if (this) {                              // 0x430576..0x430578: test ebx, ebx; je 0x430596
        setClass(this, CCommand_Id37);               // 0x43057a: mov dword [ebx], 0x485af0
        this.destructCommand();                      // 0x430580..0x430582: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x430587..0x43058b: test byte [ebp+8], 1; je 0x430596
          crtOperatorDelete(this);                    // 0x43058d..0x430593: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                             // 0x430596: mov eax, ebx
    }

    // Port of sub_432ae0 — PseudoC-result/sub_432ae0.c; ghidra fcn.00432ae0.c (absent); disasm 0x432ae0
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x432b27 / 0x432b43). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: any): any {
      const esi = this.getIssuingPlayer();      // 0x432ae8..0x432aef: ecx = ebx; call [vt+0x78] (GetPlayer); esi = eax
      // 0x432af1..0x432afb: push dword [[ebx+0x18]] (argument-widening read of int16 element [0]: the 2-byte
      // buffer is read as a dword; world vt+4 = sub_43ab22 reads `word [ebp+8]`, decision X1);
      // ecx = [ebx+8] (world); call [vt+4]
      const edi = this.field_0x8.getObjectById(this.field_0x18[0]);   // 0x432afe: edi = eax
      // 0x432b00..0x432b1c: test esi; je | test edi; je | esi->vt[0x54](); je | edi->vt[0x54](); jne 0x432b2a
      if (!esi || !edi || !esi.isAlive() || !edi.isAlive()) {
        return 1;                             // 0x432b1e..0x432b27: mov eax, 1; ret 4
      }
      // 0x432b2a..0x432b34: ecx = [ebx+0x1c]; push dword [ecx]; push edi; ecx = esi; call [vt+0xdc]
      // (CPlayer sub_431142, ret 8)
      esi.setRelation(edi, this.field_0x1c[0]);
      return 1;                               // 0x432b3a..0x432b43: mov eax, 1; ret 4
    }

    // Port of sub_430410 — PseudoC-result/sub_430410.c; ghidra fcn.00430410.c; disasm 0x430410
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430429).
    /** Default constructor (CCommand_Id37). */
    initCommandId37Default(): any {
      this.initCommand(0);                     // 0x430416..0x43041a: push 0; ecx = ebx; CCommand ctor(world = 0)
      setClass(this, CCommand_Id37);                 // 0x43041f: mov dword [ebx], 0x485af0
      return this;                             // 0x430425: mov eax, ebx
    }

    // Port of sub_432aa0 — PseudoC-result/sub_432aa0.c; ghidra fcn.00432aa0.c; disasm 0x432aa0
    // ctor: thiscall (this, world, object, value), ret 0xc (0x432add).
    /** Constructor (CCommand_Id37). */
    initCommandId37(world: any, object: any, arg4: any): any {
      this.initCommand(world);                  // 0x432aa6..0x432aab: push [ebp+8]; ecx = ebx; CCommand ctor(world)
      setClass(this, CCommand_Id37);                 // 0x432ab0: mov dword [ebx], 0x485af0
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);               // 0x432ab6..0x432abe: push 1; push 1; push 0; ecx = ebx (n14=0, n18=1, n1c=1)
      const ax_1 = object.getObjectId();    // 0x432ac3..0x432ac8: ecx = [ebp+0xc]; call [vt+8] (returns ax)
      this.field_0x18[0] = (ax_1 << 16) >> 16; // 0x432acb..0x432ace: ecx = [ebx+0x18]; mov word [ecx], ax
      // 0x432ad1..0x432ad7: eax = [ebp+0x10]; ecx = [ebx+0x1c]; mov dword [ecx], eax
      this.field_0x1c[0] = arg4 | 0;
      return this;                             // 0x432ad9: mov eax, ebx
    }
}

