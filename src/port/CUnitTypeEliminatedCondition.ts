// CUnitTypeEliminatedCondition — vtable 0x4913d0, base CVictoryCondition (0x491370), size 0xc (docs/specs/structs/Network.md
// §CUnitTypeEliminatedCondition). Episode goal condition (VCOND 3, created by sub_4670a5 @0x4679d3).
// Slots: +0x0 sub_463b04, +0x4 sub_463b74, +0x8 sub_4635e0 (inherited).
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>
import type { CLocalPlayer, CWorld } from "./classes.ts";

// vtable 0x4913d0
export class CUnitTypeEliminatedCondition extends CVictoryCondition {
    // Original: sub_463b04 at 0x463b04
    // vtable 0x4913d0 slot +0x0. __thiscall (ecx = this, spilled [ebp-0x4] @0x463b0b), 1 stack slot (ret 4): s0 = CWorld*.
    // Walks world list 1; returns 0 as soon as an object has vt+0x18c == this->+0x8 and vt+0x54 != 0, else 1.
    isEpisodeEndMet(world: CWorld) {
      // The dwords 4 and 0 (pushed at 0x463b10/0x463b0e) stay on the stack as the args of [edx] (§7a stack-sharing).
      const objList = world.getCategoryList(1);
      let unit = objList.seek(4, 0);
      if (unit === 0) {
        return 1;
      }
      do {
        if ((unit.getUnitType() | 0) === this.unitType) {
          if (unit.isAlive() !== 0) {
            return 0;
          }
        }
        unit = objList.seek(5, 0);
      } while (unit !== 0);
      return 1;
    }

    // Original: sub_463b74 at 0x463b74
    // vtable 0x4913d0 slot +0x4. __thiscall (ecx = this), 1 stack slot (ret 4): returns this->+0x4 == s0 ? 1 : 0.
    isVictoryFor(player: any) {
      if (this.player === player) {                       // pointer compare (+0x4 holds a player object, §4)
        return 1;
      }
      return 0;
    }

    // Original: sub_463ae0 at 0x463ae0
    // Ctor. __thiscall (ecx = this, kept in edx), 2 stack slots (ret 8 @0x463b01): s0 -> +0x4, s1 -> +0x8.
    // Returns this (0x463afe: mov eax, ecx — sub_4635b0 leaves ecx unchanged, disasm 0x4635b0..0x4635c3).
    /** Constructor (CUnitTypeEliminatedCondition). */
    initUnitTypeEliminatedCondition(ownerPlayer: CLocalPlayer, unitTypeId: number): any {
      this.initVictoryCondition();                                    // CVictoryCondition ctor
      setClass(this, CUnitTypeEliminatedCondition);
      this.player = ownerPlayer;
      this.unitType = unitTypeId | 0;
      return this;
    }
}
