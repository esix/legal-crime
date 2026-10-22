// CRoad_S — vtable 0x47d230, base CRoad, size 0x44 (StaticBuildings.md; cell 'S').
// <imports>
import { CRoad, setClass } from "./classes.ts";
// </imports>
import type { CCharacter, CWorld } from "./classes.ts";

// vtable 0x47d230
export class CRoad_S extends CRoad {
    // Original: sub_420c60 at 0x420c60
    // vtable slot +0x170; plain ret (0x420c69). ecx is not read, but as a vtable-slot target it takes ecx first
    // (_conventions.md §7a Q1; _abi.json vslot_ecx_added).
    isRestrictedRoad() {
      return 1;
    }

    // Original: sub_432e80 at 0x432e80
    // vtable slot +0x15c; thiscall (this, s0), ret 4 (0x432ebe / 0x432ece). s0 is an object.
    canBeEnteredBy(mobile: CCharacter) {
      if (mobile.getKind() === 5) {
        if (mobile.getUnitType() === 5) {
          return 0;
        }
      }
      if (mobile.getKind() === 0xc) {
        return 0;
      }
      // its eax is returned
      return super.canBeEnteredBy(mobile);
    }

    // Original: sub_420b90 at 0x420b90
    // ctor: thiscall (this, s0, s1), ret 8 (0x420bad).
    /** Constructor (CRoad_S). */
    initRoadS(world: CWorld, packedPos: number): any {
      // CRoad ctor
      this.initRoad(world, packedPos);
      setClass(this, CRoad_S);
      return this;
    }
}
