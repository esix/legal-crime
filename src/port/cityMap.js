// The city block type table, the map object tag table and factories, and business value tiers.
// <imports>
import { G } from "../runtime/globals.js";
import { cbyte, int16, setLo16, uge, ult } from "../runtime/mem.js";
import { CEmptyLot, CResidentialBuilding, CRoad } from "./classes.ts";
import { strcmp } from "./crt.js";
import { BLOCK_TYPES, BLOCK_TYPE_COUNT, BUSINESS_TYPES, MAP_OBJECT_TAG_BUILDING, MAP_OBJECT_TAG_FREE_LOT, MAP_OBJECT_TAG_ROAD } from "./gameData.js";
import { codePointer } from "../runtime/codePointer.js";
// </imports>


// Original: sub_4207d0 at 0x4207d0
// BLOCK_TYPE_COUNT is 0x26.
/** Returns the number of city block types (16-bit). */
export function getBlockTypeCount() {
    // UNVERIFIED: returns the 16-bit value only; the original leaves stale upper bits, which its only caller ignores.
    return BLOCK_TYPE_COUNT;
}

// Original: sub_4207e0 at 0x4207e0
// Only the low 16 bits of the block type are used. Returns BLOCK_TYPES[type].width; the upper 16 bits of the result
// are those of (type << 4).
/** Returns the cell width of a city block type from the block type table. */
export function getBlockTypeWidth(blockType) {
    let offset = int16(blockType);
    offset = offset << 4;
    return setLo16(offset, BLOCK_TYPES[int16(blockType)].width);
}

// Original: sub_4207f3 at 0x4207f3
// Only the low 16 bits of the block type are used. Returns BLOCK_TYPES[type].height; the upper 16 bits of the
// result are those of (type << 4).
/** Returns the cell height of a city block type from the block type table. */
export function getBlockTypeHeight(blockType) {
    let offset = int16(blockType);
    offset = offset << 4;
    return setLo16(offset, BLOCK_TYPES[int16(blockType)].height);
}

// Original: sub_420806 at 0x420806
// Stamps the block's character grid (BLOCK_TYPES[type].rows) into grid at (column, row);
// returns 0 as soon as a destination byte is already non-zero, 1 when done. The fourth argument is never read.
/** Copies a block type's cell-code grid into a map grid; fails if a cell is occupied. */
export function stampBlockTypeGrid(blockType, grid, rowStride, unused1, column, row) {
    let colIdx = 0;
    if (int16(getBlockTypeWidth(blockType)) > 0) {
        const baseRow = int16(row);
        const stride = int16(rowStride);
        const baseCol = int16(column);
        const rows = BLOCK_TYPES[int16(blockType)].rows;
        do {
            let rowIdx = 0;
            if (int16(getBlockTypeHeight(blockType)) > rowIdx) {
                const col = colIdx;
                do {
                    let off = (Math.imul(rowIdx + baseRow, stride) + baseCol) | 0;
                    if (cbyte(grid, (off + col) | 0) !== 0) {
                        return 0;
                    }
                    const code = rows[rowIdx].charCodeAt(col);
                    off = (Math.imul(rowIdx + baseRow, stride) + baseCol) | 0;   // same address recomputed
                    grid[(off + col) | 0] = code;
                    rowIdx = int16(rowIdx + 1);
                } while (int16(getBlockTypeHeight(blockType)) > rowIdx);
            }
            colIdx = int16(colIdx + 1);
        } while (int16(getBlockTypeWidth(blockType)) > colIdx);
    }
    return 1;
}

// Original: sub_4212c2 at 0x4212c2
// Reads the business type's districtClass ("category" below) and price (compared unsigned).
/** Returns a 0/1/2 value tier for a business from its category and price. */
export function getBusinessValueTier(businessIndex) {
    let tmp = BUSINESS_TYPES[businessIndex].districtClass;
    const category = tmp;
    tmp = (tmp === 0) ? 1 : 0;
    const val = BUSINESS_TYPES[businessIndex].price >>> 0;   // compared unsigned
    if (tmp !== 0) {
        if (ult(val, 0x186a0)) return 0;
    }
    if (tmp !== 0) {
        if (ult(val, 0x30d40)) return 1;
    }
    if (category === 0) return 2;
    tmp = category;
    let expected = 1;
    if (tmp === expected) {
        if (ult(val, 0xb71b0)) return 0;
    }
    if (tmp === expected) {
        if (ult(val, 0xf4240)) return 1;
    }
    if (tmp === expected) return 2;
    expected++;
    if (tmp === expected) {
        if (ult(val, 0x16e360)) return 0;
    }
    if (tmp !== expected) return 2;
    if (uge(val, 0x1e8480)) return 2;
    return 1;
}

// Original: sub_42fd50 at 0x42fd50
/** Factory: allocates and default-constructs a CResidentialBuilding (tag table entry 0). */
export function createResidentialBuilding() {
    let building = new CResidentialBuilding().initResidentialBuildingDefault();
    return building;
}

// Original: sub_42fd72 at 0x42fd72
/** Factory: allocates and default-constructs a CRoad (tag table entry 1). */
export function createRoad() {
    let road = new CRoad().initRoadDefault();
    return road;
}

// Original: sub_42fd94 at 0x42fd94
/** Factory: allocates and default-constructs a CEmptyLot (tag table entry 2). */
export function createEmptyLot() {
    let lot = new CEmptyLot().initEmptyLotDefault();
    return lot;
}

// Original: sub_42fdb6 at 0x42fdb6
// G.data_485858 is a {tag; factory} table terminated by {0, 0}; initMapObjectTagTable fills it in.
/** Looks the tag up in the factory table 0x485858 and returns the created object, or 0. */
export function createCityObjectByTag(tag) {
    let index = 0;                                          // 16-bit
    if (G.data_485858[0].field_0x0 !== 0) {
        if (strcmp(G.data_485858[0].field_0x0, tag) !== 0) {
            for (;;) {
                index = (index + 1) & 0xffff;
                const entryTag = G.data_485858[int16(index)].field_0x0;
                if (entryTag === 0) {
                    break;
                }
                if (strcmp(entryTag, tag) === 0) {
                    break;
                }
            }
        }
    }
    if (G.data_485858[int16(index)].field_0x0 === 0) {
        return 0;
    }
    return G.data_485858[int16(index)].field_0x4();
}

// Original: sub_4301d6 at 0x4301d6
// The tags are the strings "BUIL", "ROAD" and "FRPL". (The factories are static data in the original; they are set
// here too, before anything reads the table.)
/** Fills the BUIL/ROAD/FRPL tag pointers (and factories) of the map object tag table. */
export function initMapObjectTagTable() {
    G.data_485858[0].field_0x4 = codePointer(createResidentialBuilding, 0x42fd50);
    G.data_485858[1].field_0x4 = codePointer(createRoad, 0x42fd72);
    G.data_485858[2].field_0x4 = codePointer(createEmptyLot, 0x42fd94);
    let ptr = MAP_OBJECT_TAG_BUILDING;
    G.data_485858[0].field_0x0 = ptr;
    ptr = MAP_OBJECT_TAG_ROAD;
    G.data_485858[1].field_0x0 = ptr;
    ptr = MAP_OBJECT_TAG_FREE_LOT;
    G.data_485858[2].field_0x0 = ptr;
    return ptr;
}
