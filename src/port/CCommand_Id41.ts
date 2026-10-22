// CCommand_Id41 — vtable 0x483ee8, base CCommand 0x483830, size 0x28, factory id 0x29
// (ControlsCommands.md §3.12 / §3.1.1). No own fields; parameters live in the CCommand heap buffers:
// +0x18 int16[1] = target object id, +0x1c int32[1] = amount.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { CCommand, setClass } from "./classes.ts";
import { sprintf, crtOperatorDelete } from "./crt.js";
import { postGameMessage, playGameSound, formatNumberWithSpaces } from "./free_407e51.js";
// </imports>

// vtable 0x483ee8
export class CCommand_Id41 extends CCommand {
    // Port of sub_4294b0 — PseudoC-result/sub_4294b0.c; ghidra fcn.004294b0.c (absent); disasm 0x4294b0
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x42951b / 0x4295bd). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: any): any {
      const ebx = this.getIssuingPlayer();                                    // 0x4294be..0x4294c5: GetPlayer (slot +0x78)
      // 0x4294c7..0x4294d4: push dword [[esi+0x18]] (int16 element, widened push; callee reads word);
      //                     ecx = [esi+8] (world); call [vt+4]
      const edi = this.field_0x8.getObjectById(this.field_0x18[0]);
      const var_20c = this.field_0x1c[0] | 0;                                 // 0x4294d6..0x4294db: [ebp-0x20c] = dword [[esi+0x1c]]
      // 0x4294e1..0x42950e: if (!ebx || !edi || !ebx->vt[0x54]() || !edi->vt[0x54]() || !ebx->vt[0x70](amt)) return 1
      if (!ebx) {                                                             // 0x4294e1: test ebx, ebx; je 0x429510
        return 1;                                                             // 0x429510: mov eax, 1
      }
      if (!edi) {                                                             // 0x4294e5: test edi, edi; je 0x429510
        return 1;
      }
      if (!ebx.isAlive()) {                                           // 0x4294e9..0x4294f2: call [vt+0x54]; test eax; je
        return 1;
      }
      if (!edi.isAlive()) {                                           // 0x4294f4..0x4294fd: call [vt+0x54]; test eax; je
        return 1;
      }
      if (!ebx.canAfford(var_20c)) {                                  // 0x4294ff..0x42950e: push [ebp-0x20c]; call [vt+0x70]; test eax; jne 0x42951e
        return 1;                                                             // 0x429510..0x42951b
      }
      ebx.spendMoney(var_20c);                                         // 0x42951e..0x429528: push [ebp-0x20c]; ecx = ebx; call [vt+0x6c]
      edi.addIncome(var_20c);                                         // 0x42952b..0x429535: push [ebp-0x20c]; ecx = edi; call [vt+0x68]
      if (this.field_0x8.getLocalPlayer() === ebx) {                               // 0x429538..0x429542: ecx = [esi+8]; call sub_43c184; cmp eax, ebx; je 0x4295c0
        const var_108 = ro_u32(0x483824);                                     // 0x4295c0..0x4295c6: [ebp-0x108] = dword [0x483824] (read-only global)
        // 0x4295cc..0x4295d7: push [ebp-0x20c]; call sub_408ad0; add esp, 4 (cdecl)
        const s_408ad0 = formatNumberWithSpaces(var_20c);
        // 0x4295da: push eax (sub_408ad0 result stays on the stack as sprintf arg 4)
        // 0x4295db..0x4295df: ecx = edi; call [vt+0x74] (CPlayer sub_432ba0: plain `ret`, consumes no stack slot)
        const s_name = edi.getName();
        // 0x4295e2..0x4295ec: push eax (name); push 3; push 0x19; ecx = 0x4a0cc0; call sub_467000 (ret 8)
        const fmt = G.data_4a0cc0.getString(0x19, 3);
        // 0x4295f1..0x4295f9: push eax (fmt); lea ecx, [ebp-0x208]; push ecx; call sub_46956c (sprintf)
        // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x208] here (X8, unbounded sprintf).
        const var_208 = new Int8Array(0x100);                                 // stack char[0x100] at [ebp-0x208..ebp-0x109]
        sprintf(var_208, fmt, s_name, s_408ad0);
        postGameMessage(0, var_108, var_208);                                      // 0x4295fe..0x42960d: push buf; push [ebp-0x108]; push 0; call sub_408a70
        playGameSound(4, 0);                                                     // 0x429612..0x429616: push 0; push 4; call sub_408a92
        // 0x42961b: add esp, 0x24; 0x42961e: jmp 0x4295a8
      } else {
        if (this.field_0x8.getLocalPlayer() === edi) {                             // 0x429544..0x42954e: ecx = [esi+8]; call sub_43c184; cmp eax, edi; jne 0x4295a8
          const var_4 = ro_u32(0x483828);                                     // 0x429550..0x429556: [ebp-4] = dword [0x483828] (read-only global)
          // 0x429559..0x429564: push [ebp-0x20c]; call sub_408ad0; add esp, 4 (cdecl)
          const s_408ad0 = formatNumberWithSpaces(var_20c);
          // 0x429567: push eax (sub_408ad0 result stays on the stack as sprintf arg 4)
          // 0x429568..0x42956c: ecx = ebx; call [vt+0x74] (CPlayer sub_432ba0: plain `ret`, consumes no stack slot)
          const s_name = ebx.getName();
          // 0x42956f..0x429579: push eax (name); push 4; push 0x19; ecx = 0x4a0cc0; call sub_467000 (ret 8)
          const fmt = G.data_4a0cc0.getString(0x19, 4);
          // 0x42957e..0x429586: push eax (fmt); lea ecx, [ebp-0x104]; push ecx; call sub_46956c (sprintf)
          // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x104] here (X8, unbounded sprintf).
          const var_104 = new Int8Array(0x100);                               // stack char[0x100] at [ebp-0x104..ebp-0x5]
          sprintf(var_104, fmt, s_name, s_408ad0);
          postGameMessage(0, var_4, var_104);                                      // 0x42958b..0x429597: push buf; push [ebp-4]; push 0; call sub_408a70
          playGameSound(4, 0);                                                   // 0x42959c..0x4295a0: push 0; push 4; call sub_408a92
          // 0x4295a5: add esp, 0x24
        }
      }
      this.finishCommand();                                                // 0x4295a8..0x4295ac: ecx = esi; call [vt+0x88]
      return 1;                                                               // 0x4295b2: mov eax, 1
    }

    // Port of sub_429bc0 — PseudoC-result/sub_429bc0.c; ghidra fcn.00429bc0.c (absent); disasm 0x429bc0
    // vtable slot +0x50 (type id). No register/stack inputs; ecx (arg1) not read (Q1: vtable-slot target
    // takes ecx). Returns al only.
    getFactoryId(): any {
      return 0x29;                            // 0x429bc3: mov al, 0x29
    }

    // Port of sub_429bd0 — PseudoC-result/sub_429bd0.c; ghidra fcn.00429bd0.c (absent); disasm 0x429bd0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x429bfa).
    destroyCommand(flags: any): any {
      if (this) {                             // 0x429bd6..0x429bd8: test ebx, ebx; je 0x429bf6
        setClass(this, CCommand_Id41);              // 0x429bda: mov dword [ebx], 0x483ee8
        this.destructCommand();                     // 0x429be0..0x429be2: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x429be7..0x429beb: test byte [ebp+8], 1; je 0x429bf6
          crtOperatorDelete(this);                   // 0x429bed..0x429bf3: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                            // 0x429bf6: mov eax, ebx
    }

    // Port of sub_429470 — PseudoC-result/sub_429470.c; ghidra fcn.00429470.c; disasm 0x429470
    // ctor: thiscall (this, world, targetObj, amount), ret 0xc (0x4294ad).
    /** Constructor (CCommand_Id41). */
    initCommandId41(world: any, targetObj: any, amount: any): any {
      this.initCommand(world);                 // 0x429476..0x42947b: push [ebp+8]; ecx = this; CCommand ctor(world)
      setClass(this, CCommand_Id41);                // 0x429480: mov dword [ebx], 0x483ee8
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);              // 0x429486..0x42948e: push 1; push 1; push 0; ecx = this (AllocBuffers n14=0, n18=1, n1c=1)
      const ax = targetObj.getObjectId();      // 0x429493..0x429498: ecx = [ebp+0xc]; call [vt+8] (GetId16, returns ax)
      this.field_0x18[0] = (ax << 16) >> 16;  // 0x42949b..0x42949e: mov word [[ebx+0x18]], ax (int16 element)
      this.field_0x1c[0] = amount | 0;          // 0x4294a1..0x4294a7: mov dword [[ebx+0x1c]], [ebp+0x10]
      return this;                            // 0x4294a9: mov eax, ebx
    }

    // Port of sub_430490 — PseudoC-result/sub_430490.c; ghidra fcn.00430490.c; disasm 0x430490
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x4304a9).
    /** Default constructor (CCommand_Id41). */
    initCommandId41Default(): any {
      this.initCommand(0);                    // 0x430496..0x43049a: push 0; ecx = this; CCommand ctor(world = 0)
      setClass(this, CCommand_Id41);                // 0x43049f: mov dword [ebx], 0x483ee8
      return this;                            // 0x4304a5: mov eax, ebx
    }
}

