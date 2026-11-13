// Market-share victory condition (extends CVictoryCondition); never constructed, so its methods are not ported.
// Original: vtable 0x491388, size unknown (never constructed).
// <imports>
import { deadCode } from "../runtime/mem.ts";
import { CVictoryCondition } from "./classes.ts";
// </imports>
import type { CPlayer } from "./classes.ts";

export class CAnyMarketShareCondition extends CVictoryCondition {
    player: CPlayer | 0 = 0;    // +0x04
    marketShareThreshold = 0;   // +0x08 float

    isEpisodeEndMet(..._args: unknown[]): 0 | 1 { return deadCode('CAnyMarketShareCondition.isEpisodeEndMet'); }   // Original: sub_463684 (dead code, not ported)

    isVictoryFor(..._args: unknown[]): 0 | 1 { return deadCode('CAnyMarketShareCondition.isVictoryFor'); }   // Original: sub_463740 (dead code, not ported)
}
