// Market-share victory condition (extends CVictoryCondition); never constructed, so its methods are not ported.
// Original: vtable 0x491388.
// <imports>
import { deadCode } from "../runtime/mem.ts";
import { CVictoryCondition } from "./classes.ts";
// </imports>
import type { CPlayer } from "./classes.ts";

export class CAnyMarketShareCondition extends CVictoryCondition {
    declare player: CPlayer | 0;
    declare marketShareThreshold: number;

    isEpisodeEndMet(..._args: unknown[]) { return deadCode('sub_463684'); }   // not ported (dead code)

    isVictoryFor(..._args: unknown[]) { return deadCode('sub_463740'); }   // not ported (dead code)
}
