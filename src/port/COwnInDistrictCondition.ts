// Victory condition "own something in a district" (extends CVictoryCondition). Unused in the original;
// its methods are not ported.
// Original: vtable 0x4913a0, size unknown (never constructed).
// <imports>
import { deadCode } from "../runtime/mem.ts";
import { CVictoryCondition } from "./classes.ts";
// </imports>
import type { CPlayer } from "./classes.ts";

export class COwnInDistrictCondition extends CVictoryCondition {
    player: CPlayer | 0 = 0;   // +0x04
    districtClass = 0;         // +0x08

    isEpisodeEndMet(..._args: unknown[]): 0 | 1 { return deadCode("COwnInDistrictCondition.isEpisodeEndMet"); }   // Original: sub_463814 (dead code, not ported)

    isVictoryFor(..._args: unknown[]): 0 | 1 { return deadCode("COwnInDistrictCondition.isVictoryFor"); }   // Original: sub_463887 (dead code, not ported)
}
