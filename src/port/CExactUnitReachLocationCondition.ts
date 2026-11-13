// Victory condition: a specific unit reaches a location. Extends CVictoryCondition. Never used by the game,
// so its methods are not ported.
// Original: vtable 0x4913f4, size unknown (never constructed).
// <imports>
import { deadCode } from "../runtime/mem.ts";
import { CVictoryCondition } from "./classes.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CPlayer } from "./classes.ts";

// vtable 0x4913f4
export class CExactUnitReachLocationCondition extends CVictoryCondition {
    player: CPlayer | 0 = 0;   // +0x04
    targetPosition: PackedPos = 0;        // +0x08 packed x/y
    maxDistance = 0;           // +0x0c float
    unitType = 0;              // +0x10

    isEpisodeEndMet(..._args: unknown[]): 0 | 1 { return deadCode("CExactUnitReachLocationCondition.isEpisodeEndMet"); }   // Original: sub_463e07 (dead code, not ported)

    isVictoryFor(..._args: unknown[]): 0 | 1 { return deadCode("CExactUnitReachLocationCondition.isVictoryFor"); }   // Original: sub_463ec0 (dead code, not ported)
}
