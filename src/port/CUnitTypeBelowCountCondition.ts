// CUnitTypeBelowCountCondition — vtable 0x491418, base CVictoryCondition (0x491370), size 0x10 (docs/specs/structs/Network.md
// §CUnitTypeBelowCountCondition; _layouts.json "CUnitTypeBelowCountCondition"). Built by the episode loader sub_4670a5
// (operator new(0x10) @0x46748d -> sub_464025 @0x4674bb).
// Slots +0x0 sub_464051, +0x4 sub_4640d0, +0x8 sub_4635e0.
// <imports>
import { int16 } from "../runtime/mem.js";
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>

// vtable 0x491418
export class CUnitTypeBelowCountCondition extends CVictoryCondition {
    // Original: sub_464051 at 0x464051
    // Vtable slot +0x0 (0x491418). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = world.
    // Counts (int16, di) the objects of world list 1 with vt+0x18c == this+0x8 and vt+0x54 != 0.
    // Returns 1 if word +0xc > count (signed), else 0.
    isEpisodeEndMet(world: any) {
      let aliveCount = 0;                                      // only di is used afterwards
      // (ret 4: pops only the 1 pushed at 0x464062). The dwords 4 and 0 (pushed at 0x464060/0x46405f) stay on the
      // stack and are the stack args of the list call [edx] at 0x464072 (§7a stack-sharing).
      const objList = world.getCategoryList(1);
      let unit = objList.seek(4, 0);
      if (unit !== 0) {
        do {
          if (unit.getUnitType() === this.unitType) {
            if (unit.isAlive() !== 0) {
              aliveCount = ((aliveCount + 1) << 16) >> 16;
            }
          }
          unit = objList.seek(5, 0);
        } while (unit !== 0);
      }
      if (this.countLimit > aliveCount) {
        return 1;                                     // ret 0x4 with eax = 1
      }
      return 0;
    }

    // Original: sub_4640d0 at 0x4640d0
    // Vtable slot +0x4 (0x491418). __thiscall (ecx = this), 1 stack slot (ret 4). Returns this+0x4 == s0.
    isVictoryFor(player: any) {
      if (this.player === player) {
        return 1;                                     // ret 0x4 with eax = 1
      }
      return 0;
    }

    // Original: sub_464025 at 0x464025
    // Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 -> +0x4, s1 -> +0x8, low word of s2 -> +0xc.
    /** Constructor (CUnitTypeBelowCountCondition). */
    initUnitTypeBelowCountCondition(ownerPlayer: any, unitTypeId: any, limit: any): any {
      this.initVictoryCondition();                                  // preserves ecx, edx
      setClass(this, CUnitTypeBelowCountCondition);
      this.player = ownerPlayer;
      // (s0 is a player object pointer: sub_467050 result @0x4674b8)
      this.unitType = unitTypeId | 0;
      this.countLimit = (limit << 16) >> 16;
      return this;
    }
}
