// CBusinessCountCondition — vtable 0x4913c4, base CVictoryCondition (0x491370), size 0x10 (docs/specs/structs/Network.md
// §CBusinessCountCondition). Episode goal condition (VCOND 2, created by sub_4670a5 @0x46796e). +0x8 is a word.
// Slots: +0x0 sub_463a40, +0x4 sub_463ac0, +0x8 sub_4635e0 (inherited).
// <imports>
import { int16 } from "../runtime/mem.js";
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>

// vtable 0x4913c4
export class CBusinessCountCondition extends CVictoryCondition {
    // Original: sub_463a40 at 0x463a40
    // vtable 0x4913c4 slot +0x0. __thiscall (ecx = this, kept in edi @0x463a47), 1 stack slot (ret 4): s0 = CWorld*.
    // Counts (16-bit) the objects of world list 0 with vt+0x0 == 0, vt+0x78 == this->+0x4 and vt+0x190 == this->+0xc;
    // returns 1 if (int16) this->+0x8 <= count (signed), else 0.
    isEpisodeEndMet(world: any) {
      let count = 0;
      // The dwords 4 and 0 (pushed at 0x463a51/0x463a4f) stay on the stack as the args of [edx] (§7a stack-sharing).
      const objList = world.getCategoryList(0);
      let obj = objList.seek(4, 0);
      if (obj !== 0) {
        do {
          if (obj.getKind() === 0) {
            if (obj.getOwner() === this.player) {   // owner object pointer compare (§4: pointer equality is ===)
              if ((obj.getIllegalKind() | 0) === this.illegalKind) {
                count = ((count + 1) << 16) >> 16;
              }
            }
          }
          obj = objList.seek(5, 0);
        } while (obj !== 0);
      }
      if (int16(this.requiredCount) <= count) {
        return 1;
      }
      return 0;
    }

    // Original: sub_463ac0 at 0x463ac0
    // vtable 0x4913c4 slot +0x4. __thiscall (ecx = this), 1 stack slot (ret 4): returns this->+0x4 == s0 ? 1 : 0.
    isVictoryFor(player: any) {
      if (this.player === player) {                       // pointer compare (+0x4 holds a player object, §4)
        return 1;
      }
      return 0;
    }

    // Original: sub_463a13 at 0x463a13
    // Ctor. __thiscall (ecx = this, kept in edx), 3 stack slots (ret 0xc @0x463a3c): s0 -> +0x4, s1 (low word) -> +0x8,
    // s2 -> +0xc. Returns this (0x463a39: mov eax, ecx — sub_4635b0 leaves ecx unchanged, disasm 0x4635b0..0x4635c3).
    /** Constructor (CBusinessCountCondition). */
    initBusinessCountCondition(ownerPlayer: any, required: any, kind: any): any {
      this.initVictoryCondition();                                    // CVictoryCondition ctor
      setClass(this, CBusinessCountCondition);
      this.player = ownerPlayer;
      this.requiredCount = int16(required);
      this.illegalKind = kind | 0;
      return this;
    }
}
