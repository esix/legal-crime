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

    isEpisodeEndMet(..._args: unknown[]) { return deadCode('sub_463814'); }   // not ported (dead code)

    isVictoryFor(..._args: unknown[]) { return deadCode('sub_463887'); }   // not ported (dead code)
}
