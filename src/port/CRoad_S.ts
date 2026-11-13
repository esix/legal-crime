// Restricted road tile (map cell 'S'). Extends CRoad.
// Original: vtable 0x47d230, size 0x44.
// <imports>
import { CRoad, setClass } from "./classes.ts";
import { KIND, UNIT_TYPE } from "./ids.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CCharacter, CMobileObject, CWorld } from "./classes.ts";

// vtable 0x47d230
export class CRoad_S extends CRoad {
    // Original: sub_420b90 at 0x420b90
    /** Constructor (CRoad_S). */
    initRoadS(world: CWorld, packedPos: PackedPos): this {
        this.initRoad(world, packedPos);
        setClass(this, CRoad_S);
        return this;
    }

    // Original: sub_420c60 at 0x420c60
    isRestrictedRoad(): 0 | 1 {
        return 1;
    }

    // Original: sub_432e80 at 0x432e80
    /**
     * Returns 1 if the mobile may enter: never for Cadillacs and KIND.COP objects; anything else as on a plain road
     * (CRoad.canBeEnteredBy).
     */
    canBeEnteredBy(mobile: CMobileObject): 0 | 1 {
        if (mobile.getKind() === KIND.CHARACTER &&
            (mobile as CCharacter).getUnitType() === UNIT_TYPE.CADILLAC) {   // KIND.CHARACTER is a CCharacter
            return 0;
        }
        if (mobile.getKind() === KIND.COP) {
            return 0;
        }
        return super.canBeEnteredBy(mobile);
    }
}
