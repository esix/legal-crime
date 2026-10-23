// Episode-end condition met once the first player's net income exceeds a threshold. Built only by the episode
// loader. Base CVictoryCondition.
// Original: vtable 0x49137c, size 0xc.
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>

// vtable 0x49137c
export class CNetIncomeCondition extends CVictoryCondition {
    // Original: sub_463610 at 0x463610
    // Returns 1 if the first player in world list 2 has net income above the threshold (signed), else 0.
    isEpisodeEndMet(world: any) {
      const objList = world.getCategoryList(2);
      const playerObj = objList.seek(4, 0);
      // the original does not check for a null player
      const netIncome = playerObj.getNetIncome();
      if ((netIncome | 0) > (this.netIncomeThreshold | 0)) {
        return 1;
      }
      return 0;
    }

    // Original: sub_463650 at 0x463650
    // Always true; neither this nor the player is read.
    isVictoryFor(player: any) {
      return 1;
    }

    // Original: sub_4635e7 at 0x4635e7
    /** Constructor (CNetIncomeCondition). */
    initNetIncomeCondition(ownerPlayer: any, threshold: any): any {
      this.initVictoryCondition();
      setClass(this, CNetIncomeCondition);
      this.player = ownerPlayer;
      this.netIncomeThreshold = threshold | 0;
      return this;
    }
}
