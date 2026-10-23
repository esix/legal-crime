// Episode victory condition: a player owns at least N businesses of a given illegal kind (6 = any) inside a
// rectangle of the map. Built by the episode loader. Extends CVictoryCondition.
// boxMin / boxMax are packed cell positions (low 16 bits x, high 16 bits y, signed).
// Original: vtable 0x4913e8, size 0x18.
// <imports>
import { highInt16, int16 } from "../runtime/mem.js";
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>

export class CBusinessesInAreaCondition extends CVictoryCondition {
    // Original: sub_463cd8 at 0x463cd8
    // vtable slot +0x0. Walks world list 0; counts objects of kind 0 owned by player whose illegal kind equals
    // illegalKind (or is nonzero when illegalKind == 6) and whose position lies inside the box
    // [x(boxMin)..x(boxMax)] x [y(boxMin)..y(boxMax)] (signed words). Returns 1 once the count reaches
    // requiredCount, else 0.
    isEpisodeEndMet(world: any) {
      let count = 0;
      const objList = world.getCategoryList(0);
      let obj = objList.seek(4, 0);
      if (obj === 0) {
        return 0;
      }
      do {
        const pos = obj.getPosition();
        if (obj.getKind() === 0) {
          if (obj.getOwner() === this.player) {
            let pass = 0;
            if (obj.getIllegalKind() === this.illegalKind) {
              pass = 1;
            } else {
              if (obj.getIllegalKind() !== 0) {
                if (this.illegalKind === 6) {
                  pass = 1;
                }
              }
            }
            if (pass) {
              if (!(int16(this.boxMin) > int16(pos))) {
                if (!(int16(this.boxMax) < int16(pos))) {
                  if (!(highInt16(this.boxMin) > highInt16(pos))) {
                    if (!(highInt16(this.boxMax) < highInt16(pos))) {
                      count = ((count + 1) << 16) >> 16;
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
        obj = objList.seek(5, 0);
      } while (obj !== 0);
      return 0;
    }

    // Original: sub_463db8 at 0x463db8
    // vtable slot +0x4. Returns this.player == player.
    isVictoryFor(player: any) {
      if (this.player === player) {
        return 1;
      }
      return 0;
    }

    // Original: sub_463ca0 at 0x463ca0
    // Only the low word of required is kept.
    /** Constructor (CBusinessesInAreaCondition). */
    initBusinessesInAreaCondition(ownerPlayer: any, minCorner: any, maxCorner: any, kind: any, required: any): any {
      this.initVictoryCondition();
      setClass(this, CBusinessesInAreaCondition);
      this.player = ownerPlayer;
      // (ownerPlayer is a player object, compared with each object's owner in isEpisodeEndMet)
      this.boxMin = minCorner | 0;
      this.boxMax = maxCorner | 0;
      this.illegalKind = kind | 0;
      this.requiredCount = (required << 16) >> 16;
      return this;
    }
}
