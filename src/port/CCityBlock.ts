// CCityBlock — vtable 0x47cf28, base CBlockBase, size 0x68.
// blockType (+0x64) = int16 block type (index into the static block table 0x47c830, stride 0x10);
// reserved66 (+0x66) = int16 (only written, = 0). Inherited CBlockBase: cellRangeX (+0x44) / cellRangeY (+0x48) are int32
// containers of two int16 halves (overlap groups A/B), collectorRecords (+0x4c) = CObList_Block, favourCooldownUntil (+0x60) = CPtr.
// Static tables read here are all read-only (_globals.json mutable: false) → ro_* image reads:
//   0x4796c0 / 0x4796c4 / 0x4796d8 (business pool, stride 0x30), 0x47c830 / 0x47c832 (word w/h),
//   0x47c834 / 0x47c838 (dword), 0x47c83c (ptr → row-pointer array, file fixup) — stride 0x10.
// <imports>
import { ro_i16, ro_i32, ro_u16, ro_u32, ro_u8 } from "../runtime/image.js";
import { hi16s, hi16u, i16, lo16s, pack16, setHi16, setLo16 } from "../runtime/mem.js";
import { CBlockBase, CBusinessBuilding, CEmptyLot, CEmptyLot_G, CEmptyLot_I, CPoliceStation, CPtr, CResidentialBuilding2, CRoad, CRoad_S, randomBelow, setClass } from "./classes.ts";
// </imports>

// Original: sub_420312 at 0x420312
// Ctor, __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = world, s1 = packed pos {int16 x (lo),
// int16 y (hi)}, s2 = block type (low word read). Builds the CBlockBase part (sub_420b30), sets the
// CCityBlock vtable, the bounds (overlap groups A/B), then creates one static object per cell from the
// block's character grid (row pointers at *(0x47c83c + type*0x10)) and registers it with the world.
/** Constructs a city block and creates a static object for every cell of its grid. */
export function initCityBlock(block: any, world: any, packedPos: any, blockType: any) {
    const tmpPtrA = new CPtr();    // [ebp-0x28] stack CPtr temporary (decision X2 / X3)
    const tmpPtrB = new CPtr();    // [ebp-0x24] stack CPtr temporary (decision X2 / X3)
    block.initBlockBase(world, packedPos);
    let eax: any = block;
    setClass(eax, CCityBlock);
    eax.field_0x64 = i16(blockType);
    const zeroRef = tmpPtrA.setValue(0);
    block.field_0x60.setValueAndCopyTo(tmpPtrB, zeroRef.value);
    // low word = pos.x (upper half of eax is sub_420a90's result,
    // only the low 16 bits of the following sums are stored)
    const posX = lo16s(packedPos);
    let blk: any = block;
    blk.field_0x44 = setLo16(blk.field_0x44, posX);   // group A lo16
    const posY = hi16s(packedPos);
    blk.field_0x48 = setLo16(blk.field_0x48, posY);   // group B lo16
    let rowIdx: any = i16(blockType) << 4;
    let colIdx: any = (rowIdx + 0x47c830) | 0;
    // low 16 = w + x - 1
    let newObj: any = (ro_u16(colIdx) + posX + 0xffff) | 0;
    blk.field_0x44 = setHi16(blk.field_0x44, newObj);  // group A hi16
    newObj = (rowIdx + 0x47c832) | 0;
    // low 16 = h + y - 1
    eax = (ro_u16(newObj) + posY + 0xffff) | 0;
    blk.field_0x48 = setHi16(blk.field_0x48, eax);  // group B hi16
    eax = 0;
    blk.field_0x66 = 0;
    blk.field_0x14 = 0;
    let col: any = 0;                     // int16 column counter
    // var_1c ([ebp-0x1c]) is never initialised by the original, but it is never read uninitialised: every cell of
    // all 38 grids of the 0x47c830 table (block types 0..37; w at +0, h at +2, row pointers at +0xc; image bytes) is one of
    // R/S/F/B/C/P/M/H/D/G/I, so each pass stores var_1c before 0x420499 reads it. 0 is only a placeholder.
    let cellObj: any = 0;
    // signed: width <= 0 → no cells
    if (ro_i16(colIdx) > 0) {
        const heightPtr = newObj;              // &h of this type
        const rowsPtrAddr = (rowIdx + 0x47c83c) | 0;
        const widthPtr = colIdx;              // &w of this type
        do {
            rowIdx = 0;
            if (ro_i16(heightPtr) > i16(rowIdx)) {
                const cellX = i16(col + packedPos);
                colIdx = i16(col);
                const heightPtr2 = ((i16(blockType) << 4) + 0x47c832) | 0;
                do {
                    //   (dword [ebp+0xe] = hi16(pos) | lo16(type) << 16; only the low word = row + pos.y is stored)
                    // [ebp-0x20] dword = {int16 x = var_18 (lo), int16 y = row + pos.y (hi)}
                    const cellPos = pack16(cellX, rowIdx + hi16s(packedPos));
                    const rows = ro_u32(rowsPtrAddr);
                    const row = ro_u32((rows + Math.imul(i16(rowIdx), 4)) >>> 0);
                    const cellChar = ro_u8((row + colIdx) >>> 0);
                    if (cellChar === 0x52) {
                        newObj = new CRoad().initRoad(block.field_0x8, cellPos);  // decision X2 (ctor sub_420b70 = CRoad)
                        cellObj = newObj;
                    } else if (cellChar === 0x53) {
                        newObj = new CRoad_S().initRoadS(block.field_0x8, cellPos);    // operator new(0x44) (ctor sub_420b90 = CRoad_S)
                        cellObj = newObj;
                    } else if (cellChar === 0x46) {
                        newObj = new CEmptyLot().initEmptyLot(block.field_0x8, cellPos);  // operator new(0x44) (ctor sub_420940 = CEmptyLot)
                        cellObj = newObj;
                    } else if (cellChar === 0x42) {
                        // world; not read
                        if ((randomBelow(4) & 0xffff) !== 0) {
                            newObj = new CBusinessBuilding();  // operator new(0xd8) (ctor sub_420c90 = CBusinessBuilding)
                            const district = CCityBlock.prototype.getDistrictClass.call(block);
                            const bizType = block.pickRandomBusinessType(district, 1);   // s1 = push 1 @0x420584
                            newObj = newObj.initBusinessBuilding(block.field_0x8, cellPos, 0, bizType);
                            cellObj = newObj;
                        } else {
                            newObj = new CResidentialBuilding2().initResidentialBuilding2(block.field_0x8, cellPos, 3);  // operator new(0x48) (ctor sub_402753 = CResidentialBuilding2)
                            cellObj = newObj;
                        }
                    } else if (cellChar === 0x43) {
                        // world; not read
                        if ((randomBelow(4) & 0xffff) !== 0) {
                            newObj = new CBusinessBuilding();  // operator new(0xd8)
                            const district = CCityBlock.prototype.getDistrictClass.call(block);
                            const bizType = block.pickRandomBusinessType(district, 2);   // s1 = push 2 @0x420604
                            newObj = newObj.initBusinessBuilding(block.field_0x8, cellPos, 0, bizType);
                            cellObj = newObj;
                        } else {
                            newObj = new CResidentialBuilding2().initResidentialBuilding2(block.field_0x8, cellPos, 3);  // operator new(0x48)
                            cellObj = newObj;
                        }
                    } else if (cellChar === 0x50) {
                        newObj = new CPoliceStation().initPoliceStation(block.field_0x8, cellPos);     // operator new(0x48) (ctor sub_420910 = CPoliceStation)
                        cellObj = newObj;
                    } else if (cellChar === 0x4d) {
                        newObj = new CBusinessBuilding();  // operator new(0xd8)
                        const district = CCityBlock.prototype.getDistrictClass.call(block);
                        const bizType = block.pickRandomBusinessType(district, 3);   // s1 = push 3 @0x42069d
                        newObj = newObj.initBusinessBuilding(block.field_0x8, cellPos, 0, bizType);
                        cellObj = newObj;
                    } else if (cellChar === 0x48) {
                        newObj = new CBusinessBuilding();  // operator new(0xd8)
                        const district = CCityBlock.prototype.getDistrictClass.call(block);
                        const bizType = block.pickRandomBusinessType(district, 3);   // s1 = push 3 @0x4206e0
                        newObj = newObj.initBusinessBuilding(block.field_0x8, cellPos, 0, bizType);
                        cellObj = newObj;
                    } else if (cellChar === 0x44) {
                        newObj = new CResidentialBuilding2().initResidentialBuilding2(block.field_0x8, cellPos, 3);  // operator new(0x48)
                        cellObj = newObj;
                    } else if (cellChar === 0x47) {
                        newObj = new CEmptyLot_G().initEmptyLotG(block.field_0x8, cellPos);    // operator new(0x44) (ctor sub_420bb0 = CEmptyLot_G)
                        cellObj = newObj;
                    } else if (cellChar === 0x49) {
                        newObj = new CEmptyLot_I().initEmptyLotI(block.field_0x8, cellPos);    // operator new(0x44) (ctor sub_420bd0 = CEmptyLot_I)
                        cellObj = newObj;
                    }
                    // (any other character: 0x420472 jne 0x420499 — var_1c keeps its previous value)
                    block.field_0x8.registerObject(cellObj);
                    cellObj.setParentBlock(block);
                    rowIdx = i16(rowIdx + 1);
                } while (ro_i16(heightPtr2) > rowIdx);
            }
            col = i16(col + 1);
        } while (ro_i16(widthPtr) > col);
    }
    return block;
}

// vtable 0x47cf28
export class CCityBlock extends CBlockBase {
    // Original: sub_420790 at 0x420790
    // Slot +0x174. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = packed cell {int16 x (lo), int16 y (hi)}.
    // sprite index of the cell
    getCellSpriteIndex(packedCell: any): any {
        // UNVERIFIED: the upper half of eax is the caller's stale eax; the port uses 0. Only the low 16 bits
        // of the result are fully defined (StaticBuildings.md note on sub_420790).
        let index: any = packedCell & 0xffff;
        index = (index - this.cellRangeX) | 0;   // whole dword, group A
        let typeOfs: any = i16(this.blockType) << 4;
        // UNVERIFIED: the upper half of ebx is the caller's ebx (pushed at 0x420793); the port uses 0.
        const height = ro_u16((typeOfs + 0x47c832) | 0);
        index = Math.imul(index, height);          // one-operand; low 32 bits in eax, edx clobbered
        index = (index + ro_i32((typeOfs + 0x47c834) | 0)) | 0;
        index = (index + height) | 0;
        typeOfs = setLo16(typeOfs, hi16u(packedCell));    // upper half of ecx = type<<4 upper half
        typeOfs = (typeOfs - this.cellRangeY) | 0;   // whole dword, group B
        index = (index - typeOfs) | 0;
        index = (index + 0xffff) | 0;
        return index;
    }

    // Original: sub_4208d0 at 0x4208d0
    // Slot +0x16c. __thiscall (ecx = this), plain ret. Returns dword data_47c838[type * 0x10].
    getDistrictClass(): any {
        const typeOfs = i16(this.blockType) << 4;
        return ro_i32((typeOfs + 0x47c838) | 0);
    }

    // Original: sub_420bf0 at 0x420bf0
    // Slot +0x190. __thiscall (ecx = this), plain ret. Returns the block type (blockType (+0x64)).
    getBlockType(): any {
        // UNVERIFIED: only ax is loaded; the upper 16 bits of the returned eax are the high half of the
        // `this` pointer in the original (JS: the int16 value only). Callers using the upper bits must be marked there.
        return this.blockType;
    }

    // Original: sub_4202a0 at 0x4202a0
    // Non-slot method, __thiscall (ecx = this), 2 stack slots (ret 8): s0 = key compared with pool dword
    // +0x18 (callers pass sub_4208d0 = data_47c838[type]), s1 = key compared with pool dword +0x0 (1/2/3). Draws random pool entries
    // (sub_43b187(0xa1)) until one matches and has pool dword +0x4 == 0; returns its index (sign-extended).
    /** Draws random business-pool entries until one matches the district/size keys and is free. */
    pickRandomBusinessType(districtKey: any, sizeKey: any): any {
        // this; only used for &this->world (+0x8) below
        let found: any = 0;
        let result: any;                            // edi: written at 0x420303 before the only return path reads it
        // always taken (ZF=1 from the xor), so the 0x4202b0 return is reached
        // only from the loop exit at 0x420310 (the abi edi read on the fall-through path is dead).
        // mov [ebp-4], ecx (&this->world (+0x8); only used to load the
        // world into ecx before sub_43b187, which does not read ecx)
        do {
            // world; not read by sub_43b187
            const pick = randomBelow(0xa1);
            const poolOfs = Math.imul((pick << 16) >> 16, 0x30);
            let key: any = ro_i32(0x4796d8 + poolOfs);
            if (key === 3 || key === (districtKey | 0)) {
                key = ro_i32(0x4796c0 + poolOfs);
                if (key === 0 || key === (sizeKey | 0)) {
                    if (ro_i32(0x4796c4 + poolOfs) === 0) {
                        result = (pick << 16) >> 16;
                        found = 1;
                    }
                }
            }
        } while ((found & 0xffff) === 0);
        return result;                         // 0x420310 → 0x4202b0: mov eax, edi; ret 8
    }
}
