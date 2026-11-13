// A city block of the map (base CBlockBase): a rectangle of cells built from one of the 38 static block
// types (BLOCK_TYPES in gameData.ts: width, height, sprite base, district class, character grid).
// cellRangeX / cellRangeY each pack two int16 values: low half = first cell, high half = last cell.
// Original: vtable 0x47cf28, size 0x68.
// <imports>
import { int16, setHi16, setLo16 } from "../runtime/mem.ts";
import {
    CBlockBase, CBusinessBuilding, CEmptyLot, CEmptyLot_G, CEmptyLot_I, CPoliceStation, CResidentialBuilding2, CRoad,
    CRoad_S, setClass
} from "./classes.ts";
import { BLOCK_TYPES, BUSINESS_TYPES, BUSINESS_TYPE_COUNT } from "./gameData.ts";
import { BUSINESS_TIER, DISTRICT_CLASS, ILLEGAL_KIND } from "./ids.ts";
import { randomBelow } from "./random.ts";
import { packPos, posX, posY, posYu } from "./world/pos.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CStaticObject, CWorld } from "./classes.ts";

/**
 * Creates a CBusinessBuilding without an owner, of a random legal business type of the block's district and the given
 * tier (pickRandomBusinessType).
 *
 * Split from: CCityBlock.initCityBlock (sub_420312), the business cell, which the original writes out for each of the
 * cell codes B, C, M and H.
 */
function createBusinessCell(block: CCityBlock, cellPos: PackedPos, tier: number): CBusinessBuilding {
    const business = new CBusinessBuilding();
    const district = CCityBlock.prototype.getDistrictClass.call(block);
    const bizType = block.pickRandomBusinessType(district, tier);
    return business.initBusinessBuilding(block.world, cellPos, 0, bizType);
}

// vtable 0x47cf28
export class CCityBlock extends CBlockBase {
    blockType = 0;   // +0x64 int16, index into BLOCK_TYPES
    unused66 = 0;    // +0x66 int16, only zeroed by initCityBlock
    // Original: sub_420312 at 0x420312
    /**
     * Constructor (CCityBlock): constructs a city block and creates a static object for every cell of its grid.
     *
     * packedPos = {int16 x (lo), int16 y (hi)}. Builds the CBlockBase part, sets the bounds, then
     * creates one static object per cell from the block's character grid (BLOCK_TYPES[type].rows)
     * and registers it with the world.
     * The only caller (CMapSetupControl) passes the map setup's world, which is always set by then.
     */
    initCityBlock(world: CWorld | 0, packedPos: PackedPos, blockType: number): this {
        this.initBlockBase(world as CWorld, packedPos);
        setClass(this, CCityBlock);
        this.blockType = int16(blockType);
        this.brownoutUntil.setValue(0);
        // only the low 16 bits of the following sums are stored
        const firstX = posX(packedPos);
        this.cellRangeX = setLo16(this.cellRangeX, firstX); // first x
        const firstY = posY(packedPos);
        this.cellRangeY = setLo16(this.cellRangeY, firstY); // first y
        const blockDef = BLOCK_TYPES[int16(blockType)];
        let colIdx = 0;
        // low 16 = w + x - 1
        const lastX = blockDef.width + firstX - 1;
        this.cellRangeX = setHi16(this.cellRangeX, lastX);  // last x
        // low 16 = h + y - 1
        const lastY = blockDef.height + firstY - 1;
        this.cellRangeY = setHi16(this.cellRangeY, lastY);  // last y
        this.unused66 = 0;
        this.owner = 0;
        // The original leaves this uninitialised, but it is never read uninitialised: every cell of all 38 block
        // grids is one of R/S/F/B/C/P/M/H/D/G/I, so each pass stores it before use. 0 is only a placeholder.
        let cellObj: CStaticObject | 0 = 0;
        // signed: width <= 0 → no cells
        for (let col = 0; col < blockDef.width; col++) {
            const cellX = int16(col + packedPos);
            colIdx = col;
            for (let rowIdx = 0; rowIdx < blockDef.height; rowIdx++) {
                // {int16 x (lo), int16 y = row + pos.y (hi)}
                const cellPos = packPos(cellX, rowIdx + posY(packedPos));
                const cellChar = blockDef.rows[rowIdx][colIdx];
                if (cellChar === "R") {
                    cellObj = new CRoad().initRoad(this.world, cellPos);
                } else if (cellChar === "S") {
                    cellObj = new CRoad_S().initRoadS(this.world, cellPos);
                } else if (cellChar === "F") {
                    cellObj = new CEmptyLot().initEmptyLot(this.world, cellPos);
                } else if (cellChar === "B") {
                    if (randomBelow(4) !== 0) {
                        cellObj = createBusinessCell(this, cellPos, BUSINESS_TIER.SMALL);
                    } else {
                        cellObj = new CResidentialBuilding2().initResidentialBuilding2(this.world, cellPos, 3);
                    }
                } else if (cellChar === "C") {
                    if (randomBelow(4) !== 0) {
                        cellObj = createBusinessCell(this, cellPos, BUSINESS_TIER.MEDIUM);
                    } else {
                        cellObj = new CResidentialBuilding2().initResidentialBuilding2(this.world, cellPos, 3);
                    }
                } else if (cellChar === "P") {
                    cellObj = new CPoliceStation().initPoliceStation(this.world, cellPos);
                } else if (cellChar === "M") {
                    cellObj = createBusinessCell(this, cellPos, BUSINESS_TIER.LARGE);
                } else if (cellChar === "H") {   // the same as M
                    cellObj = createBusinessCell(this, cellPos, BUSINESS_TIER.LARGE);
                } else if (cellChar === "D") {
                    cellObj = new CResidentialBuilding2().initResidentialBuilding2(this.world, cellPos, 3);
                } else if (cellChar === "G") {
                    cellObj = new CEmptyLot_G().initEmptyLotG(this.world, cellPos);
                } else if (cellChar === "I") {
                    cellObj = new CEmptyLot_I().initEmptyLotI(this.world, cellPos);
                }
                // (any other character: cellObj keeps its previous value)
                this.world.registerObject(cellObj as CStaticObject);
                (cellObj as CStaticObject).setParentBlock(this);
            }
        }
        return this;
    }

    // Original: sub_420790 at 0x420790
    /**
     * Returns the sprite index of a cell, packedCell = {int16 x (lo), int16 y (hi)}: spriteBase + (x - x0) * height +
     * (height - 1 - (y - y0)).
     *
     * The block's sprites are column-major, each column from the bottom row up. Only the low 16 bits of the result are
     * defined, and every caller reads only those: in the original the upper bits come from stale register halves, and
     * its "- 1" is an add of 0xffff to the low word.
     */
    getCellSpriteIndex(packedCell: PackedPos) {
        let index = packedCell & 0xffff;
        index = (index - int16(this.cellRangeX)) | 0;
        const height = BLOCK_TYPES[int16(this.blockType)].height;
        index = Math.imul(index, height);
        index = (index + BLOCK_TYPES[int16(this.blockType)].spriteBase) | 0;
        index = (index + height) | 0;
        const rowOffset = (posYu(packedCell) - int16(this.cellRangeY)) | 0;
        index = (index - rowOffset) | 0;
        index = (index - 1) | 0;
        return index;
    }

    // Original: sub_4208d0 at 0x4208d0
    /** Returns the district class of the block type. */
    getDistrictClass() {
        return BLOCK_TYPES[int16(this.blockType)].districtClass;
    }

    // Original: sub_4202a0 at 0x4202a0
    /**
     * Draws random business types until one matches the district/size keys and is legal.
     *
     * districtKey is compared with the type's districtClass (DISTRICT_CLASS.ANY matches any; callers pass
     * getDistrictClass()), sizeKey (a BUSINESS_TIER) with its tier (a BUSINESS_TIER.ANY row would match any size, here
     * only; no row has it). The draws are 0..160 and the result is the type index. There is no other exit: without a
     * legal row for the asked district and tier it never returns.
     */
    pickRandomBusinessType(districtKey: number, sizeKey: number) {
        let found = false;
        let result = 0;                        // always written before the loop exits
        do {
            const pick = randomBelow(BUSINESS_TYPE_COUNT);
            const bizType = BUSINESS_TYPES[int16(pick)];
            const district = bizType.districtClass;
            if (district === DISTRICT_CLASS.ANY || district === (districtKey | 0)) {
                const tier = bizType.tier;
                if ((tier === BUSINESS_TIER.ANY || tier === (sizeKey | 0))
                    && bizType.illegalKind === ILLEGAL_KIND.LEGAL) {
                    result = int16(pick);
                    found = true;
                }
            }
        } while (!found);
        return result;
    }
}
