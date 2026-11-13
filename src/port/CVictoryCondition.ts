// Abstract base of the 15 episode goal/condition classes. No fields and no destructor.
// When and in what order: once per turn (game hour) CTurnSyncTimer's PERIOD event calls
// CWorld.checkVictoryConditionsAndEndEpisode, which asks isEpisodeEndMet of each WORLD_LIST.VICTORY_CONDITIONS entry in
// list order. The first one met ends the episode, and its isVictoryFor(local player) picks SUCCESSTEXT (nonzero) or
// FAILURETEXT. The list holds, in this order: a CPlayerEliminatedCondition for each PLAYER line without an HQ (added by
// CAddEpisodePlayerControl as the line is read), the VCOND lines in file order, then CLastPlayerStandingCondition and
// CLocalPlayerDeadCondition (world/episodeFile.ts). So an elimination can end the episode before a VCOND met in the
// same hour. isVictoryFor varies: most compare their player with the local player (CPlayerEliminatedCondition: a
// victory when they differ), the last two return whether the local player is alive, and CNetIncomeCondition,
// CMarketShareCondition and CRecruitUnitTypeCondition always return 1. A VCOND condition's player is 0 when the file
// names no such player.
// Adding a condition: a subclass with an initX constructor and `// +0xNN` field comments, exported from classes.ts
// after CVictoryCondition; then a VCOND_TYPE entry and a case in parseVictoryConditionLines (world/episodeFile.ts),
// with a field-count check like those of types 5..9.
// Original: vtable 0x491370, size 0x4 (abstract; vtable only).
// <imports>
import { setClass } from "./classes.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

// vtable 0x491370
export class CVictoryCondition {
    // Original: sub_4635b0 at 0x4635b0
    /**
     * Constructor (CVictoryCondition).
     *
     * Sets the class only.
     */
    initVictoryCondition(): this {
        setClass(this, CVictoryCondition);
        return this;
    }

    // Original: sub_4635c4 at 0x4635c4
    /** Returns 1 when this goal/condition is satisfied in the world: the episode end condition. */
    isEpisodeEndMet(world: CWorld): 0 | 1 {
        return 0;
    }

    // Original: sub_4635d0 at 0x4635d0
    /**
     * Returns 1 if the condition counts as a victory for the given player (the local player): nonzero selects
     * SUCCESSTEXT, zero selects FAILURETEXT.
     */
    isVictoryFor(player: CPlayer | 0): 0 | 1 {
        return 0;
    }

}
