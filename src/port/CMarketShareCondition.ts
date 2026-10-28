// Episode victory condition, VCOND type 5 (VCOND_TYPE.MARKET_SHARE in world/episodeFile.ts): a player's share of
// a market exceeds a threshold (a float32). Extends CVictoryCondition.
// Original: vtable 0x4913b8, size 0x10.
// <imports>
import { fromDouble, toFloat32, x87Lt } from "../runtime/x87.ts";
import { CVictoryCondition, setClass } from "./classes.ts";
import { LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

// vtable 0x4913b8
export class CMarketShareCondition extends CVictoryCondition {
    declare player: CPlayer | 0;        // 0 when the episode file names no such player
    declare marketShareThreshold: number; // float32
    declare marketIndex: number;

    // Original: sub_4639b0 at 0x4639b0
    // Takes the FIRST object of WORLD_LIST.PLAYERS (no NULL check), reads its share of marketIndex and returns 1 if
    // marketShareThreshold < share (ordered), else 0. Quirk of the original (kept): this.player is ignored, so the
    // condition tests the first player whichever player the episode file names.
    isEpisodeEndMet(world: CWorld) {
      const objList = world.getCategoryList(WORLD_LIST.PLAYERS);
      // The original does not test for NULL here; an empty player list dereferences NULL, ported literally.
      const playerObj = objList.seek(LIST_OP.FIRST, 0) as CPlayer;
      const shareOut = playerObj.getMarketShare(this.marketIndex);
      const shareFp = fromDouble(shareOut);
      const thresholdFp = fromDouble(this.marketShareThreshold);
      if (x87Lt(thresholdFp, shareFp)) {                              // threshold < share
        return 1;
      }
      return 0;
    }

    // Original: sub_463a07 at 0x463a07
    isVictoryFor(player: CPlayer | 0) {
      return 1;
    }

    // Original: sub_463980 at 0x463980
    // Returns this.
    /** Constructor (CMarketShareCondition). */
    initMarketShareCondition(ownerPlayer: CPlayer | 0, threshold: number, market: number): this {
      this.initVictoryCondition();
      setClass(this, CMarketShareCondition);
      this.player = ownerPlayer;
      // The threshold is stored as float32
      this.marketShareThreshold = toFloat32(fromDouble(threshold));
      this.marketIndex = market | 0;
      return this;
    }
}
