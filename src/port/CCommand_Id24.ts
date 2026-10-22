// CCommand_Id24 — vtable 0x483af4, base CCommand 0x483830, size 0x28, factory id 0x18
// (ControlsCommands.md §3.12 / §3.1.1). No own fields; parameters live in the CCommand heap buffers:
// +0x18 int16[1] = target object id, +0x1c int32[1] = (int16) value sign-extended.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x483af4
export class CCommand_Id24 extends CCommand {
    // Port of sub_428793 — PseudoC-result/sub_428793.c; ghidra fcn.00428793.c (absent); disasm 0x428793
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x4287b5 / 0x4287e1). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: any): any {
      // 0x42879a..0x4287a4: push dword [[ebx+0x18]] (int16 element, widened push; callee reads word);
      //                     ecx = [ebx+8] (world); call [vt+4]
      const esi = this.field_0x8.getObjectById(this.field_0x18[0]);   // 0x4287a7: esi = eax
      if (!esi) {                             // 0x4287a9..0x4287ab: test esi, esi; jne 0x4287b8
        return 1;                             // 0x4287ad: mov eax, 1
      }
      const eax_1 = this.getIssuingPlayer();  // 0x4287b8..0x4287bc: ecx = ebx; call [vt+0x78] (GetPlayer)
      // 0x4287bf..0x4287c9: push eax (player); push dword [[ebx+0x1c]]; ecx = esi; call [vt+0x98]
      esi.handleNotification(this.field_0x1c[0], eax_1);
      this.finishCommand();                // 0x4287cf..0x4287d3: ecx = ebx; call [vt+0x88]
      return 1;                               // 0x4287d9: mov eax, 1
    }

    // Port of sub_4287e4 — PseudoC-result/sub_4287e4.c; ghidra fcn.004287e4.c (absent); disasm 0x4287e4
    // vtable slot +0x60; empty body (push ebp; mov ebp, esp; pop ebp; ret @0x4287e8). ecx (arg1) not read
    // (Q1: vtable-slot target takes ecx).
    onBeforeIssue(): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_429950 — PseudoC-result/sub_429950.c; ghidra fcn.00429950.c (absent); disasm 0x429950
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x18;                            // 0x429953: mov al, 0x18
    }

    // Port of sub_429960 — PseudoC-result/sub_429960.c; ghidra fcn.00429960.c (absent); disasm 0x429960
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x42998a).
    destroyCommand(flags: any): any {
      if (this) {                             // 0x429966..0x429968: test ebx, ebx; je 0x429986
        setClass(this, CCommand_Id24);              // 0x42996a: mov dword [ebx], 0x483af4
        this.destructCommand();                     // 0x429970..0x429972: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x429977..0x42997b: test byte [ebp+8], 1; je 0x429986
          crtOperatorDelete(this);                   // 0x42997d..0x429983: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                            // 0x429986: mov eax, ebx
    }

    // Port of sub_428752 — PseudoC-result/sub_428752.c; ghidra fcn.00428752.c; disasm 0x428752
    // ctor: thiscall (this, world, target, value), ret 0xc (0x428790).
    /** Constructor (CCommand_Id24). */
    initCommandId24(world: any, target: any, arg4: any): any {
      this.initCommand(world);                 // 0x428758..0x42875d: push [ebp+8]; ecx = ebx; CCommand ctor(world)
      setClass(this, CCommand_Id24);                // 0x428762: mov dword [ebx], 0x483af4
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);              // 0x428768..0x428770: push 1; push 1; push 0; ecx = ebx (AllocBuffers n14=0, n18=1, n1c=1)
      const ax = target.getObjectId();      // 0x428775..0x42877a: ecx = [ebp+0xc]; call [vt+8] (GetId16, returns ax)
      this.field_0x18[0] = (ax << 16) >> 16;  // 0x42877d..0x428780: mov word [[ebx+0x18]], ax (int16 element)
      this.field_0x1c[0] = (arg4 << 16) >> 16; // 0x428783..0x42878a: movsx eax, word [ebp+0x10]; mov dword [[ebx+0x1c]], eax
      return this;                            // 0x42878c: mov eax, ebx
    }

    // Port of sub_430340 — PseudoC-result/sub_430340.c; ghidra fcn.00430340.c; disasm 0x430340
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430359).
    /** Default constructor (CCommand_Id24). */
    initCommandId24Default(): any {
      this.initCommand(0);                    // 0x430346..0x43034a: push 0; ecx = ebx; CCommand ctor(world = 0)
      setClass(this, CCommand_Id24);                // 0x43034f: mov dword [ebx], 0x483af4
      return this;                            // 0x430355: mov eax, ebx
    }
}

