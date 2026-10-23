// A city block of the map (base CBlockBase): a rectangle of cells built from one of the 38 static block
// types (BLOCK_TYPES in gameData.js: width, height, sprite base, district class, character grid).
// cellRangeX / cellRangeY each pack two int16 values: low half = first cell, high half = last cell.
// Original: vtable 0x47cf28, size 0x68.
// <imports>
import { highInt16, highUint16, int16, pack16, setHi16, setLo16 } from "../runtime/mem.js";
import { CBlockBase, CBusinessBuilding, CEmptyLot, CEmptyLot_G, CEmptyLot_I, CPoliceStation, CPtr, CResidentialBuilding2, CRoad, CRoad_S, randomBelow, setClass } from "./classes.ts";
import { BLOCK_TYPES, BUSINESS_TYPES } from "./gameData.js";
// </imports>

// Original: sub_420312 at 0x420312
// Constructor. packedPos = {int16 x (lo), int16 y (hi)}. Builds the CBlockBase part, sets the bounds, then
// creates one static object per cell from the block's character grid (BLOCK_TYPES[type].rows)
// and registers it with the world.
/** Constructs a city block and creates a static object for every cell of its grid. */
export function initCityBlock(block: any, world: any, packedPos: any, blockType: any) {
    const tmpPtrA = new CPtr();    // stack CPtr temporary
    const tmpPtrB = new CPtr();    // stack CPtr temporary
    block.initBlockBase(world, packedPos);
    let eax = block;
    setClass(eax, CCityBlock);
    eax.field_0x64 = int16(blockType);
    const zeroRef = tmpPtrA.setValue(0);
    block.field_0x60.setValueAndCopyTo(tmpPtrB, zeroRef.value);
    // only the low 16 bits of the following sums are stored
    const posX = int16(packedPos);
    let blk = block;
    blk.field_0x44 = setLo16(blk.field_0x44, posX);   // first x
    const posY = highInt16(packedPos);
    blk.field_0x48 = setLo16(blk.field_0x48, posY);   // first y
    const blockDef = BLOCK_TYPES[int16(blockType)];
    let rowIdx = 0;
    let colIdx = 0;
    // low 16 = w + x - 1
    let newObj: any = blockDef.width + posX + 0xffff;
    blk.field_0x44 = setHi16(blk.field_0x44, newObj);  // last x
    // low 16 = h + y - 1
    eax = blockDef.height + posY + 0xffff;
    blk.field_0x48 = setHi16(blk.field_0x48, eax);  // last y
    eax = 0;
    blk.field_0x66 = 0;
    blk.field_0x14 = 0;
    let col = 0;                     // int16 column counter
    // The original leaves this uninitialised, but it is never read uninitialised: every cell of all 38 block
    // grids is one of R/S/F/B/C/P/M/H/D/G/I, so each pass stores it before use. 0 is only a placeholder.
    let cellObj: any = 0;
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
                    if (cellChar === 0x52) {
                        newObj = new CRoad().initRoad(block.field_0x8, cellPos);
                        cellObj = newObj;
                    } else if (cellChar === 0x53) {
                        newObj = new CRoad_S().initRoadS(block.field_0x8, cellPos);
                        cellObj = newObj;
                    } else if (cellChar === 0x46) {
                        newObj = new CEmptyLot().initEmptyLot(block.field_0x8, cellPos);
                        cellObj = newObj;
                    } else if (cellChar === 0x42) {
                        if ((randomBelow(4) & 0xffff) !== 0) {
                            newObj = new CBusinessBuilding();
                            const district = CCityBlock.prototype.getDistrictClass.call(block);
                            const bizType = block.pickRandomBusinessType(district, 1);
                            newObj = newObj.initBusinessBuilding(block.field_0x8, cellPos, 0, bizType);
                            cellObj = newObj;
                        } else {
                            newObj = new CResidentialBuilding2().initResidentialBuilding2(block.field_0x8, cellPos, 3);
                            cellObj = newObj;
                        }
                    } else if (cellChar === 0x43) {
                        if ((randomBelow(4) & 0xffff) !== 0) {
                            newObj = new CBusinessBuilding();
                            const district = CCityBlock.prototype.getDistrictClass.call(block);
                            const bizType = block.pickRandomBusinessType(district, 2);
                            newObj = newObj.initBusinessBuilding(block.field_0x8, cellPos, 0, bizType);
                            cellObj = newObj;
                        } else {
                            newObj = new CResidentialBuilding2().initResidentialBuilding2(block.field_0x8, cellPos, 3);
                            cellObj = newObj;
                        }
                    } else if (cellChar === 0x50) {
                        newObj = new CPoliceStation().initPoliceStation(block.field_0x8, cellPos);
                        cellObj = newObj;
                    } else if (cellChar === 0x4d) {
                        newObj = new CBusinessBuilding();
                        const district = CCityBlock.prototype.getDistrictClass.call(block);
                        const bizType = block.pickRandomBusinessType(district, 3);
                        newObj = newObj.initBusinessBuilding(block.field_0x8, cellPos, 0, bizType);
                        cellObj = newObj;
                    } else if (cellChar === 0x48) {
                        newObj = new CBusinessBuilding();
                        const district = CCityBlock.prototype.getDistrictClass.call(block);
                        const bizType = block.pickRandomBusinessType(district, 3);
                        newObj = newObj.initBusinessBuilding(block.field_0x8, cellPos, 0, bizType);
                        cellObj = newObj;
                    } else if (cellChar === 0x44) {
                        newObj = new CResidentialBuilding2().initResidentialBuilding2(block.field_0x8, cellPos, 3);
                        cellObj = newObj;
                    } else if (cellChar === 0x47) {
                        newObj = new CEmptyLot_G().initEmptyLotG(block.field_0x8, cellPos);
                        cellObj = newObj;
                    } else if (cellChar === 0x49) {
                        newObj = new CEmptyLot_I().initEmptyLotI(block.field_0x8, cellPos);
                        cellObj = newObj;
                    }
                    // (any other character: cellObj keeps its previous value)
                    block.field_0x8.registerObject(cellObj);
                    cellObj.setParentBlock(block);
                    rowIdx = int16(rowIdx + 1);
                } while (blockDef.height > rowIdx);
            }
            col = int16(col + 1);
        } while (blockDef.width > col);
    }
    return block;
}

// vtable 0x47cf28
export class CCityBlock extends CBlockBase {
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

    // Original: sub_420bf0 at 0x420bf0
    getBlockType() {
        // UNVERIFIED: the original returns only a 16-bit value; its upper 16 bits are garbage (the high half of
        // the `this` pointer). The port returns the int16 value only; callers using the upper bits must be marked there.
        return this.blockType;
    }

    // Original: sub_4202a0 at 0x4202a0
    // districtKey is compared with the type's districtClass (3 = any; callers pass getDistrictClass()), sizeKey
    // (1/2/3) with its tier (0 = any). Draws random business types 0..160 until one matches and is legal
    // (illegalKind 0); returns its index.
    /** Draws random business types until one matches the district/size keys and is legal. */
    pickRandomBusinessType(districtKey: number, sizeKey: number) {
        let found = 0;
        let result;                            // always written before the loop exits
        do {
            const pick = randomBelow(0xa1);
            const bizType = BUSINESS_TYPES[(pick << 16) >> 16];
            let key = bizType.districtClass;
            if (key === 3 || key === (districtKey | 0)) {
                key = bizType.tier;
                if (key === 0 || key === (sizeKey | 0)) {
                    if (bizType.illegalKind === 0) {
                        result = (pick << 16) >> 16;
                        found = 1;
                    }
                }
            }
        } while ((found) === 0);
        return result;
    }
}
