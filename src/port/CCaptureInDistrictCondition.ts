// Episode victory condition, VCOND type 6 (VCOND_TYPE.CAPTURE_IN_DISTRICT in world/episodeFile.ts): the player
// owns a building of a given district class that runs an illegal operation. Extends CVictoryCondition.
// Original: vtable 0x4913ac, size 0xc.
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
import { ILLEGAL_KIND, KIND, LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CBusinessBuilding, CPlayer, CWorld } from "./classes.ts";

export class CCaptureInDistrictCondition extends CVictoryCondition {
    player: CPlayer | 0 = 0;   // +0x04 0 when the episode file names no such player
    districtClass = 0;         // +0x08 DISTRICT_CLASS

    // Original: sub_4638d0 at 0x4638d0
    /**
     * Walks the world's building list; returns 1 for the first business (KIND.BUSINESS) owned by this player whose
     * illegal kind is neither LEGAL nor SUPPORT and whose district class matches; else 0.
     */
    isEpisodeEndMet(world: CWorld): 0 | 1 {
      const objList = world.getCategoryList(WORLD_LIST.BUILDINGS);
      let obj = objList.seek(LIST_OP.FIRST, 0);
      if (obj === 0) {
        return 0;
      }
      do {
        if (obj.getKind() === KIND.BUSINESS) {
          if (obj.getOwner() === this.player) {
            if ((obj as CBusinessBuilding).getIllegalKind() !== ILLEGAL_KIND.LEGAL) {
              if (((obj as CBusinessBuilding).getIllegalKind() | 0) !== ILLEGAL_KIND.SUPPORT) {
                if ((obj.getDistrictClass() | 0) === this.districtClass) {
                  return 1;
                }
              }
            }
          }
        }
        obj = objList.seek(LIST_OP.NEXT, 0);
      } while (obj !== 0);
      return 0;
    }

    // Original: sub_463960 at 0x463960
    /** Returns 1 if this condition belongs to the given player. */
    isVictoryFor(player: CPlayer | 0): 0 | 1 {
      if (this.player === player) {
        return 1;
      }
      return 0;
    }

    // Original: sub_4638a6 at 0x4638a6
    /**
     * Constructor (CCaptureInDistrictCondition).
     *
     * Returns this.
     */
    initCaptureInDistrictCondition(ownerPlayer: CPlayer | 0, district: number): this {
      this.initVictoryCondition();
      setClass(this, CCaptureInDistrictCondition);
      this.player = ownerPlayer;
      this.districtClass = district | 0;
      return this;
    }
}
