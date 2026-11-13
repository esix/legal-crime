// Episode victory condition, VCOND type 8 (VCOND_TYPE.BUSINESSES_IN_AREA in world/episodeFile.ts): a player owns
// at least N businesses of a given illegal kind (or any) inside a rectangle of the map. Extends CVictoryCondition.
// boxMin / boxMax are packed cell positions (low 16 bits x, high 16 bits y, signed).
// Original: vtable 0x4913e8, size 0x18.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CVictoryCondition, setClass } from "./classes.ts";
import { ILLEGAL_KIND, KIND, LIST_OP, WORLD_LIST } from "./ids.ts";
import { posX, posY } from "./world/pos.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CBusinessBuilding, CPlayer, CWorld } from "./classes.ts";

// The illegalKind value that matches any illegal business (it is not an ILLEGAL_KIND).
const ANY_ILLEGAL_KIND = 6;

export class CBusinessesInAreaCondition extends CVictoryCondition {
    player: CPlayer | 0 = 0;   // +0x04 0 when the episode file names no such player
    boxMin: PackedPos = 0;     // +0x08 packed x/y
    boxMax: PackedPos = 0;     // +0x0c packed x/y
    illegalKind = 0;           // +0x10 ILLEGAL_KIND, or ANY_ILLEGAL_KIND
    requiredCount = 0;         // +0x14 int16

    // Original: sub_463cd8 at 0x463cd8
    /**
     * Walks WORLD_LIST.BUILDINGS; counts businesses owned by player whose illegal kind equals
     * illegalKind (or is not LEGAL when illegalKind == ANY_ILLEGAL_KIND) and whose position lies inside the box
     * [x(boxMin)..x(boxMax)] x [y(boxMin)..y(boxMax)] (signed words).
     *
     * Returns 1 once the count reaches
     * requiredCount, else 0.
     */
    isEpisodeEndMet(world: CWorld): 0 | 1 {
      let count = 0;
      const objList = world.getCategoryList(WORLD_LIST.BUILDINGS);
      let obj = objList.seek(LIST_OP.FIRST, 0);
      if (obj === 0) {
        return 0;
      }
      do {
        const pos = obj.getPosition();
        if (obj.getKind() === KIND.BUSINESS) {
          if (obj.getOwner() === this.player) {
            let kindMatches = false;
            if ((obj as CBusinessBuilding).getIllegalKind() === this.illegalKind) {
              kindMatches = true;
            } else {
              if ((obj as CBusinessBuilding).getIllegalKind() !== ILLEGAL_KIND.LEGAL) {
                if (this.illegalKind === ANY_ILLEGAL_KIND) {
                  kindMatches = true;
                }
              }
            }
            if (kindMatches) {
              if (!(posX(this.boxMin) > posX(pos))) {
                if (!(posX(this.boxMax) < posX(pos))) {
                  if (!(posY(this.boxMin) > posY(pos))) {
                    if (!(posY(this.boxMax) < posY(pos))) {
                      count = int16(count + 1);
                      if (!(this.requiredCount > count)) {
                        return 1;
                      }
                    }
                  }
                }
              }
            }
          }
        }
        obj = objList.seek(LIST_OP.NEXT, 0);
      } while (obj !== 0);
      return 0;
    }

    // Original: sub_463db8 at 0x463db8
    /** Returns this.player == player. */
    isVictoryFor(player: CPlayer | 0): 0 | 1 {
      if (this.player === player) {
        return 1;
      }
      return 0;
    }

    // Original: sub_463ca0 at 0x463ca0
    /**
     * Constructor (CBusinessesInAreaCondition).
     *
     * Only the low word of required is kept.
     */
    initBusinessesInAreaCondition(ownerPlayer: CPlayer | 0, minCorner: PackedPos, maxCorner: PackedPos, kind: number, required: number): this {
      this.initVictoryCondition();
      setClass(this, CBusinessesInAreaCondition);
      this.player = ownerPlayer;
      // (ownerPlayer is a player object, compared with each object's owner in isEpisodeEndMet)
      this.boxMin = minCorner | 0;
      this.boxMax = maxCorner | 0;
      this.illegalKind = kind | 0;
      this.requiredCount = int16(required);
      return this;
    }
}
