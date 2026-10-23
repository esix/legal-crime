// Victory condition "own something in a district" (extends CVictoryCondition). Unused in the original;
// its methods are not ported.
// Original: vtable 0x4913a0.
// <imports>
import { deadCode } from "../runtime/mem.js";
import { CVictoryCondition } from "./classes.ts";
// </imports>

export class COwnInDistrictCondition extends CVictoryCondition {
    isEpisodeEndMet(..._args: any[]) { return deadCode('sub_463814'); }   // not ported (dead code)

    isVictoryFor(..._args: any[]) { return deadCode('sub_463887'); }   // not ported (dead code)
}
