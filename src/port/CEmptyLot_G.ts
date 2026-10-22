// CEmptyLot_G — vtable 0x47d3a4, base CEmptyLot, size 0x44, no fields (StaticBuildings.md "CEmptyLot_G"; cell 'G').
// <imports>
import { CEmptyLot, setClass } from "./classes.ts";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x47d3a4
export class CEmptyLot_G extends CEmptyLot {
    // Original: sub_420c70 at 0x420c70
    // vtable slot +0x168; plain `ret` (0x420c76). ecx is never read, but as a vtable-slot target it takes
    // ecx first (§7a Q1; _abi.json vslot_ecx_added): arg1 = ecx (unused).
    isSeeThrough() {
      return 0;
    }

    // Original: sub_420bb0 at 0x420bb0
    // ctor: thiscall (this, s0, s1), ret 8 (0x420bcd).
    /** Constructor (CEmptyLot_G). */
    initEmptyLotG(world: CWorld, packedPos: number): any {
      // CEmptyLot ctor
      this.initEmptyLot(world, packedPos);
      setClass(this, CEmptyLot_G);
      return this;
    }
}
