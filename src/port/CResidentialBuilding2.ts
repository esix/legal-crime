// CResidentialBuilding2 — vtable 0x475a90, base CResidentialBuilding, size 0x48 (StaticBuildings.md).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CResidentialBuilding2 — extra vtable methods (vtable 0x475a90). Batch B_extra.
// Faithful port; see docs/specs/structs/_conventions.md.
// Neither method has a PseudoC sub_ file or a ghidra fcn file (_func_owner.json note); the disassembly
// (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { ro_i32 } from "../runtime/image.js";
import { i16, ult } from "../runtime/mem.js";
import { sub_437780 } from "./C437693.js";
import { CMapObject, CResidentialBuilding, setClass } from "./classes.ts";
import { sub_437760 } from "./free_433b20.js";
// </imports>

// vtable 0x475a90
export class CResidentialBuilding2 extends CResidentialBuilding {
    // Port of sub_402740 — PseudoC-result/sub_402740.c; ghidra fcn.00402740.c (absent); disasm 0x402740
    // vtable slot +0x24; fastcall (this), plain ret (0x402752). `push eax` at 0x402743 only reserves [ebp-4].
    onAddedToWorld(): any {
      // 0x402744..0x40274a: [ebp-4] = ecx; ecx = [ebp-4]; call sub_438630 (its eax is returned)
      return CMapObject.prototype.onAddedToWorld.call(this);
    }

    // Port of sub_402782 — PseudoC-result/sub_402782.c; ghidra fcn.00402782.c (absent); disasm 0x402782
    // vtable slot +0x154; ret 4 (0x402792). ecx is never read, but as a vtable-slot target it takes ecx
    // first (§7a Q1; _abi.json vslot_ecx_added): arg1 = ecx (unused), s0 = [ebp+8].
    computeIncomeForType(businessType: any): any {
      // 0x402785..0x40278b: eax = [ebp+8]; imul eax, eax, 0x30; eax = dword [eax + 0x4737c8]
      // 0x4737c8: read-only table, stride 0x30 (_globals.md "0x4737c8", mutable=false)
      return ro_i32((Math.imul(businessType, 0x30) + 0x4737c8) >>> 0);
    }

    // Port of sub_402795 — PseudoC-result/sub_402795.c; ghidra fcn.00402795.c (absent); disasm 0x402795
    // vtable slot +0x10; thiscall (this, s0, s1), ret 8 (0x4027d3); s1 = [ebp+0xc] is never read.
    drawInfoPanel(surface: any, shiftHeld: any): any {
      // 0x4027a1..0x4027af: xor ebx, ebx; loop push ebx; ecx = esi; call sub_437760; inc ebx; cmp ebx, 6; jb
      // sub_437760 does not read ecx (0x437766 loads ecx from [0x477994]); its stack arg = i.
      for (let ebx: any = 0; ult(ebx, 6); ebx = (ebx + 1) | 0) {
        sub_437760(ebx);
      }
      // 0x4027b1..0x4027c2: push -1; push 0x1e8; push 0x113; ecx = this; call [vt+0x68].
      // vt+0x68 for CResidentialBuilding2 is sub_4025f0, which pops nothing (plain `ret` at 0x402623,
      // 0x40262c, 0x402635, 0x40263e), so the three pushed dwords stay on the stack and become
      // sub_437780's stack args 2..4 (sub_437780 ret 0x10 at 0x4378e3).
      // sub_4025f0's own ABI is (ecx) only, so it is called with arg1 alone (the pushes are not its params).
      const eax = this.getSpriteId();
      // 0x4027c5..0x4027c9: cwde; push eax; ecx = esi; call sub_437780 (its eax is returned)
      return sub_437780(surface, i16(eax), 0x113, 0x1e8, -1);
    }

    // Port of sub_4027d6 — PseudoC-result/sub_4027d6.c; ghidra fcn.004027d6.c (absent); disasm 0x4027d6
    // vtable slot +0xbc; ret 4 (0x4027da). Reads neither ecx nor its stack slot; as a vtable-slot target it
    // takes ecx first (§7a Q1; _abi.json vslot_ecx_added): arg1 = ecx (unused), s0 = [ebp+8] (unused).
    issueCommand(commandId: any): any {
      // 0x4027d6..0x4027da: push ebp; mov ebp, esp; pop ebp; ret 4
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_402776 — PseudoC-result/sub_402776.c (absent); ghidra fcn.00402776.c (absent); disasm 0x402776
    // Vtable slot +0x2c of 0x475a90. thiscall, ret 4 (0x40277f); neither ecx nor [ebp+8] is read.
    // _abi.json: params [ecx, s0] (Q1).
    onTimerEvent(eventCode: any): any {
      return 1; // 0x402779: mov eax, 0x1; 0x40277f: ret 0x4
    }

    // Port of sub_402d70 — PseudoC-result/sub_402d70.c (absent); ghidra fcn.00402d70.c (absent); disasm 0x402d70
    // Vtable slot +0x158 of 0x475a90. No stack args (ret at 0x402d79); ecx not read.
    // _abi.json: params [ecx] (Q1).
    getStructureKind(): any {
      return 2; // 0x402d73: mov eax, 0x2; 0x402d79: ret
    }

    // Port of sub_402753 — PseudoC-result/sub_402753.c; ghidra fcn.00402753.c; disasm 0x402753
    // ctor: thiscall (this, s0, s1, s2), ret 0xc (0x402773).
    /** Constructor (CResidentialBuilding2). */
    initResidentialBuilding2(arg2: any, arg3: any, arg4: any): any {
      // 0x402759..0x402764: push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]; ecx = this; call sub_4023d0 (CResidentialBuilding ctor)
      this.initResidentialBuilding(arg2, arg3, arg4);
      setClass(this, CResidentialBuilding2);        // 0x402769: mov dword [ebx], 0x475a90
      return this;                    // 0x40276f: mov eax, ebx
    }
}

