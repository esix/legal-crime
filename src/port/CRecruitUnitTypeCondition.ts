// CRecruitUnitTypeCondition — vtable 0x491394, base CVictoryCondition (0x491370), size 0xc (docs/specs/structs/Network.md
// §CRecruitUnitTypeCondition). Episode goal condition (VCOND 4, created by sub_4670a5 @0x467a32).
// Slots: +0x0 sub_463774, +0x4 sub_4637e0, +0x8 sub_4635e0 (inherited).
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>

// vtable 0x491394
export class CRecruitUnitTypeCondition extends CVictoryCondition {
    // Original: sub_463774 at 0x463774
    // vtable 0x491394 slot +0x0. __thiscall (ecx = this, spilled [ebp-0x4] @0x46377b), 1 stack slot (ret 4): s0 = CWorld*.
    // Walks world list 1; returns 1 as soon as an object's vt+0x18c equals this->+0x8, else 0.
    isEpisodeEndMet(world: any) {
      // The dwords 4 and 0 (pushed at 0x463780/0x46377e) stay on the stack as the args of [edx] (§7a stack-sharing).
      const objList = world.getCategoryList(1);
      let unit = objList.seek(4, 0);
      if (unit === 0) {
        return 0;
      }
      do {
        if ((unit.getUnitType() | 0) === this.unitType) {
          return 1;
        }
        unit = objList.seek(5, 0);
      } while (unit !== 0);
      return 0;
    }

    // Original: sub_4637e0 at 0x4637e0
    // vtable 0x491394 slot +0x4. ecx unread (Q1: vtable-slot target takes ecx), 1 stack slot never read (ret 4 @0x4637e9).
    isVictoryFor(player: any) {
      return 1;
    }

    // Original: sub_463750 at 0x463750
    // Ctor. __thiscall (ecx = this, kept in edx), 2 stack slots (ret 8 @0x463771): s0 -> +0x4, s1 -> +0x8.
    // Returns this (0x46376e: mov eax, ecx — sub_4635b0 leaves ecx unchanged, disasm 0x4635b0..0x4635c3).
    /** Constructor (CRecruitUnitTypeCondition). */
    initRecruitUnitTypeCondition(ownerPlayer: any, unitTypeId: any): any {
      this.initVictoryCondition();                                    // CVictoryCondition ctor
      setClass(this, CRecruitUnitTypeCondition);
      this.player = ownerPlayer;
      this.unitType = unitTypeId | 0;
      return this;
    }
}
