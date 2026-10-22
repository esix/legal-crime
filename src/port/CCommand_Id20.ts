// CCommand_Id20 — vtable 0x4838bc, base CCommand 0x483830, size 0x28, factory id 0x14
// (ControlsCommands.md §3.12 / §3.1.1). No own fields; parameters live in the CCommand heap buffers:
// +0x18 int16[1] = target object id.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x4838bc
export class CCommand_Id20 extends CCommand {
    // Port of sub_426f98 — PseudoC-result/sub_426f98.c; ghidra fcn.00426f98.c (absent); disasm 0x426f98
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x426ffb). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: any): any {
      const esi = this.getIssuingPlayer();    // 0x426fa0..0x426fa7: ecx = ebx; call [vt+0x78] (GetPlayer); esi = eax
      // 0x426fa9..0x426fb3: push dword [[ebx+0x18]] (int16 element, widened push; callee reads word);
      //                     ecx = [ebx+8] (world); call [vt+4]
      const edi = this.field_0x8.getObjectById(this.field_0x18[0]);   // 0x426fb6: edi = eax
      // 0x426fb8..0x426fbc: ecx = edi; call [vt+0x174] (no stack args)
      const eax_1 = edi.getBusinessPrice();
      // 0x426fc2..0x426fc7: push eax; ecx = esi; call [vt+0x70]
      if (esi.canAfford(eax_1)) {     // 0x426fca..0x426fcc: test eax, eax; je 0x426fe8
        edi.setOwner(esi);           // 0x426fce..0x426fd3: push esi; ecx = edi; call [vt+0x74]
        const eax_2 = edi.getBusinessPrice(); // 0x426fd6..0x426fda: ecx = edi; call [vt+0x174]
        esi.spendMoney(eax_2);         // 0x426fe0..0x426fe5: push eax; ecx = esi; call [vt+0x6c]
      }
      this.finishCommand();                // 0x426fe8..0x426fec: ecx = ebx; call [vt+0x88]
      return 1;                               // 0x426ff2: mov eax, 1
    }

    // Port of sub_4297b0 — PseudoC-result/sub_4297b0.c; ghidra fcn.004297b0.c (absent); disasm 0x4297b0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x14;                            // 0x4297b3: mov al, 0x14
    }

    // Port of sub_4297c0 — PseudoC-result/sub_4297c0.c; ghidra fcn.004297c0.c (absent); disasm 0x4297c0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x4297ea).
    destroyCommand(flags: any): any {
      if (this) {                             // 0x4297c6..0x4297c8: test ebx, ebx; je 0x4297e6
        setClass(this, CCommand_Id20);              // 0x4297ca: mov dword [ebx], 0x4838bc
        this.destructCommand();                     // 0x4297d0..0x4297d2: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x4297d7..0x4297db: test byte [ebp+8], 1; je 0x4297e6
          crtOperatorDelete(this);                   // 0x4297dd..0x4297e3: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                            // 0x4297e6: mov eax, ebx
    }

    // Port of sub_426f60 — PseudoC-result/sub_426f60.c; ghidra fcn.00426f60.c (absent); disasm 0x426f60
    // ctor: thiscall (this, world, target), ret 8 (0x426f95). ecx is taken per _abi.json (Q10).
    /** Constructor (CCommand_Id20). */
    initCommandId20(world: any, target: any): any {
      this.initCommand(world);                 // 0x426f66..0x426f6b: push [ebp+8]; ecx = ebx; CCommand ctor(world)
      setClass(this, CCommand_Id20);                // 0x426f70: mov dword [ebx], 0x4838bc
      CCommand.prototype.allocArgLists.call(this, 0, 1, 0);              // 0x426f76..0x426f7e: push 0; push 1; push 0; ecx = ebx (AllocBuffers n14=0, n18=1, n1c=0)
      const ax = target.getObjectId();      // 0x426f83..0x426f88: ecx = [ebp+0xc]; call [vt+8] (GetId16, returns ax)
      this.field_0x18[0] = (ax << 16) >> 16;  // 0x426f8b..0x426f8e: mov word [[ebx+0x18]], ax (int16 element)
      return this;                            // 0x426f91: mov eax, ebx
    }

    // Port of sub_4302c0 — PseudoC-result/sub_4302c0.c; ghidra fcn.004302c0.c; disasm 0x4302c0
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x4302d9).
    /** Default constructor (CCommand_Id20). */
    initCommandId20Default(): any {
      this.initCommand(0);                    // 0x4302c6..0x4302ca: push 0; ecx = ebx; CCommand ctor(world = 0)
      setClass(this, CCommand_Id20);                // 0x4302cf: mov dword [ebx], 0x4838bc
      return this;                            // 0x4302d5: mov eax, ebx
    }
}

