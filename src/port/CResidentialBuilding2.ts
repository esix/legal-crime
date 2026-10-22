// CResidentialBuilding2 — vtable 0x475a90, base CResidentialBuilding, size 0x48 (StaticBuildings.md).
//
// CResidentialBuilding2 — extra vtable methods (vtable 0x475a90). Batch B_extra.
// Neither method has a PseudoC sub_ file or a ghidra fcn file (_func_owner.json note); the disassembly
// (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { ro_i32 } from "../runtime/image.js";
import { int16, ult } from "../runtime/mem.js";
import { CMapObject, CResidentialBuilding, setClass } from "./classes.ts";
import { clearGameHudButton } from "./free_433b20.js";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x475a90
export class CResidentialBuilding2 extends CResidentialBuilding {
    // Original: sub_402740 at 0x402740
    // vtable slot +0x24; fastcall (this), plain ret (0x402752). `push eax` at 0x402743 only reserves [ebp-4].
    onAddedToWorld() {
      // its eax is returned
      return CMapObject.prototype.onAddedToWorld.call(this);
    }

    // Original: sub_402782 at 0x402782
    // vtable slot +0x154; ret 4 (0x402792). ecx is never read, but as a vtable-slot target it takes ecx
    // first (§7a Q1; _abi.json vslot_ecx_added): arg1 = ecx (unused), s0 = [ebp+8].
    computeIncomeForType(businessType: any) {
      // read-only table, stride 0x30 (_globals.md "0x4737c8", mutable=false)
      return ro_i32((Math.imul(businessType, 0x30) + 0x4737c8) >>> 0);
    }

    // Original: sub_402795 at 0x402795
    // vtable slot +0x10; thiscall (this, s0, s1), ret 8 (0x4027d3); s1 = [ebp+0xc] is never read.
    drawInfoPanel(surface: any, shiftHeld: any) {
      // loop push ebx
      // sub_437760 does not read ecx (0x437766 loads ecx from [0x477994]); its stack arg = i.
      for (let i = 0; ult(i, 6); i = (i + 1) | 0) {
        clearGameHudButton(i);
      }
      // vt+0x68 for CResidentialBuilding2 is sub_4025f0, which pops nothing (plain `ret` at 0x402623,
      // 0x40262c, 0x402635, 0x40263e), so the three pushed dwords stay on the stack and become
      // sub_437780's stack args 2..4 (sub_437780 ret 0x10 at 0x4378e3).
      // sub_4025f0's own ABI is (ecx) only, so it is called with arg1 alone (the pushes are not its params).
      const spriteId = this.getSpriteId();
      // its eax is returned
      return surface.drawSprite(int16(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_4027d6 at 0x4027d6
    // vtable slot +0xbc; ret 4 (0x4027da). Reads neither ecx nor its stack slot; as a vtable-slot target it
    // takes ecx first (§7a Q1; _abi.json vslot_ecx_added): arg1 = ecx (unused), s0 = [ebp+8] (unused).
    issueCommand(commandId: any) {
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_402776 at 0x402776
    // Vtable slot +0x2c of 0x475a90. thiscall, ret 4 (0x40277f); neither ecx nor [ebp+8] is read.
    // _abi.json: params [ecx, s0].
    onTimerEvent(eventCode: any) {
      return 1;
    }

    // Original: sub_402d70 at 0x402d70
    // Vtable slot +0x158 of 0x475a90. No stack args (ret at 0x402d79); ecx not read.
    // _abi.json: params [ecx].
    getStructureKind() {
      return 2;
    }

    // Original: sub_402753 at 0x402753
    // ctor: thiscall (this, s0, s1, s2), ret 0xc (0x402773).
    /** Constructor (CResidentialBuilding2). */
    initResidentialBuilding2(world: CWorld, packedPos: number, inhabitants: number): any {
      // CResidentialBuilding ctor
      this.initResidentialBuilding(world, packedPos, inhabitants);
      setClass(this, CResidentialBuilding2);
      return this;
    }
}

