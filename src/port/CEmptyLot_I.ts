// Empty lot for map cell 'I': a CEmptyLot that any unit may enter. No fields of its own.
// Original: vtable 0x47d514, size 0x44.
// <imports>
import { CEmptyLot, setClass } from "./classes.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CMobileObject, CWorld } from "./classes.ts";

// vtable 0x47d514
export class CEmptyLot_I extends CEmptyLot {
    // Original: sub_420bd0 at 0x420bd0
    /** Constructor (CEmptyLot_I). */
    initEmptyLotI(world: CWorld, packedPos: PackedPos): this {
        this.initEmptyLot(world, packedPos);
        setClass(this, CEmptyLot_I);
        return this;
    }

    // Original: sub_420c80 at 0x420c80
    /** Always returns 1; the unit is not looked at. */
    canBeEnteredBy(mobile: CMobileObject): 0 | 1 {
        return 1;
    }
}
