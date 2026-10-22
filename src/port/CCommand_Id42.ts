// CCommand_Id42 — vtable 0x483f74, base CCommand 0x483830, size 0x28, factory id 0x2a
// (ControlsCommands.md §3.12 / §3.1.1). No own fields; parameter lives in the CCommand heap buffer:
// +0x18 int16[1] = target object id.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { sub_467000 } from "./CStringTable.js";
import { CCommand, setClass } from "./classes.ts";
import { sub_46956c, sub_46af0c } from "./crt.js";
import { sub_408a70 } from "./free_407e51.js";
// </imports>

// vtable 0x483f74
export class CCommand_Id42 extends CCommand {
    // Port of sub_429658 — PseudoC-result/sub_429658.c; ghidra fcn.00429658.c (absent); disasm 0x429658
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x429775). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: any): any {
      // 0x429666..0x429675: push dword [[ebx+0x18]] (int16 element, widened push; callee reads word);
      //                     [ebp-4] = &this->+0x08; ecx = world; call [vt+4]
      const esi = this.field_0x8.getObjectById(this.field_0x18[0]);
      if (esi) {                                                    // 0x429678..0x42967c: test esi, esi; je 0x429760
        const edi = ro_u32(0x48382c);                               // 0x429682: mov edi, dword [0x48382c] (read-only global)
        this.field_0x8.invokeNotifyCallback(esi, 0x1000);                    // 0x429688..0x429693: push 0x1000; push esi; ecx = *[ebp-4]; call sub_43b271
        if (this.field_0x8.getLocalPlayer() === esi) {                   // 0x429698..0x4296a4: ecx = *[ebp-4]; call sub_43c184; cmp eax, esi; jne 0x4296f0
          sub_408a70(2, edi, sub_467000(G.data_4a0cc0, 0x19, 5));   // 0x4296a6..0x4296b8: push 5; push 0x19; ecx = 0x4a0cc0; call sub_467000; push eax; push edi; push 2; call sub_408a70
          sub_408a70(2, edi, sub_467000(G.data_4a0cc0, 0x19, 6));   // 0x4296bd..0x4296cf: same with string 6
          sub_408a70(2, edi, sub_467000(G.data_4a0cc0, 0x19, 7));   // 0x4296d4..0x4296e6: same with string 7
          // 0x4296eb: add esp, 0x24; 0x4296ee: jmp 0x429757
        } else {
          // 0x4296f0..0x4296f4: ecx = esi; call [vt+0x74] (no stack slot consumed: add esp at 0x429754 = 12 dwords)
          const name1 = esi.vt74();
          // 0x4296f7..0x429701: push eax (name); push 8; push 0x19; ecx = 0x4a0cc0; call sub_467000 (ret 8)
          const fmt1 = sub_467000(G.data_4a0cc0, 0x19, 8);
          // 0x429706..0x42970e: push eax (fmt); lea ecx, [ebp-0x104]; push ecx; call sub_46956c (sprintf)
          // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x104] here (X8, unbounded sprintf).
          const var_104 = new Int8Array(0x100);                     // stack char[0x100] at [ebp-0x104..ebp-0x5]
          sub_46956c(var_104, fmt1, name1);
          sub_408a70(5, edi, var_104);                              // 0x429713..0x42971d: push buf; push edi; push 5; call sub_408a70
          // 0x429722..0x429726: ecx = esi; call [vt+0x74]
          const name2 = esi.vt74();
          // 0x429729..0x429733: push eax (name); push 9; push 0x19; ecx = 0x4a0cc0; call sub_467000 (ret 8)
          const fmt2 = sub_467000(G.data_4a0cc0, 0x19, 9);
          // 0x429738..0x429740: push eax (fmt); lea ecx, [ebp-0x104]; push ecx; call sub_46956c (sprintf, same buffer)
          // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x104] here (X8, unbounded sprintf).
          sub_46956c(var_104, fmt2, name2);
          sub_408a70(5, edi, var_104);                              // 0x429745..0x42974f: push buf; push edi; push 5; call sub_408a70
          // 0x429754: add esp, 0x30
        }
        this.field_0x8.removePlayerAndCheckVictory(esi);                            // 0x429757..0x42975b: push esi; ecx = [ebx+8]; call sub_43b711
      }
      this.finishCommand();                                      // 0x429760..0x429764: ecx = ebx; call [vt+0x88]
      return 1;                                                     // 0x42976a: mov eax, 1
    }

    // Port of sub_429c00 — PseudoC-result/sub_429c00.c; ghidra fcn.00429c00.c (absent); disasm 0x429c00
    // vtable slot +0x50 (type id). ecx not read (taken first per §7a Q1); no stack inputs. Returns al only.
    getFactoryId(): any {
      return 0x2a;                            // 0x429c03: mov al, 0x2a
    }

    // Port of sub_429c10 — PseudoC-result/sub_429c10.c; ghidra fcn.00429c10.c (absent); disasm 0x429c10
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x429c3a).
    destroyCommand(flags: any): any {
      if (this) {                             // 0x429c16..0x429c18: test ebx, ebx; je 0x429c36
        setClass(this, CCommand_Id42);              // 0x429c1a: mov dword [ebx], 0x483f74
        this.destructCommand();                     // 0x429c20..0x429c22: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x429c27..0x429c2b: test byte [ebp+8], 1; je 0x429c36
          sub_46af0c(this);                   // 0x429c2d..0x429c33: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                            // 0x429c36: mov eax, ebx
    }

    // Port of sub_429620 — PseudoC-result/sub_429620.c; ghidra fcn.00429620.c; disasm 0x429620
    // ctor: thiscall (this, world, targetObj), ret 8 (0x429655).
    /** Constructor (CCommand_Id42). */
    initCommandId42(world: any, targetObj: any): any {
      this.initCommand(world);                 // 0x429626..0x42962b: push [ebp+8]; ecx = this; CCommand ctor(world)
      setClass(this, CCommand_Id42);                // 0x429630: mov dword [ebx], 0x483f74
      CCommand.prototype.allocArgLists.call(this, 0, 1, 0);              // 0x429636..0x42963e: push 0; push 1; push 0; ecx = this (AllocBuffers n14=0, n18=1, n1c=0)
      const ax = targetObj.vt8();      // 0x429643..0x429648: ecx = [ebp+0xc]; call [vt+8] (GetId16, returns ax)
      this.field_0x18[0] = (ax << 16) >> 16;  // 0x42964b..0x42964e: mov word [[ebx+0x18]], ax (int16 element)
      return this;                            // 0x429651: mov eax, ebx
    }

    // Port of sub_4304b0 — PseudoC-result/sub_4304b0.c; ghidra fcn.004304b0.c; disasm 0x4304b0
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x4304c9).
    /** Default constructor (CCommand_Id42). */
    initCommandId42Default(): any {
      this.initCommand(0);                    // 0x4304b6..0x4304ba: push 0; ecx = this; CCommand ctor(world = 0)
      setClass(this, CCommand_Id42);                // 0x4304bf: mov dword [ebx], 0x483f74
      return this;                            // 0x4304c5: mov eax, ebx
    }
}

