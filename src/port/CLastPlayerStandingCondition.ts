// Episode victory condition "last player standing" (extends CVictoryCondition, no fields): the episode ends when at
// most one player is still alive. Not a VCOND type: world/episodeFile.ts adds it to every episode.
// Original: vtable 0x49140c, size 0x4.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CVictoryCondition, setClass } from "./classes.ts";
import { LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

export class CLastPlayerStandingCondition extends CVictoryCondition {
    // Original: sub_463f81 at 0x463f81
    /** Constructor (CLastPlayerStandingCondition). */
    initLastPlayerStandingCondition(): this {
        this.initVictoryCondition();
        setClass(this, CLastPlayerStandingCondition);
        return this;
    }

    // Original: sub_463f97 at 0x463f97
    /**
     * Counts the alive players (WORLD_LIST.PLAYERS) as a 16-bit value.
     *
     * Returns 1 if none are alive, or if exactly one is alive and the list holds more than one player; else 0.
     */
    isEpisodeEndMet(world: CWorld): 0 | 1 {
        let aliveCount = 0;
        const objList = world.getCategoryList(WORLD_LIST.PLAYERS);
        let playerObj = objList.seek(LIST_OP.FIRST, 0);
        while (playerObj !== 0) {
            if (playerObj.isAlive()) {
                aliveCount = int16(aliveCount + 1);
            }
            playerObj = objList.seek(LIST_OP.NEXT, 0);
        }
        if (aliveCount !== 0) {
            if (aliveCount !== 1) {
                return 0;
            }
            // the CObList's embedded CList
            const count = objList.items.getCount();
            if (int16(count) <= 1) {
                return 0;
            }
        }
        return 1;
    }

    // Original: sub_464010 at 0x464010
    /** Returns 1 if the player is alive, else 0. */
    isVictoryFor(player: CPlayer | 0): 0 | 1 {
        const alive = (player as CPlayer).isAlive();
        return alive !== 0 ? 1 : 0;           // CPlayer.alive is 0 or 1
    }
}
