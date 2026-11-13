// Episode victory condition, VCOND type 1 (VCOND_TYPE.NET_INCOME in world/episodeFile.ts): met once the first
// player's net income exceeds a threshold. Extends CVictoryCondition.
// Original: vtable 0x49137c, size 0xc.
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
import { LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

// vtable 0x49137c
export class CNetIncomeCondition extends CVictoryCondition {
    player: CPlayer | 0 = 0;   // +0x04 0 when the episode file names no such player
    netIncomeThreshold = 0;    // +0x08

    // Original: sub_4635e7 at 0x4635e7
    /** Constructor (CNetIncomeCondition). */
    initNetIncomeCondition(ownerPlayer: CPlayer | 0, threshold: number): this {
        this.initVictoryCondition();
        setClass(this, CNetIncomeCondition);
        this.player = ownerPlayer;
        this.netIncomeThreshold = threshold | 0;
        return this;
    }

    // Original: sub_463610 at 0x463610
    /**
     * Returns 1 if the first player in WORLD_LIST.PLAYERS has net income above the threshold (signed), else 0.
     *
     * Original quirk: this.player is ignored, so the condition tests the first player whichever
     * player the episode file names.
     */
    isEpisodeEndMet(world: CWorld): 0 | 1 {
        const objList = world.getCategoryList(WORLD_LIST.PLAYERS);
        // the original does not check for a null player
        const playerObj = objList.seek(LIST_OP.FIRST, 0) as CPlayer;
        const netIncome = playerObj.getNetIncome();
        if ((netIncome | 0) > (this.netIncomeThreshold | 0)) {
            return 1;
        }
        return 0;
    }

    // Original: sub_463650 at 0x463650
    /** Always returns 1; neither this nor the player is read. */
    isVictoryFor(player: CPlayer | 0): 0 | 1 {
        return 1;
    }
}
