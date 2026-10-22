// CNetMsg_49137c — vtable 0x49137c, base CNetMsgBase (0x491370), size 0xc (docs/specs/structs/Network.md
// §CNetMsg_49137c; _layouts.json "CNetMsg_49137c"). Built only by the episode loader sub_4670a5
// (operator new(0xc) @0x46790a -> sub_4635e7). Slots +0x0 sub_463610, +0x4 sub_463650, +0x8 sub_4635e0.
// <imports>
import { CNetMsgBase, setClass } from "./classes.ts";
// </imports>

// vtable 0x49137c
export class CNetMsg_49137c extends CNetMsgBase {
    // Original: sub_463610 at 0x463610
    // Vtable slot +0x0 (0x49137c). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = world.
    // Returns 1 if the first object of world list 2 has vt+0x64 value > this+0x8 (signed), else 0.
    isEpisodeEndMet(world: any): any {
      // (ret 4: pops only the 2). The dwords 4 and 0 (pushed at 0x46361b/0x463619) stay on the stack and are the
      // stack args of the list call [edx] at 0x46362d (§7a stack-sharing).
      const objList = world.getCategoryList(2);
      const playerObj = objList.seek(4, 0);
      // no NULL test on ebx in the original
      const netIncome = playerObj.getNetIncome();
      if ((netIncome | 0) > (this.netIncomeThreshold | 0)) {
        return 0x1;                                     // ret 0x4 with eax = 1
      }
      return 0;
    }

    // Original: sub_463650 at 0x463650
    // Vtable slot +0x4 (0x49137c). ecx and s0 not read (Q1: takes ecx). 1 stack slot (ret 4).
    isVictoryFor(player: any): any {
      return 0x1;
    }

    // Original: sub_4635e7 at 0x4635e7
    // Ctor. __thiscall (ecx = this), 2 stack slots (ret 8): s0 -> +0x4, s1 -> +0x8.
    /** Constructor (CNetMsg_49137c). */
    initNetMsg49137c(ownerPlayer: any, threshold: any): any {
      this.initNetMsgBase();                                  // preserves ecx, edx
      setClass(this, CNetMsg_49137c);
      this.player = ownerPlayer;
      this.netIncomeThreshold = threshold | 0;
      return this;
    }
}
