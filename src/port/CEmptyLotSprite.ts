// CEmptyLotSprite — vtable 0x48d30c, base CEmptyLot.
// <imports>
import { deadCode } from "../runtime/mem.js";
import { CEmptyLot } from "./classes.ts";
// </imports>

// vtable 0x48d30c
export class CEmptyLotSprite extends CEmptyLot {
    getSpriteId(..._args: any[]) { return deadCode('sub_43c490'); }   // not ported (dead code)
}
