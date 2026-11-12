// Episode victory condition, VCOND type 2 (VCOND_TYPE.BUSINESS_COUNT in world/episodeFile.ts): the player owns at
// least N businesses of a given illegal kind. Extends CVictoryCondition.
// Original: vtable 0x4913c4, size 0x10.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CVictoryCondition, setClass } from "./classes.ts";
import { KIND, LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CBusinessBuilding, CPlayer, CWorld } from "./classes.ts";

// vtable 0x4913c4
export class CBusinessCountCondition extends CVictoryCondition {
    player: CPlayer | 0 = 0;   // +0x04 0 when the episode file names no such player
    requiredCount = 0;         // +0x08 int16
    illegalKind = 0;           // +0x0c

    // Original: sub_463a40 at 0x463a40
    // Counts (16-bit) the businesses (KIND.BUSINESS) of WORLD_LIST.BUILDINGS owned by this player with this
    // illegal kind; returns 1 if the required count (signed 16-bit) <= count, else 0.
    isEpisodeEndMet(world: CWorld) {
      let count = 0;
      const objList = world.getCategoryList(WORLD_LIST.BUILDINGS);
      let obj = objList.seek(LIST_OP.FIRST, 0);
      if (obj !== 0) {
        do {
          if (obj.getKind() === KIND.BUSINESS) {
            if (obj.getOwner() === this.player) {   // owner object identity compare
              if (((obj as CBusinessBuilding).getIllegalKind() | 0) === this.illegalKind) {
                count = int16(count + 1);
              }
            }
          }
          obj = objList.seek(LIST_OP.NEXT, 0);
        } while (obj !== 0);
      }
      if (int16(this.requiredCount) <= count) {
        return 1;
      }
      return 0;
    }

    // Original: sub_463ac0 at 0x463ac0
    // Returns 1 if the condition belongs to the given player, else 0.
    isVictoryFor(player: CPlayer | 0) {
      if (this.player === player) {                       // player object identity compare
        return 1;
      }
      return 0;
    }

    // Original: sub_463a13 at 0x463a13
    /**
     * Constructor (CBusinessCountCondition).
     *
     * Stores the player, the required count (low 16 bits) and the illegal kind. Returns this.
     */
    initBusinessCountCondition(ownerPlayer: CPlayer | 0, required: number, kind: number): this {
      this.initVictoryCondition();
      setClass(this, CBusinessCountCondition);
      this.player = ownerPlayer;
      this.requiredCount = int16(required);
      this.illegalKind = kind | 0;
      return this;
    }
}
