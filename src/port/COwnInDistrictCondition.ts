// Victory condition "own something in a district" (extends CVictoryCondition). Unused in the original;
// its methods are not ported.
// Original: vtable 0x4913a0.
// <imports>
import { deadCode } from "../runtime/mem.ts";
import { CVictoryCondition } from "./classes.ts";
// </imports>
import type { CPlayer } from "./classes.ts";

export class COwnInDistrictCondition extends CVictoryCondition {
    declare player: CPlayer | 0;
    declare districtClass: number;

    isEpisodeEndMet(..._args: unknown[]) { return deadCode('COwnInDistrictCondition.isEpisodeEndMet'); }   // Original: sub_463814 (dead code, not ported)

    isVictoryFor(..._args: unknown[]) { return deadCode('COwnInDistrictCondition.isVictoryFor'); }   // Original: sub_463887 (dead code, not ported)
}
