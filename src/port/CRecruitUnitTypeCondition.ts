// Episode victory condition, VCOND type 4 (VCOND_TYPE.RECRUIT_UNIT_TYPE in world/episodeFile.ts): met once any
// unit of a given type exists in the world. Extends CVictoryCondition.
// Original: vtable 0x491394, size 0xc.
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
import { LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

// vtable 0x491394
export class CRecruitUnitTypeCondition extends CVictoryCondition {
    player: CPlayer | 0 = 0;   // +0x04 0 when the episode file names no such player
    unitType = 0;              // +0x08 UNIT_TYPE

    // Original: sub_463750 at 0x463750
    /** Constructor (CRecruitUnitTypeCondition). */
    initRecruitUnitTypeCondition(ownerPlayer: CPlayer | 0, unitTypeId: number): this {
        this.initVictoryCondition();
        setClass(this, CRecruitUnitTypeCondition);
        this.player = ownerPlayer;
        this.unitType = unitTypeId | 0;
        return this;
    }

    // Original: sub_463774 at 0x463774
    /** Walks WORLD_LIST.CHARACTERS; returns 1 as soon as an object's unit type equals this.unitType, else 0. */
    isEpisodeEndMet(world: CWorld): 0 | 1 {
        const objList = world.getCategoryList(WORLD_LIST.CHARACTERS);
        let unit = objList.seek(LIST_OP.FIRST, 0);
        if (unit === 0) {
            return 0;
        }
        while (unit !== 0) {
            if ((unit.getUnitType() | 0) === this.unitType) {
                return 1;
            }
            unit = objList.seek(LIST_OP.NEXT, 0);
        }
        return 0;
    }

    // Original: sub_4637e0 at 0x4637e0
    /** Always returns 1; the player is not looked at. */
    isVictoryFor(player: CPlayer | 0): 0 | 1 {
        return 1;
    }
}
