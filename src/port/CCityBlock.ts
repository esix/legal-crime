// A city block of the map (base CBlockBase): a rectangle of cells built from one of the 38 static block
// types (table at 0x47c830, 0x10 bytes per type: width, height, sprite base, district class, row pointers).
// cellRangeX / cellRangeY each pack two int16 values: low half = first cell, high half = last cell.
// The block and business-pool tables are read-only and read from the image.
// Original: vtable 0x47cf28, size 0x68.
// <imports>
import { ro_i16, ro_i32, ro_u16, ro_u32, ro_u8 } from "../runtime/image.js";
import { highInt16, highUint16, int16, pack16, setHi16, setLo16 } from "../runtime/mem.js";
import { CBlockBase, CBusinessBuilding, CEmptyLot, CEmptyLot_G, CEmptyLot_I, CPoliceStation, CPtr, CResidentialBuilding2, CRoad, CRoad_S, randomBelow, setClass } from "./classes.ts";
// </imports>

// Original: sub_420312 at 0x420312
// Constructor. packedPos = {int16 x (lo), int16 y (hi)}. Builds the CBlockBase part, sets the bounds, then
// creates one static object per cell from the block's character grid (row pointers at *(0x47c83c + type*0x10))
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
    let rowIdx = int16(blockType) << 4;
    let colIdx = rowIdx + 0x47c830;
    // low 16 = w + x - 1
    let newObj: any = ro_u16(colIdx) + posX + 0xffff;
    blk.field_0x44 = setHi16(blk.field_0x44, newObj);  // last x
    newObj = rowIdx + 0x47c832;
    // low 16 = h + y - 1
    eax = ro_u16(newObj) + posY + 0xffff;
    blk.field_0x48 = setHi16(blk.field_0x48, eax);  // last y
    eax = 0;
    blk.field_0x66 = 0;
    blk.field_0x14 = 0;
    let col = 0;                     // int16 column counter
    // The original leaves this uninitialised, but it is never read uninitialised: every cell of all 38 block
    // grids is one of R/S/F/B/C/P/M/H/D/G/I, so each pass stores it before use. 0 is only a placeholder.
    let cellObj: any = 0;
    // signed: width <= 0 → no cells
    if (ro_i16(colIdx) > 0) {
        const heightPtr = newObj;              // &h of this type
        const rowsPtrAddr = rowIdx + 0x47c83c;
        const widthPtr = colIdx;              // &w of this type
        do {
            rowIdx = 0;
            if (ro_i16(heightPtr) > int16(rowIdx)) {
                const cellX = int16(col + packedPos);
                colIdx = col;
                const heightPtr2 = (int16(blockType) << 4) + 0x47c832;
                do {
                    // {int16 x (lo), int16 y = row + pos.y (hi)}
                    const cellPos = pack16(cellX, rowIdx + highInt16(packedPos));
                    const rows = ro_u32(rowsPtrAddr);
                    const row = ro_u32((rows + (int16(rowIdx) * 4)) >>> 0);
                    const cellChar = ro_u8((row + colIdx) >>> 0);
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
                } while (ro_i16(heightPtr2) > rowIdx);
            }
            col = int16(col + 1);
        } while (ro_i16(widthPtr) > col);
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
        const height = ro_u16((typeOfs + 0x47c832) | 0);
        index = Math.imul(index, height);
        index = (index + ro_i32((typeOfs + 0x47c834) | 0)) | 0;
        index = (index + height) | 0;
        typeOfs = setLo16(typeOfs, highUint16(packedCell));    // upper half stays type<<4's upper half
        typeOfs = (typeOfs - this.cellRangeY) | 0;   // whole dword
        index = (index - typeOfs) | 0;
        index = (index + 0xffff) | 0;
        return index;
    }

    // Original: sub_4208d0 at 0x4208d0
    // Returns the district class of the block type (dword at 0x47c838 + type*0x10).
    getDistrictClass() {
        const typeOfs = int16(this.blockType) << 4;
        return ro_i32(typeOfs + 0x47c838);
    }

    // Original: sub_420bf0 at 0x420bf0
    getBlockType() {
        // UNVERIFIED: the original returns only a 16-bit value; its upper 16 bits are garbage (the high half of
        // the `this` pointer). The port returns the int16 value only; callers using the upper bits must be marked there.
        return this.blockType;
    }

    // Original: sub_4202a0 at 0x4202a0
    // districtKey is compared with pool dword +0x18 (callers pass getDistrictClass()), sizeKey with pool dword +0x0
    // (1/2/3). Draws random entries of the 161-entry pool until one matches and has pool dword +0x4 == 0; returns its index.
    /** Draws random business-pool entries until one matches the district/size keys and is free. */
    pickRandomBusinessType(districtKey: number, sizeKey: number) {
        let found = 0;
        let result;                            // always written before the loop exits
        do {
            const pick = randomBelow(0xa1);
            const poolOfs = ((pick << 16) >> 16) * 0x30;
            let key = ro_i32(0x4796d8 + poolOfs);
            if (key === 3 || key === (districtKey | 0)) {
                key = ro_i32(0x4796c0 + poolOfs);
                if (key === 0 || key === (sizeKey | 0)) {
                    if (ro_i32(0x4796c4 + poolOfs) === 0) {
                        result = (pick << 16) >> 16;
                        found = 1;
                    }
                }
            }
        } while ((found) === 0);
        return result;
    }
}
