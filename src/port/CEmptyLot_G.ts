// Empty lot for block-grid cell 'G' (extends CEmptyLot, adds no fields). Not see-through.
// Original: vtable 0x47d3a4, size 0x44.
// <imports>
import { CEmptyLot, setClass } from "./classes.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CWorld } from "./classes.ts";

export class CEmptyLot_G extends CEmptyLot {
    // Original: sub_420bb0 at 0x420bb0
    /** Constructor (CEmptyLot_G). */
    initEmptyLotG(world: CWorld, packedPos: PackedPos): this {
        this.initEmptyLot(world, packedPos);
        setClass(this, CEmptyLot_G);
        return this;
    }

    // Original: sub_420c70 at 0x420c70
    isSeeThrough(): 0 | 1 {
        return 0;
    }
}
