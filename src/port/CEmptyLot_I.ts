// CEmptyLot_I — vtable 0x47d514, base CEmptyLot, size 0x44, no fields (StaticBuildings.md "CEmptyLot_I"; cell 'I').
// <imports>
import { CEmptyLot, setClass } from "./classes.ts";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x47d514
export class CEmptyLot_I extends CEmptyLot {
    // Original: sub_420c80 at 0x420c80
    // vtable slot +0x15c; ret 4 (0x420c89): one stack slot s0 = arg2, never read. ecx (arg1) not read.
    canBeEnteredBy(mobile: any) {
      return 1;
    }

    // Original: sub_420bd0 at 0x420bd0
    // ctor: thiscall (this, s0, s1), ret 8 (0x420bed).
    /** Constructor (CEmptyLot_I). */
    initEmptyLotI(world: CWorld, packedPos: number): any {
      // CEmptyLot ctor
      this.initEmptyLot(world, packedPos);
      setClass(this, CEmptyLot_I);
      return this;
    }
}
