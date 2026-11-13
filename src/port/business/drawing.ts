// CBusinessBuilding's map drawing: the building sprite tables by relation, category and illegal kind, and
// drawBusiness (CBusinessBuilding.draw), which picks and animates them.
// <imports>
import { int16, irem32 } from "../../runtime/mem.ts";
import { BUSINESS_TYPES } from "../gameData.ts";
import { BUSINESS_CATEGORY, ILLEGAL_KIND, RELATION } from "../ids.ts";
import type { PackedPos } from "../world/pos.ts";
// </imports>
import type { CBusinessBuilding, CCityBlock, CTileSet } from "../classes.ts";

/** The building sprites of an illegal business (pickIllegalBuildingSprite), by category, then by illegal kind. */
interface IllegalBuildingSprites {
    trainingCenter: number;
    collectionCenter: number;
    fortification: number;
    other: number;                   // a racket category with illegal kind 5 or above (no shipped type: the support
                                     // rows, kind 5, are picked by category); also gives the frame count
    bootlegging: number;
    entertainment: number;
    gambling: number;
    troubleshooting: number;
}
const OWN_SPRITES: IllegalBuildingSprites = {
    trainingCenter: 0xd95, collectionCenter: 0xd99, fortification: 0xda9, other: 0x710,
    bootlegging: 0xda5, entertainment: 0xda1, gambling: 0xd9d, troubleshooting: 0xda9,
};
const ENEMY_SPRITES: IllegalBuildingSprites = {
    trainingCenter: 0xd96, collectionCenter: 0xd9a, fortification: 0xdaa, other: 0x711,
    bootlegging: 0xda6, entertainment: 0xda2, gambling: 0xd9e, troubleshooting: 0xdaa,
};
const ALLY_SPRITES: IllegalBuildingSprites = {
    trainingCenter: 0xd97, collectionCenter: 0xd9b, fortification: 0xdab, other: 0x9d3,
    bootlegging: 0xda7, entertainment: 0xda3, gambling: 0xd9f, troubleshooting: 0xdab,
};
// While the block's brownout runs, for an owned business seen as SELF, ENEMY or ALLY (drawn with frame -1); an unowned
// business ignores the brownout.
const BROWNOUT_SPRITES: IllegalBuildingSprites = {
    trainingCenter: 0xd98, collectionCenter: 0xd9c, fortification: 0xdac, other: 0xd88,
    bootlegging: 0xda8, entertainment: 0xda4, gambling: 0xda0, troubleshooting: 0xdac,
};

// The building sprite of a legal business while the block's brownout runs, for SELF, ENEMY and ALLY (frame -1).
const LEGAL_BROWNOUT_SPRITE = 0xd87;
// What an owned business draws by localRelation: its legal sprite or illegal set, and the original's idiv site of each
// animation step (for the divide fault).
interface RelationSprites {
    legal: number;
    legalFault: number;
    illegal: IllegalBuildingSprites;
    illegalFault: number;
}
const SELF_RELATION_SPRITES: RelationSprites = { legal: 0x70e, legalFault: 0x42245f, illegal: OWN_SPRITES, illegalFault: 0x422532 };
const ENEMY_RELATION_SPRITES: RelationSprites = { legal: 0x70f, legalFault: 0x4224da, illegal: ENEMY_SPRITES, illegalFault: 0x422808 };
const ALLY_RELATION_SPRITES: RelationSprites = { legal: 0x70d, legalFault: 0x42234c, illegal: ALLY_SPRITES, illegalFault: 0x4223da };
// An unowned business: the frame counter wraps at the frame count of UNOWNED_FRAMES_SPRITE, but UNOWNED_SPRITE is
// what gets drawn (with that frame).
const UNOWNED_SPRITE = 0xdc8;
const UNOWNED_FRAMES_SPRITE = 0x70a;
// Building sprites (of businesses and, in CHotelHQ.draw, HQs) are drawn this many pixels from the cell's bottom; an
// unowned business uses UNOWNED_Y_OFFSET.
export const BUILDING_Y_OFFSET = -30;
const UNOWNED_Y_OFFSET = -15;

// Original: sub_422276 at 0x422276
/**
 * Draws the ground sprite, then the building sprite for its relation / category, advancing the animation frame
 * when animate is set.
 */
export function drawBusiness(building: CBusinessBuilding, tileDrawer: CTileSet, x: number, y: number, cellPos: PackedPos, animate: number) {
    const parent = building.parentBlock as CCityBlock;
    const groundSprite = parent.getCellSpriteIndex(cellPos);
    tileDrawer.drawSprite(int16(groundSprite), x, y, -1);

    if (building.localRelation === RELATION.NO_OWNER) {
        if (animate !== 0) {
            advanceBuildingAnimFrame(building, tileDrawer, UNOWNED_FRAMES_SPRITE, 0x4222c5);
        }
        const blk = building.parentBlock as CCityBlock;
        blk.isBrownoutOver();   // the original calls it here and ignores the result (it only reads the clock)
        tileDrawer.drawSprite(UNOWNED_SPRITE, x, (y + UNOWNED_Y_OFFSET) | 0, building.buildingAnimFrame);
        return;
    }

    const relation = building.localRelation;
    let sprites: RelationSprites;
    if (relation === RELATION.SELF) {
        sprites = SELF_RELATION_SPRITES;
    } else if (relation === RELATION.ENEMY) {
        sprites = ENEMY_RELATION_SPRITES;
    } else if (relation === RELATION.ALLY) {
        sprites = ALLY_RELATION_SPRITES;
    } else {
        return;
    }
    const isLegal = BUSINESS_TYPES[building.displayedBusinessType].illegalKind === ILLEGAL_KIND.LEGAL;
    if (animate !== 0) {
        if (isLegal) {
            advanceBuildingAnimFrame(building, tileDrawer, sprites.legal, sprites.legalFault);
        } else {
            advanceBuildingAnimFrame(building, tileDrawer, sprites.illegal.other, sprites.illegalFault);
        }
    }
    const blk = building.parentBlock as CCityBlock;
    if (!blk.isBrownoutOver()) {
        const brownoutSprite = isLegal ? LEGAL_BROWNOUT_SPRITE : pickIllegalBuildingSprite(building, BROWNOUT_SPRITES);
        tileDrawer.drawSprite(brownoutSprite, x, (y + BUILDING_Y_OFFSET) | 0, -1);
        return;
    }
    // While collectorActive is 0 (its owner's collector was lost) the local player's own building is drawn with frame
    // 0.
    const frame = (relation === RELATION.SELF && building.collectorActive === 0) ? 0 : building.buildingAnimFrame;
    const sprite = isLegal ? sprites.legal : pickIllegalBuildingSprite(building, sprites.illegal);
    tileDrawer.drawSprite(sprite, x, (y + BUILDING_Y_OFFSET) | 0, frame);
}

/**
 * Advances the building's animation: the next frame of spriteId, wrapping at its frame count.
 *
 * faultAddress is the original's idiv site, for the divide fault.
 *
 * Split from: drawBusiness (sub_422276), its animation step.
 */
function advanceBuildingAnimFrame(building: CBusinessBuilding, surface: CTileSet, spriteId: number, faultAddress: number) {
    const nextFrame = (building.buildingAnimFrame + 1) | 0;
    building.buildingAnimFrame = irem32(nextFrame, surface.getTileFrameCount(spriteId), faultAddress);
}

/**
 * Picks the sprite of an illegal business by business category, then by illegal kind.
 *
 * Split from: drawBusiness (sub_422276), which repeats this category ladder for each relation of an illegal business
 * (0x422aac is the shared copy for the block's brownout).
 */
function pickIllegalBuildingSprite(building: CBusinessBuilding, sprites: IllegalBuildingSprites) {
    const category = BUSINESS_TYPES[building.displayedBusinessType].category;
    if (category === BUSINESS_CATEGORY.TRAINING_CENTER) {
        return sprites.trainingCenter;
    }
    if (category === BUSINESS_CATEGORY.COLLECTION_CENTER) {
        return sprites.collectionCenter;
    }
    if (category === BUSINESS_CATEGORY.FORTIFICATION) {
        return sprites.fortification;
    }
    switch (BUSINESS_TYPES[building.displayedBusinessType].illegalKind) {
        case ILLEGAL_KIND.BOOTLEGGING: return sprites.bootlegging;
        case ILLEGAL_KIND.ENTERTAINMENT: return sprites.entertainment;
        case ILLEGAL_KIND.GAMBLING: return sprites.gambling;
        case ILLEGAL_KIND.TROUBLESHOOTING: return sprites.troubleshooting;
        default: return sprites.other;
    }
}
