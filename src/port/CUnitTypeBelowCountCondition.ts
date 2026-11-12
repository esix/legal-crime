// Episode victory condition, VCOND type 9 (VCOND_TYPE.UNIT_TYPE_BELOW_COUNT in world/episodeFile.ts), owned by
// one player: met when fewer than a given number of living units of one type remain in the world. Extends
// CVictoryCondition.
// Original: vtable 0x491418, size 0x10.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CVictoryCondition, setClass } from "./classes.ts";
import { LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

// vtable 0x491418
export class CUnitTypeBelowCountCondition extends CVictoryCondition {
    player: CPlayer | 0 = 0;   // +0x04 0 when the episode file names no such player
    unitType = 0;              // +0x08
    countLimit = 0;            // +0x0c int16

    // Original: sub_464051 at 0x464051
    // Counts (as int16) the living objects of WORLD_LIST.CHARACTERS whose unit type matches; returns 1 if the limit is
    // greater than that count, else 0.
    isEpisodeEndMet(world: CWorld) {
      let aliveCount = 0;
      const objList = world.getCategoryList(WORLD_LIST.CHARACTERS);
      let unit = objList.seek(LIST_OP.FIRST, 0);
      if (unit !== 0) {
        do {
          if (unit.getUnitType() === this.unitType) {
            if (unit.isAlive() !== 0) {
              aliveCount = int16(aliveCount + 1);
            }
          }
          unit = objList.seek(LIST_OP.NEXT, 0);
        } while (unit !== 0);
      }
      if (this.countLimit > aliveCount) {
        return 1;
      }
      return 0;
    }

    // Original: sub_4640d0 at 0x4640d0
    // Returns 1 if this condition belongs to the given player.
    isVictoryFor(player: CPlayer | 0) {
      if (this.player === player) {
        return 1;
      }
      return 0;
    }

    // Original: sub_464025 at 0x464025
    /**
     * Constructor (CUnitTypeBelowCountCondition).
     *
     * The limit is stored as a 16-bit value.
     */
    initUnitTypeBelowCountCondition(ownerPlayer: CPlayer | 0, unitTypeId: number, limit: number): this {
      this.initVictoryCondition();
      setClass(this, CUnitTypeBelowCountCondition);
      this.player = ownerPlayer;
      this.unitType = unitTypeId | 0;
      this.countLimit = int16(limit);
      return this;
    }
}
