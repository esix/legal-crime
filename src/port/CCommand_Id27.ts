// CCommand_Id27 — vtable 0x483c0c, base CCommand 0x483830, size 0x28, factory id 0x1b
// (ControlsCommands.md §0 row 27 / §3.1.1). No own fields; parameters live in the CCommand heap buffers:
// +0x18 int16[1] = target object id, +0x1c int32[1] = (int16)s3 (mode; Execute acts when it is 1).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { lo16s } from "../runtime/mem.js";
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorNew, crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x483c0c
export class CCommand_Id27 extends CCommand {
    // Port of sub_428901 — PseudoC-result/sub_428901.c; ghidra fcn.00428901.c (absent); disasm 0x428901
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x428996). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: any): any {
      // 0x42890c..0x428912: eax = [ebx+0x1c]; cmp dword [eax], 1; jne 0x428981
      if (this.field_0x1c[0] === 1) {
        const esi = this.getIssuingPlayer();    // 0x428914..0x42891b: ecx = ebx; call [vt+0x78] (GetPlayer); esi = eax
        // 0x42891d..0x42892c: push dword [[ebx+0x18]] (argument-widening read of int16 element [0]: the 2-byte
        // buffer is read as a dword; world vt+4 = sub_43ab22 reads `word [ebp+8]`, decision X1);
        // lea ecx,[ebx+8]; [ebp-4] = ecx (&this->field_0x8, only dereferenced below); ecx = [ecx]; call [vt+4]
        const var_8 = this.field_0x8.getObjectById(this.field_0x18[0]);   // 0x42892f: [ebp-8] = eax
        // 0x428932..0x42893b: push 0xf4240 (1000000); ecx = esi; call [vt+0x70] (CPlayer sub_430951, ret 4)
        if (esi.canAfford(0xf4240)) {  // 0x42893e..0x428940: test eax, eax; je 0x428981
          esi.spendMoney(0xf4240);     // 0x428942..0x42894b: push 0xf4240; ecx = esi; call [vt+0x6c] (CPlayer sub_430860, ret 4)
          let edi: any = crtOperatorNew(0x50);         // 0x42894e..0x428958: push 0x50; call sub_46a378 (operator new); add esp, 4; edi = eax
          zeroInit(edi, 'CHotelHQ');          // decision X2: new memory is zero-filled (ctor sub_415090 = CHotelHQ)
          if (edi) {                          // 0x42895a..0x42895c: test edi, edi; je 0x428976 (X9: ported literally)
            // 0x42895e: push esi (player; stays on the stack as sub_415090's 3rd slot)
            // 0x42895f..0x428964: ecx = [ebp-8] (target); call [vt+0x60] (position; building slot +0x60 =
            // sub_402910, plain `ret`, no stack slot)
            const eax_5 = var_8.getPosition();
            // 0x428967..0x42896f: push eax; ecx = [ebp-4]; push dword [ecx] (world); ecx = edi; call sub_415090 (ret 0xc)
            edi = edi.initHotelHQ(this.field_0x8, eax_5, esi);   // 0x428974: edi = eax
          }
          // 0x428976..0x42897c: push edi; ecx = [ebp-4]; ecx = [ecx] (world); call sub_43a990 (ret 4)
          this.field_0x8.registerObject(edi);
        }
      }
      this.finishCommand();                  // 0x428981..0x428985: ecx = ebx; call [vt+0x88]
      return 1;                               // 0x42898b: mov eax, 1
    }

    // Port of sub_4299d0 — PseudoC-result/sub_4299d0.c; ghidra fcn.004299d0.c (absent); disasm 0x4299d0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x1b;                            // 0x4299d3: mov al, 0x1b
    }

    // Port of sub_4299e0 — PseudoC-result/sub_4299e0.c; ghidra fcn.004299e0.c (absent); disasm 0x4299e0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x429a0a).
    destroyCommand(flags: any): any {
      if (this) {                              // 0x4299e6..0x4299e8: test ebx, ebx; je 0x429a06
        setClass(this, CCommand_Id27);               // 0x4299ea: mov dword [ebx], 0x483c0c
        this.destructCommand();                      // 0x4299f0..0x4299f2: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x4299f7..0x4299fb: test byte [ebp+8], 1; je 0x429a06
          crtOperatorDelete(this);                    // 0x4299fd..0x429a03: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                             // 0x429a06: mov eax, ebx
    }

    // Port of sub_4288c0 — PseudoC-result/sub_4288c0.c; ghidra fcn.004288c0.c (absent); disasm 0x4288c0
    // ctor: thiscall (this, world, target, int16 mode), ret 0xc (0x4288fe). _abi.json: (ecx, s0, s1, s2)
    // (ecx taken per Q10).
    /** Constructor (CCommand_Id27). */
    initCommandId27(world: any, target: any, mode: any): any {
      this.initCommand(world);                  // 0x4288c6..0x4288cb: push [ebp+8]; ecx = ebx; CCommand ctor(world)
      setClass(this, CCommand_Id27);                 // 0x4288d0: mov dword [ebx], 0x483c0c
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);               // 0x4288d6..0x4288de: push 1; push 1; push 0; ecx = ebx (n14=0, n18=1, n1c=1)
      const ax_1 = target.getObjectId();    // 0x4288e3..0x4288e8: ecx = [ebp+0xc]; call [vt+8] (returns ax)
      this.field_0x18[0] = (ax_1 << 16) >> 16; // 0x4288eb..0x4288ee: ecx = [ebx+0x18]; mov word [ecx], ax
      // 0x4288f1: movsx eax, word [ebp+0x10]; 0x4288f5..0x4288f8: ecx = [ebx+0x1c]; mov dword [ecx], eax
      this.field_0x1c[0] = lo16s(mode);
      return this;                             // 0x4288fa: mov eax, ebx
    }

    // Port of sub_430380 — PseudoC-result/sub_430380.c; ghidra fcn.00430380.c; disasm 0x430380
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430399).
    /** Default constructor (CCommand_Id27). */
    initCommandId27Default(): any {
      this.initCommand(0);                     // 0x430386..0x43038a: push 0; ecx = ebx; CCommand ctor(world = 0)
      setClass(this, CCommand_Id27);                 // 0x43038f: mov dword [ebx], 0x483c0c
      return this;                             // 0x430395: mov eax, ebx
    }
}

