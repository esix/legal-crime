// Episode goal condition (VCOND 4): met once any unit of a given type exists in the world.
// Extends CVictoryCondition; created by the episode loader.
// Original: vtable 0x491394, size 0xc.
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>

// vtable 0x491394
export class CRecruitUnitTypeCondition extends CVictoryCondition {
    // Original: sub_463774 at 0x463774
    // Walks world list 1; returns 1 as soon as an object's unit type equals this.unitType, else 0.
    isEpisodeEndMet(world: any) {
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
    // Always 1; the player is not looked at.
    isVictoryFor(player: any) {
      return 1;
    }

    // Original: sub_463750 at 0x463750
    // Returns this.
    /** Constructor (CRecruitUnitTypeCondition). */
    initRecruitUnitTypeCondition(ownerPlayer: any, unitTypeId: any): any {
      this.initVictoryCondition();
      setClass(this, CRecruitUnitTypeCondition);
      this.player = ownerPlayer;
      this.unitType = unitTypeId | 0;
      return this;
    }
}
