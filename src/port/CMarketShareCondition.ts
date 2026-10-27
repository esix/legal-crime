// Episode goal condition VCOND 5: a player's share of a market exceeds a threshold (a float32).
// Base CVictoryCondition.
// Original: vtable 0x4913b8, size 0x10.
// <imports>
import { fcomSW, fromDouble, toFloat32 } from "../runtime/x87.ts";
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

// vtable 0x4913b8
export class CMarketShareCondition extends CVictoryCondition {
    declare player: CPlayer | 0;        // 0 when the episode file names no such player
    declare marketShareThreshold: number; // float32
    declare marketIndex: number;

    // Original: sub_4639b0 at 0x4639b0
    // Takes the FIRST object of world list 2 (no NULL check), reads its share of marketIndex and returns 1 if
    // marketShareThreshold < share (ordered), else 0.
    isEpisodeEndMet(world: CWorld) {
      const objList = world.getCategoryList(2);
      const playerObj = objList.seek(4, 0);
      // Float local written by the callee, which returns the same reference
      // (the original does not test for NULL here; an empty list 2 dereferences NULL, ported literally)
      const shareOut = playerObj.getMarketShare(this.marketIndex);
      const st1 = fromDouble(shareOut);
      const st0 = fromDouble(this.marketShareThreshold);
      const sw = fcomSW(st0, st1);                        // st0 vs st1
      // PF = C2, unordered -> 0; CF = C0 -> 1
      if ((sw & 0x400) === 0) {
        if ((sw & 0x100) !== 0) {
          return 1;
        }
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
      this.initVictoryCondition();                                    // CVictoryCondition ctor
      setClass(this, CMarketShareCondition);
      this.player = ownerPlayer;
      // The threshold is stored as float32
      this.marketShareThreshold = toFloat32(fromDouble(threshold));
      this.marketIndex = market | 0;
      return this;
    }
}
