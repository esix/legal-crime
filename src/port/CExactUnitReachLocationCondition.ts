// Victory condition: a specific unit reaches a location. Extends CVictoryCondition. Never used by the game,
// so its methods are not ported.
// Original: vtable 0x4913f4.
// <imports>
import { deadCode } from "../runtime/mem.ts";
import { CVictoryCondition } from "./classes.ts";
// </imports>
import type { CPlayer } from "./classes.ts";

// vtable 0x4913f4
export class CExactUnitReachLocationCondition extends CVictoryCondition {
    declare player: CPlayer | 0;
    declare targetPosition: number;     // packed x/y
    declare maxDistance: number;        // float32
    declare unitType: number;

    isEpisodeEndMet(..._args: unknown[]) { return deadCode('sub_463e07'); }   // not ported (dead code)

    isVictoryFor(..._args: unknown[]) { return deadCode('sub_463ec0'); }   // not ported (dead code)
}
