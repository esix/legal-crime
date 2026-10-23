// CAnyMarketShareCondition — vtable 0x491388, base CVictoryCondition.
// <imports>
import { deadCode } from "../runtime/mem.js";
import { CVictoryCondition } from "./classes.ts";
// </imports>

// vtable 0x491388
export class CAnyMarketShareCondition extends CVictoryCondition {
    isEpisodeEndMet(..._args: any[]) { return deadCode('sub_463684'); }   // not ported (dead code)

    isVictoryFor(..._args: any[]) { return deadCode('sub_463740'); }   // not ported (dead code)
}
