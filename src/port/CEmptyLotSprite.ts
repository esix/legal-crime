// An empty-lot variant (base CEmptyLot); its only method is dead code in the original.
// Original: vtable 0x48d30c, size 0x48.
// <imports>
import { deadCode } from "../runtime/mem.ts";
import { CEmptyLot } from "./classes.ts";
// </imports>

// vtable 0x48d30c
export class CEmptyLotSprite extends CEmptyLot {
    unused44 = 0;   // +0x44 int16, the class is never constructed
    getSpriteId(..._args: unknown[]) { return deadCode('CEmptyLotSprite.getSpriteId'); }   // Original: sub_43c490 (dead code, not ported)
}
