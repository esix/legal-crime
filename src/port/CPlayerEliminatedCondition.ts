// CPlayerEliminatedCondition — vtable 0x491400, base CVictoryCondition (0x491370), size 0x8 (docs/specs/structs/Network.md
// §CPlayerEliminatedCondition; _layouts.json "CPlayerEliminatedCondition"). Created in sub_4043d0 (operator new(0x8) @0x404551).
// Slots +0x0 sub_463f00, +0x4 sub_463f62, +0x8 sub_4635e0.
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>
import type { CLocalPlayer, CWorld } from "./classes.ts";

// vtable 0x491400
export class CPlayerEliminatedCondition extends CVictoryCondition {
    // Original: sub_463f00 at 0x463f00
    // Vtable slot +0x0 (0x491400). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = world.
    // Returns 0 if some object of world list 1 has vt+0x78 == this+0x4, else 1.
    isEpisodeEndMet(world: CWorld) {
      // (ret 4: pops only the 1 pushed at 0x463f0e). The dwords 4 and 0 (pushed at 0x463f0c/0x463f0a) stay on the
      // stack and are the stack args of the list call [edx] at 0x463f1e (§7a stack-sharing).
      const objList = world.getCategoryList(1);
      let unit = objList.seek(4, 0);
      if (unit === 0) {
        return 1;
      }
      do {
        if (unit.getOwner() === this.player) {
          return 0;
        }
        unit = objList.seek(5, 0);
      } while (unit !== 0);
      return 1;                                       // jmp 0x463f26 -> mov eax, 1
    }

    // Original: sub_463f62 at 0x463f62
    // Vtable slot +0x4 (0x491400). __thiscall (ecx = this), 1 stack slot (ret 4). Returns this+0x4 != s0.
    isVictoryFor(player: any) {
      if (this.player !== player) {
        return 1;                                     // ret 0x4 with eax = 1
      }
      return 0;
    }

    // Original: sub_463ee0 at 0x463ee0
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 -> +0x4.
    /** Constructor (CPlayerEliminatedCondition). */
    initPlayerEliminatedCondition(ownerPlayer: CLocalPlayer): any {
      this.initVictoryCondition();                                  // preserves ecx, edx
      setClass(this, CPlayerEliminatedCondition);
      this.player = ownerPlayer;
      // (s0 is a player object pointer: esi pushed @0x40455f in sub_4043d0; compared with vt+0x78 owner in sub_463f00)
      return this;
    }
}
