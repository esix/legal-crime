// CExactUnitReachLocationCondition — vtable 0x4913f4, base CVictoryCondition.
// <imports>
import { deadCode } from "../runtime/mem.js";
import { CVictoryCondition } from "./classes.ts";
// </imports>

// vtable 0x4913f4
export class CExactUnitReachLocationCondition extends CVictoryCondition {
    isEpisodeEndMet(..._args: any[]) { return deadCode('sub_463e07'); }   // not ported (dead code)

    isVictoryFor(..._args: any[]) { return deadCode('sub_463ec0'); }   // not ported (dead code)
}
