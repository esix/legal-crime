// Episode victory condition, VCOND type 5 (VCOND_TYPE.MARKET_SHARE in world/episodeFile.ts): a player's share of
// a market exceeds a threshold (a float32). Extends CVictoryCondition.
// Original: vtable 0x4913b8, size 0x10.
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
import { LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

// vtable 0x4913b8
export class CMarketShareCondition extends CVictoryCondition {
    player: CPlayer | 0 = 0;    // +0x04 0 when the episode file names no such player
    marketShareThreshold = 0;   // +0x08 float
    marketIndex = 0;            // +0x0c

    // Original: sub_4639b0 at 0x4639b0
    /**
     * Takes the FIRST object of WORLD_LIST.PLAYERS (no NULL check), reads its share of marketIndex and returns 1 if
     * marketShareThreshold < share, else 0.
     *
     * Original quirk: this.player is ignored, so the condition tests the first player whichever player the episode file
     * names.
     */
    isEpisodeEndMet(world: CWorld): 0 | 1 {
      const objList = world.getCategoryList(WORLD_LIST.PLAYERS);
      // The original does not test for NULL here; an empty player list dereferences NULL, ported literally.
      const playerObj = objList.seek(LIST_OP.FIRST, 0) as CPlayer;
      const shareOut = playerObj.getMarketShare(this.marketIndex);
      if (this.marketShareThreshold < shareOut) {
        return 1;
      }
      return 0;
    }

    // Original: sub_463a07 at 0x463a07
    /** Always returns 1; the player is not read. */
    isVictoryFor(player: CPlayer | 0): 0 | 1 {
      return 1;
    }

    // Original: sub_463980 at 0x463980
    /**
     * Constructor (CMarketShareCondition).
     *
     * Returns this.
     */
    initMarketShareCondition(ownerPlayer: CPlayer | 0, threshold: number, market: number): this {
      this.initVictoryCondition();
      setClass(this, CMarketShareCondition);
      this.player = ownerPlayer;
      // The threshold is stored as float32
      this.marketShareThreshold = Math.fround(threshold);
      this.marketIndex = market | 0;
      return this;
    }
}
