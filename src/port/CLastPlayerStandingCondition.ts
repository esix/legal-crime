// CLastPlayerStandingCondition — vtable 0x49140c, base CVictoryCondition (0x491370), size 0x4 (docs/specs/structs/Network.md
// §CLastPlayerStandingCondition; _layouts.json "CLastPlayerStandingCondition"). Built by the episode loader sub_4670a5
// (operator new(0x4) @0x4677aa -> sub_463f81). No fields beyond the vtable.
// Slots +0x0 sub_463f97, +0x4 sub_464010, +0x8 sub_4635e0.
// <imports>
import { int16 } from "../runtime/mem.js";
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x49140c
export class CLastPlayerStandingCondition extends CVictoryCondition {
    // Original: sub_463f97 at 0x463f97
    // Vtable slot +0x0 (0x49140c). ecx not read (Q1: takes ecx). 1 stack slot (ret 4): s0 = world.
    // Counts (int16, di) the objects of world list 2 with vt+0x54 != 0. Returns 1 if the count is 0, or if it is
    // 1 and the list's CList count (sub_414d80) is > 1 (signed word); else 0.
    isEpisodeEndMet(world: CWorld) {
      let aliveCount = 0;                                      // only di is used afterwards
      // (ret 4: pops only the 2 pushed at 0x463fa2). The dwords 4 and 0 (pushed at 0x463fa0/0x463f9f) stay on the
      // stack and are the stack args of the list call [edx] at 0x463fb2 (§7a stack-sharing).
      const objList = world.getCategoryList(2);
      let playerObj = objList.seek(4, 0);
      while (playerObj !== 0) {
        if (playerObj.isAlive() !== 0) {
          aliveCount = ((aliveCount + 1) << 16) >> 16;
        }
        playerObj = objList.seek(5, 0);
      }
      if (aliveCount !== 0) {
        if (aliveCount !== 1) {
          return 0;
        }
        // the CObList's embedded CList
        const count = objList.field_0x4.getCount();
        if (int16(count) <= 1) {
          return 0;
        }
      }
      return 1;
    }

    // Original: sub_464010 at 0x464010
    // Vtable slot +0x4 (0x49140c). ecx not read (Q1: takes ecx). 1 stack slot (ret 4): s0 = object.
    // Returns 1 if s0->vt[+0x54]() != 0, else 0.
    isVictoryFor(player: any) {
      const alive = player.isAlive();
      // inc eax  -> (eax == 0) ? 0 : 1
      return (alive >>> 0) < 1 ? 0 : 1;
    }

    // Original: sub_463f81 at 0x463f81
    // Ctor. __thiscall (ecx = this), no stack slots (plain ret).
    /** Constructor (CLastPlayerStandingCondition). */
    initLastPlayerStandingCondition(): any {
      this.initVictoryCondition();                                  // preserves ecx, edx
      setClass(this, CLastPlayerStandingCondition);
      return this;
    }
}
