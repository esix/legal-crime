// Victory condition: a specific unit reaches a location. Extends CVictoryCondition. Never used by the game,
// so its methods are not ported.
// Original: vtable 0x4913f4.
// <imports>
import { deadCode } from "../runtime/mem.js";
import { CVictoryCondition } from "./classes.ts";
// </imports>

// vtable 0x4913f4
export class CExactUnitReachLocationCondition extends CVictoryCondition {
    isEpisodeEndMet(..._args: any[]) { return deadCode('sub_463e07'); }   // not ported (dead code)

    isVictoryFor(..._args: any[]) { return deadCode('sub_463ec0'); }   // not ported (dead code)
}
