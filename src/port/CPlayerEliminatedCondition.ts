// Episode victory condition: a player has no units left. Extends CVictoryCondition. Not a VCOND type:
// CAddEpisodePlayerControl adds it for an episode player who starts without an HQ.
// Original: vtable 0x491400, size 0x8.
// <imports>
import { NULL } from "../runtime/mem.ts";
import { CVictoryCondition, setClass } from "./classes.ts";
import { LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

export class CPlayerEliminatedCondition extends CVictoryCondition {
    player: CPlayer = NULL;   // +0x04 set by the constructor, never cleared

    // Original: sub_463ee0 at 0x463ee0
    /** Constructor (CPlayerEliminatedCondition). */
    initPlayerEliminatedCondition(ownerPlayer: CPlayer): this {
        this.initVictoryCondition();
        setClass(this, CPlayerEliminatedCondition);
        this.player = ownerPlayer;
        // (ownerPlayer is a player object, compared with each unit's owner in isEpisodeEndMet)
        return this;
    }

    // Original: sub_463f00 at 0x463f00
    /** Returns 0 if some object of WORLD_LIST.CHARACTERS is owned by player, else 1. */
    isEpisodeEndMet(world: CWorld): 0 | 1 {
        const objList = world.getCategoryList(WORLD_LIST.CHARACTERS);
        let unit = objList.seek(LIST_OP.FIRST, 0);
        if (unit === 0) {
            return 1;
        }
        while (unit !== 0) {
            if (unit.getOwner() === this.player) {
                return 0;
            }
            unit = objList.seek(LIST_OP.NEXT, 0);
        }
        return 1;
    }

    // Original: sub_463f62 at 0x463f62
    /** Returns 1 if player is not this.player. */
    isVictoryFor(player: CPlayer | 0): 0 | 1 {
        if (this.player !== player) {
            return 1;
        }
        return 0;
    }
}
