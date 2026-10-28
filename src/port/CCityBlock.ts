// A city block of the map (base CBlockBase): a rectangle of cells built from one of the 38 static block
// types (BLOCK_TYPES in gameData.ts: width, height, sprite base, district class, character grid).
// cellRangeX / cellRangeY each pack two int16 values: low half = first cell, high half = last cell.
// Original: vtable 0x47cf28, size 0x68.
// <imports>
import { highInt16, highUint16, int16, pack16, setHi16, setLo16 } from "../runtime/mem.ts";
import { CBlockBase, CBusinessBuilding, CEmptyLot, CEmptyLot_G, CEmptyLot_I, CPoliceStation, CResidentialBuilding2, CRoad, CRoad_S, setClass } from "./classes.ts";
import { BLOCK_TYPES, BUSINESS_TYPES, BUSINESS_TYPE_COUNT } from "./gameData.ts";
import { DISTRICT_CLASS, ILLEGAL_KIND } from "./ids.ts";
import { randomBelow } from "./random.ts";
// </imports>
import type { CStaticObject, CWorld } from "./classes.ts";

// vtable 0x47cf28
export class CCityBlock extends CBlockBase {
    declare blockType: number;          // index into BLOCK_TYPES
    declare unused66: number;           // only zeroed by initCityBlock
    // Original: sub_420790 at 0x420790
    // Returns the sprite index of a cell; packedCell = {int16 x (lo), int16 y (hi)}.
    getCellSpriteIndex(packedCell: number) {
        // UNVERIFIED: in the original the upper 16 bits here are a stale register value; the port uses 0. Only
        // the low 16 bits of the result are fully defined.
        let index = packedCell & 0xffff;
        index = (index - this.cellRangeX) | 0;   // whole dword
        let typeOfs = int16(this.blockType) << 4;
        // UNVERIFIED: in the original the upper 16 bits of typeOfs are a stale register value; the port uses 0.
        const height = BLOCK_TYPES[int16(this.blockType)].height;
        index = Math.imul(index, height);
        index = (index + BLOCK_TYPES[int16(this.blockType)].spriteBase) | 0;
        index = (index + height) | 0;
        typeOfs = setLo16(typeOfs, highUint16(packedCell));    // upper half stays type<<4's upper half
        typeOfs = (typeOfs - this.cellRangeY) | 0;   // whole dword
        index = (index - typeOfs) | 0;
        index = (index + 0xffff) | 0;
        return index;
    }

    // Original: sub_4208d0 at 0x4208d0
    // Returns the district class of the block type.
    getDistrictClass() {
        return BLOCK_TYPES[int16(this.blockType)].districtClass;
    }

    // Original: sub_4202a0 at 0x4202a0
    // districtKey is compared with the type's districtClass (DISTRICT_CLASS.ANY matches any; callers pass
    // getDistrictClass()), sizeKey (1/2/3) with its tier (0 = any). Draws random business types 0..160 until one
    // matches and is legal (ILLEGAL_KIND.LEGAL); returns its index.
    /** Draws random business types until one matches the district/size keys and is legal. */
    pickRandomBusinessType(districtKey: number, sizeKey: number) {
        let found = 0;
        let result = 0;                        // always written before the loop exits
        do {
            const pick = randomBelow(BUSINESS_TYPE_COUNT);
            const bizType = BUSINESS_TYPES[int16(pick)];
            let key = bizType.districtClass;
            if (key === DISTRICT_CLASS.ANY || key === (districtKey | 0)) {
                key = bizType.tier;
                if (key === 0 || key === (sizeKey | 0)) {
                    if (bizType.illegalKind === ILLEGAL_KIND.LEGAL) {
                        result = int16(pick);
                        found = 1;
                    }
                }
            }
        } while ((found) === 0);
        return result;
    }

    // Original: sub_420312 at 0x420312
    // Constructor. packedPos = {int16 x (lo), int16 y (hi)}. Builds the CBlockBase part, sets the bounds, then
    // creates one static object per cell from the block's character grid (BLOCK_TYPES[type].rows)
    // and registers it with the world.
    // The only caller (CMapSetupControl) passes the map setup's world, which is always set by then.
    /** Constructs a city block and creates a static object for every cell of its grid. */
    initCityBlock(world: CWorld | 0, packedPos: number, blockType: number): this {
        this.initBlockBase(world as CWorld, packedPos);
        setClass(this, CCityBlock);
        this.blockType = int16(blockType);
        this.brownoutUntil.setValue(0);
        // only the low 16 bits of the following sums are stored
        const posX = int16(packedPos);
        this.cellRangeX = setLo16(this.cellRangeX, posX);   // first x
        const posY = highInt16(packedPos);
        this.cellRangeY = setLo16(this.cellRangeY, posY);   // first y
        const blockDef = BLOCK_TYPES[int16(blockType)];
        let rowIdx = 0;
        let colIdx = 0;
        // low 16 = w + x - 1
        const lastX = blockDef.width + posX + 0xffff;
        this.cellRangeX = setHi16(this.cellRangeX, lastX);  // last x
        // low 16 = h + y - 1
        const lastY = blockDef.height + posY + 0xffff;
        this.cellRangeY = setHi16(this.cellRangeY, lastY);  // last y
        this.unused66 = 0;
        this.owner = 0;
        let col = 0;                     // int16 column counter
        // The original leaves this uninitialised, but it is never read uninitialised: every cell of all 38 block
        // grids is one of R/S/F/B/C/P/M/H/D/G/I, so each pass stores it before use. 0 is only a placeholder.
        let cellObj: CStaticObject | 0 = 0;
        // signed: width <= 0 → no cells
        if (blockDef.width > 0) {
            do {
                rowIdx = 0;
                if (blockDef.height > int16(rowIdx)) {
                    const cellX = int16(col + packedPos);
                    colIdx = col;
                    do {
                        // {int16 x (lo), int16 y = row + pos.y (hi)}
                        const cellPos = pack16(cellX, rowIdx + highInt16(packedPos));
                        const cellChar = blockDef.rows[int16(rowIdx)].charCodeAt(colIdx);
                        if (cellChar === 0x52) {   // 'R'
                            cellObj = new CRoad().initRoad(this.world, cellPos);
                        } else if (cellChar === 0x53) {   // 'S'
                            cellObj = new CRoad_S().initRoadS(this.world, cellPos);
                        } else if (cellChar === 0x46) {   // 'F'
                            cellObj = new CEmptyLot().initEmptyLot(this.world, cellPos);
                        } else if (cellChar === 0x42) {   // 'B'
                            if ((randomBelow(4) & 0xffff) !== 0) {
                                const business = new CBusinessBuilding();
                                const district = CCityBlock.prototype.getDistrictClass.call(this);
                                const bizType = this.pickRandomBusinessType(district, 1);
                                cellObj = business.initBusinessBuilding(this.world, cellPos, 0, bizType);
                            } else {
                                cellObj = new CResidentialBuilding2().initResidentialBuilding2(this.world, cellPos, 3);
                            }
                        } else if (cellChar === 0x43) {   // 'C'
                            if ((randomBelow(4) & 0xffff) !== 0) {
                                const business = new CBusinessBuilding();
                                const district = CCityBlock.prototype.getDistrictClass.call(this);
                                const bizType = this.pickRandomBusinessType(district, 2);
                                cellObj = business.initBusinessBuilding(this.world, cellPos, 0, bizType);
                            } else {
                                cellObj = new CResidentialBuilding2().initResidentialBuilding2(this.world, cellPos, 3);
                            }
                        } else if (cellChar === 0x50) {   // 'P'
                            cellObj = new CPoliceStation().initPoliceStation(this.world, cellPos);
                        } else if (cellChar === 0x4d) {   // 'M'
                            const business = new CBusinessBuilding();
                            const district = CCityBlock.prototype.getDistrictClass.call(this);
                            const bizType = this.pickRandomBusinessType(district, 3);
                            cellObj = business.initBusinessBuilding(this.world, cellPos, 0, bizType);
                        } else if (cellChar === 0x48) {   // 'H'
                            const business = new CBusinessBuilding();
                            const district = CCityBlock.prototype.getDistrictClass.call(this);
                            const bizType = this.pickRandomBusinessType(district, 3);
                            cellObj = business.initBusinessBuilding(this.world, cellPos, 0, bizType);
                        } else if (cellChar === 0x44) {   // 'D'
                            cellObj = new CResidentialBuilding2().initResidentialBuilding2(this.world, cellPos, 3);
                        } else if (cellChar === 0x47) {   // 'G'
                            cellObj = new CEmptyLot_G().initEmptyLotG(this.world, cellPos);
                        } else if (cellChar === 0x49) {   // 'I'
                            cellObj = new CEmptyLot_I().initEmptyLotI(this.world, cellPos);
                        }
                        // (any other character: cellObj keeps its previous value)
                        this.world.registerObject(cellObj as CStaticObject);
                        (cellObj as CStaticObject).setParentBlock(this);
                        rowIdx = int16(rowIdx + 1);
                    } while (blockDef.height > rowIdx);
                }
                col = int16(col + 1);
            } while (blockDef.width > col);
        }
        return this;
    }
}
