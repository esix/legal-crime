// Road cell ('R' in the block grids); extends CStaticObject.
// Original: vtable 0x47d0bc, size 0x44.
// <imports>
import { G } from "../runtime/globals.ts";
import { CStaticObject, setClass } from "./classes.ts";
import { BUILDING_PORTRAIT } from "./hudIds.ts";
import { KIND, LIST_OP, STRUCTURE_KIND } from "./ids.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CMobileObject, CWorld } from "./classes.ts";

// vtable 0x47d0bc
export class CRoad extends CStaticObject {
    // Original: sub_420b70 at 0x420b70
    /** Constructor (CRoad). */
    initRoad(world: CWorld, packedPos: PackedPos): this {
        this.initStaticObject(world, packedPos);
        setClass(this, CRoad);
        return this;
    }

    // Original: sub_430260 at 0x430260
    /**
     * Default constructor (CRoad).
     *
     * Used by the deserialise factory.
     */
    initRoadDefault(): this {
        this.initStaticObjectDefault();
        setClass(this, CRoad);
        return this;
    }

    // Original: sub_420c10 at 0x420c10
    getTypeName() {
        return G.stringTable.getString(TEXT_GROUP.ROAD_NAME, 0);   // "Road"
    }

    // Original: sub_420c30 at 0x420c30
    getFootprintSize() {
        return 1;
    }

    // Original: sub_420c40 at 0x420c40
    getStructureKind() {
        return STRUCTURE_KIND.ROAD;
    }

    // Original: sub_420c50 at 0x420c50
    /** Returns 1 for S-type road cells (excluded from unit spawning, no cars), 0 for normal roads. */
    isRestrictedRoad(): 0 | 1 {
        return 0;
    }

    // Original: sub_432de0 at 0x432de0
    getKind() {
        return KIND.ROAD;
    }

    // Original: sub_432df0 at 0x432df0
    getSpriteId() {
        return BUILDING_PORTRAIT.GROUND;
    }

    // Original: sub_432e13 at 0x432e13
    /**
     * Returns 1 if no live occupant is in combat (isInCombat), else 0.
     *
     * The unit is not looked at.
     */
    canBeEnteredBy(mobile: CMobileObject): 0 | 1 {
        const list = this.getOccupantList();
        let occupant = list.seek(LIST_OP.FIRST, 0);
        if (!occupant) {
            return 1;
        }
        for (;;) {
            if (occupant.isAlive() && occupant.isInCombat()) {
                return 0;
            }
            occupant = list.seek(LIST_OP.NEXT, 0);
            if (!occupant) {
                return 1;
            }
        }
    }
}

