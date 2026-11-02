// CBusinessBuilding's map drawing: the building sprite tables by relation, category and illegal kind, and
// drawBusiness (CBusinessBuilding.draw), which picks and animates them.
// <imports>
import { int16, irem32 } from "../../runtime/mem.ts";
import { BUSINESS_TYPES } from "../gameData.ts";
import { BUSINESS_CATEGORY, ILLEGAL_KIND, RELATION } from "../ids.ts";
// </imports>
import type { CBusinessBuilding, CCityBlock, CTileSet } from "../classes.ts";

/** The building sprites of an illegal business (drawIllegalBuilding), by category, then by illegal kind. */
interface IllegalBuildingSprites {
    trainingCenter: number;
    collectionCenter: number;
    fortification: number;
    other: number;                   // illegal kind 5 (support), and anything above 4; also gives the frame count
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
// While the block's brownout runs (any relation; drawn with frame -1).
const BROWNOUT_SPRITES: IllegalBuildingSprites = {
    trainingCenter: 0xd98, collectionCenter: 0xd9c, fortification: 0xdac, other: 0xd88,
    bootlegging: 0xda8, entertainment: 0xda4, gambling: 0xda0, troubleshooting: 0xdac,
};

// The building sprites of a legal business, by relation; brownout is drawn for any relation while the block's
// brownout runs (frame -1).
const LEGAL_SPRITES = { own: 0x70e, enemy: 0x70f, ally: 0x70d, brownout: 0xd87 };
// An unowned business: the frame counter wraps at the frame count of UNOWNED_FRAMES_SPRITE, but UNOWNED_SPRITE is
// what gets drawn (with that frame).
const UNOWNED_SPRITE = 0xdc8;
const UNOWNED_FRAMES_SPRITE = 0x70a;
// Building sprites (of businesses and, in CHotelHQ.draw, HQs) are drawn this many pixels from the cell's bottom; an
// unowned business uses UNOWNED_Y_OFFSET.
export const BUILDING_Y_OFFSET = -0x1e;
const UNOWNED_Y_OFFSET = -15;

// Original: sub_422276 at 0x422276
// Draws the ground sprite, then the building sprite for its relation / category, advancing the animation frame
// when animate is set. Returns the result of the last drawSprite call.
export function drawBusiness(building: CBusinessBuilding, tileDrawer: CTileSet, x: number, y: number, cellPos: number, animate: number) {
  const parent = building.parentBlock as CCityBlock;
  let baseResult = parent.getCellSpriteIndex(cellPos);
  baseResult = tileDrawer.drawSprite(int16(baseResult), x, y, -1);

  if (building.localRelation === RELATION.NO_OWNER) {
    if (animate !== 0) {
      advanceBuildingAnimFrame(building, tileDrawer, UNOWNED_FRAMES_SPRITE, 0x4222c5);
    }
    const blk = building.parentBlock as CCityBlock;
    blk.isBrownoutOver();   // the original calls it here and ignores the result (it only reads the clock)
    return tileDrawer.drawSprite(UNOWNED_SPRITE, x, (y + UNOWNED_Y_OFFSET) | 0, building.buildingAnimFrame);
  }

  if (BUSINESS_TYPES[building.displayedBusinessType].illegalKind === ILLEGAL_KIND.LEGAL) {
    const relation = building.localRelation;
    if (relation === RELATION.SELF) {
      if (animate !== 0) {
        advanceBuildingAnimFrame(building, tileDrawer, LEGAL_SPRITES.own, 0x42245f);
      }
      const blk = building.parentBlock as CCityBlock;
      if (blk.isBrownoutOver() === 0) {
        return tileDrawer.drawSprite(LEGAL_SPRITES.brownout, x, (y + BUILDING_Y_OFFSET) | 0, -1);
      }
      if (building.collectorActive !== 0) {
        return tileDrawer.drawSprite(LEGAL_SPRITES.own, x, (y + BUILDING_Y_OFFSET) | 0, building.buildingAnimFrame);
      }
      return tileDrawer.drawSprite(LEGAL_SPRITES.own, x, (y + BUILDING_Y_OFFSET) | 0, 0);
    }
    if (relation === RELATION.ENEMY) {
      if (animate !== 0) {
        advanceBuildingAnimFrame(building, tileDrawer, LEGAL_SPRITES.enemy, 0x4224da);
      }
      const blk = building.parentBlock as CCityBlock;
      if (blk.isBrownoutOver() === 0) {
        return tileDrawer.drawSprite(LEGAL_SPRITES.brownout, x, (y + BUILDING_Y_OFFSET) | 0, -1);
      }
      return tileDrawer.drawSprite(LEGAL_SPRITES.enemy, x, (y + BUILDING_Y_OFFSET) | 0, building.buildingAnimFrame);
    }
    if (relation !== RELATION.ALLY) {
      return baseResult;
    }
    if (animate !== 0) {
      advanceBuildingAnimFrame(building, tileDrawer, LEGAL_SPRITES.ally, 0x42234c);
    }
    const blk = building.parentBlock as CCityBlock;
    if (blk.isBrownoutOver() !== 0) {
      return tileDrawer.drawSprite(LEGAL_SPRITES.ally, x, (y + BUILDING_Y_OFFSET) | 0, building.buildingAnimFrame);
    }
    return tileDrawer.drawSprite(LEGAL_SPRITES.brownout, x, (y + BUILDING_Y_OFFSET) | 0, -1);
  }

  // Illegal businesses: the sprite set of the relation, or BROWNOUT_SPRITES while the block's brownout runs.
  const relation = building.localRelation;
  if (relation === RELATION.SELF) {
    if (animate !== 0) {
      advanceBuildingAnimFrame(building, tileDrawer, OWN_SPRITES.other, 0x422532);
    }
    const blk = building.parentBlock as CCityBlock;
    if (blk.isBrownoutOver() === 0) {
      return drawIllegalBuilding(building, tileDrawer, x, y, BROWNOUT_SPRITES, -1);
    }
    // without an active collector the building does not animate
    if (building.collectorActive !== 0) {
      return drawIllegalBuilding(building, tileDrawer, x, y, OWN_SPRITES, building.buildingAnimFrame);
    }
    return drawIllegalBuilding(building, tileDrawer, x, y, OWN_SPRITES, 0);
  }
  if (relation === RELATION.ENEMY) {
    if (animate !== 0) {
      advanceBuildingAnimFrame(building, tileDrawer, ENEMY_SPRITES.other, 0x422808);
    }
    const blk = building.parentBlock as CCityBlock;
    if (blk.isBrownoutOver() === 0) {
      return drawIllegalBuilding(building, tileDrawer, x, y, BROWNOUT_SPRITES, -1);
    }
    return drawIllegalBuilding(building, tileDrawer, x, y, ENEMY_SPRITES, building.buildingAnimFrame);
  }
  if (relation !== RELATION.ALLY) {
    return baseResult;
  }
  if (animate !== 0) {
    advanceBuildingAnimFrame(building, tileDrawer, ALLY_SPRITES.other, 0x4223da);
  }
  const blk = building.parentBlock as CCityBlock;
  if (blk.isBrownoutOver() === 0) {
    return drawIllegalBuilding(building, tileDrawer, x, y, BROWNOUT_SPRITES, -1);
  }
  return drawIllegalBuilding(building, tileDrawer, x, y, ALLY_SPRITES, building.buildingAnimFrame);
}

// Helper (not an original function): the animation step of draw(): the next frame of spriteId, wrapping at its frame
// count. faultAddress is the original's idiv site, for the divide fault.
function advanceBuildingAnimFrame(building: CBusinessBuilding, surface: CTileSet, spriteId: number, faultAddress: number) {
  const nextFrame = (building.buildingAnimFrame + 1) | 0;
  building.buildingAnimFrame = irem32(nextFrame, surface.getTileFrameCount(spriteId), faultAddress);
}

// Helper (not an original function): the category ladder that draw() repeats for each relation of an illegal
// business (0x422aac is the shared copy for the block's brownout). Picks the sprite by business category,
// then by illegal kind, and returns the drawSprite result.
function drawIllegalBuilding(building: CBusinessBuilding, surface: CTileSet, x: number, y: number, sprites: IllegalBuildingSprites, frame: number) {
  const category = BUSINESS_TYPES[building.displayedBusinessType].category;
  if (category === BUSINESS_CATEGORY.TRAINING_CENTER) {
    return surface.drawSprite(sprites.trainingCenter, x, (y + BUILDING_Y_OFFSET) | 0, frame);
  }
  if (category === BUSINESS_CATEGORY.COLLECTION_CENTER) {
    return surface.drawSprite(sprites.collectionCenter, x, (y + BUILDING_Y_OFFSET) | 0, frame);
  }
  if (category === BUSINESS_CATEGORY.FORTIFICATION) {
    return surface.drawSprite(sprites.fortification, x, (y + BUILDING_Y_OFFSET) | 0, frame);
  }
  switch (BUSINESS_TYPES[building.displayedBusinessType].illegalKind) {
    case ILLEGAL_KIND.BOOTLEGGING: return surface.drawSprite(sprites.bootlegging, x, (y + BUILDING_Y_OFFSET) | 0, frame);
    case ILLEGAL_KIND.ENTERTAINMENT: return surface.drawSprite(sprites.entertainment, x, (y + BUILDING_Y_OFFSET) | 0, frame);
    case ILLEGAL_KIND.GAMBLING: return surface.drawSprite(sprites.gambling, x, (y + BUILDING_Y_OFFSET) | 0, frame);
    case ILLEGAL_KIND.TROUBLESHOOTING: return surface.drawSprite(sprites.troubleshooting, x, (y + BUILDING_Y_OFFSET) | 0, frame);
    default: return surface.drawSprite(sprites.other, x, (y + BUILDING_Y_OFFSET) | 0, frame);
  }
}
