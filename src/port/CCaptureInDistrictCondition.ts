// CCaptureInDistrictCondition — vtable 0x4913ac, base CVictoryCondition (0x491370), size 0xc (docs/specs/structs/Network.md
// §CCaptureInDistrictCondition). Episode goal condition (VCOND 6, created by sub_4670a5 @0x467b12).
// Slots: +0x0 sub_4638d0, +0x4 sub_463960, +0x8 sub_4635e0 (inherited).
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>

// vtable 0x4913ac
export class CCaptureInDistrictCondition extends CVictoryCondition {
    // Original: sub_4638d0 at 0x4638d0
    // vtable 0x4913ac slot +0x0. __thiscall (ecx = this, kept in edi @0x4638d6), 1 stack slot (ret 4): s0 = CWorld*.
    // Walks world list 0; returns 1 for the first object with vt+0x0 == 0, vt+0x78 == this->+0x4, vt+0x190 != 0,
    // vt+0x190 != 5 and vt+0x16c == this->+0x8; else 0.
    isEpisodeEndMet(world: any) {
      // The dwords 4 and 0 (pushed at 0x4638da/0x4638d8) stay on the stack as the args of [edx] (§7a stack-sharing).
      const objList = world.getCategoryList(0);
      let obj = objList.seek(4, 0);
      if (obj === 0) {
        return 0;
      }
      do {
        if (obj.getKind() === 0) {
          if (obj.getOwner() === this.player) {   // owner object pointer compare (§4: pointer equality is ===)
            if (obj.getIllegalKind() !== 0) {
              if ((obj.getIllegalKind() | 0) !== 5) {
                if ((obj.getDistrictClass() | 0) === this.districtClass) {
                  return 1;
                }
              }
            }
          }
        }
        obj = objList.seek(5, 0);
      } while (obj !== 0);
      return 0;
    }

    // Original: sub_463960 at 0x463960
    // vtable 0x4913ac slot +0x4. __thiscall (ecx = this), 1 stack slot (ret 4): returns this->+0x4 == s0 ? 1 : 0.
    isVictoryFor(player: any) {
      if (this.player === player) {                       // pointer compare (+0x4 holds a player object)
        return 1;
      }
      return 0;
    }

    // Original: sub_4638a6 at 0x4638a6
    // Ctor. __thiscall (ecx = this, kept in edx), 2 stack slots (ret 8 @0x4638c7): s0 -> +0x4, s1 -> +0x8.
    // Returns this (0x4638c4: mov eax, ecx — sub_4635b0 leaves ecx unchanged, disasm 0x4635b0..0x4635c3).
    /** Constructor (CCaptureInDistrictCondition). */
    initCaptureInDistrictCondition(ownerPlayer: any, district: any): any {
      this.initVictoryCondition();                                    // CVictoryCondition ctor
      setClass(this, CCaptureInDistrictCondition);
      this.player = ownerPlayer;
      // (s0 is a player object pointer: sub_467050 result @0x467b37; compared with the vt+0x78 owner in sub_4638d0)
      this.districtClass = district | 0;
      return this;
    }
}
