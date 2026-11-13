// Episode victory condition, VCOND type 3 (VCOND_TYPE.UNIT_TYPE_ELIMINATED in world/episodeFile.ts): no living
// unit of a given type remains. Extends CVictoryCondition.
// Original: vtable 0x4913d0, size 0xc.
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
import { LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

export class CUnitTypeEliminatedCondition extends CVictoryCondition {
    player: CPlayer | 0 = 0;   // +0x04 0 when the episode file names no such player
    unitType = 0;              // +0x08 UNIT_TYPE

    // Original: sub_463b04 at 0x463b04
    /** Walks the world's unit list; returns 0 as soon as a living unit of the wanted type is found, else 1. */
    isEpisodeEndMet(world: CWorld): 0 | 1 {
      const objList = world.getCategoryList(WORLD_LIST.CHARACTERS);
      let unit = objList.seek(LIST_OP.FIRST, 0);
      if (unit === 0) {
        return 1;
      }
      do {
        if ((unit.getUnitType() | 0) === this.unitType) {
          if (unit.isAlive()) {
            return 0;
          }
        }
        unit = objList.seek(LIST_OP.NEXT, 0);
      } while (unit !== 0);
      return 1;
    }

    // Original: sub_463b74 at 0x463b74
    /** Returns 1 if this condition belongs to the given player. */
    isVictoryFor(player: CPlayer | 0): 0 | 1 {
      if (this.player === player) {
        return 1;
      }
      return 0;
    }

    // Original: sub_463ae0 at 0x463ae0
    /**
     * Constructor (CUnitTypeEliminatedCondition).
     *
     * Returns this.
     */
    initUnitTypeEliminatedCondition(ownerPlayer: CPlayer | 0, unitTypeId: number): this {
      this.initVictoryCondition();
      setClass(this, CUnitTypeEliminatedCondition);
      this.player = ownerPlayer;
      this.unitType = unitTypeId | 0;
      return this;
    }
}
