// CEmptyLotSprite — vtable 0x48d30c, base CEmptyLot.
// <imports>
import { sub_43c490 } from "./_stubs.js";
import { CEmptyLot } from "./classes.ts";
// </imports>

// vtable 0x48d30c
export class CEmptyLotSprite extends CEmptyLot {
    getSpriteId(..._args: any[]) { return sub_43c490(); }   // not ported (dead code)
}
