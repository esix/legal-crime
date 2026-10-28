// Accessors for the city block type table (BLOCK_TYPES in gameData.ts), the map object tag table and its factories,
// and business value tiers.
// <imports>
import { codePointer } from "../runtime/codePointer.ts";
import { G } from "../runtime/globals.ts";
import { cbyte, int16, setLo16, ult } from "../runtime/mem.ts";
import { CEmptyLot, CResidentialBuilding, CRoad } from "./classes.ts";
import { BLOCK_TYPES, BLOCK_TYPE_COUNT, BUSINESS_TYPES, MAP_OBJECT_TAG_BUILDING, MAP_OBJECT_TAG_FREE_LOT, MAP_OBJECT_TAG_ROAD } from "./gameData.ts";
import { DISTRICT_CLASS } from "./ids.ts";
// </imports>


// Original: sub_4207d0 at 0x4207d0
// BLOCK_TYPE_COUNT is 0x26.
/** Returns the number of city block types (16-bit). */
export function getBlockTypeCount(): number {
    // UNVERIFIED: returns the 16-bit value only; the original leaves stale upper bits, which its only caller ignores.
    return BLOCK_TYPE_COUNT;
}

// Original: sub_4207e0 at 0x4207e0
// Only the low 16 bits of the block type are used. Returns BLOCK_TYPES[type].width; the upper 16 bits of the result
// are those of (type << 4).
/** Returns the cell width of a city block type from the block type table. */
export function getBlockTypeWidth(blockType: number): number {
    let offset = int16(blockType);
    offset = offset << 4;
    return setLo16(offset, BLOCK_TYPES[int16(blockType)].width);
}

// Original: sub_4207f3 at 0x4207f3
// Only the low 16 bits of the block type are used. Returns BLOCK_TYPES[type].height; the upper 16 bits of the
// result are those of (type << 4).
/** Returns the cell height of a city block type from the block type table. */
export function getBlockTypeHeight(blockType: number): number {
    let offset = int16(blockType);
    offset = offset << 4;
    return setLo16(offset, BLOCK_TYPES[int16(blockType)].height);
}

// Original: sub_420806 at 0x420806
// Stamps the block's character grid (BLOCK_TYPES[type].rows) into grid at (column, row);
// returns 0 as soon as a destination byte is already non-zero, 1 when done. mapHeight is never read.
/** Copies a block type's cell-code grid into a map grid; fails if a cell is occupied. */
export function stampBlockTypeGrid(blockType: number, grid: Uint8Array | Int8Array, rowStride: number, mapHeight: number, column: number, row: number): number {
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
                    const off = (Math.imul(rowIdx + baseRow, stride) + baseCol) | 0;
                    if (cbyte(grid, (off + col) | 0) !== 0) {
                        return 0;
                    }
                    const code = rows[rowIdx].charCodeAt(col);
                    grid[(off + col) | 0] = code;
                    rowIdx = int16(rowIdx + 1);
                } while (int16(getBlockTypeHeight(blockType)) > rowIdx);
            }
            colIdx = int16(colIdx + 1);
        } while (int16(getBlockTypeWidth(blockType)) > colIdx);
    }
    return 1;
}

// Price limits of the business value tiers, by district class (SLUM, MIDDLE_CLASS, CENTER): a price below limits[0]
// is tier 0, below limits[1] tier 1, else tier 2 (compared unsigned). Two limits happen to equal other constants of
// the game (0x30d40 = CPlayer's CREDIT_LIMIT, 0x1e8480 = CAIPlayer's RICH_NET_INCOME); they are unrelated.
const VALUE_TIER_PRICE_LIMITS = [
    [0x186a0, 0x30d40],
    [0xb71b0, 0xf4240],
    [0x16e360, 0x1e8480],
];

// Original: sub_4212c2 at 0x4212c2
// Reads the business type's districtClass and price. A type of DISTRICT_CLASS.ANY is tier 2. (The original tests the
// district classes in turn, some of them twice; the function is pure, so a table gives the same results.)
/** Returns a 0/1/2 value tier for a business from its district class and price. */
export function getBusinessValueTier(businessIndex: number): number {
    const districtClass = BUSINESS_TYPES[businessIndex].districtClass;
    const price = BUSINESS_TYPES[businessIndex].price >>> 0;   // compared unsigned
    if (districtClass !== DISTRICT_CLASS.SLUM && districtClass !== DISTRICT_CLASS.MIDDLE_CLASS &&
        districtClass !== DISTRICT_CLASS.CENTER) {
        return 2;
    }
    const limits = VALUE_TIER_PRICE_LIMITS[districtClass];
    if (ult(price, limits[0])) return 0;
    if (ult(price, limits[1])) return 1;
    return 2;
}

// Original: sub_42fd50 at 0x42fd50
/** Factory: allocates and default-constructs a CResidentialBuilding (tag table entry 0). */
export function createResidentialBuilding(): CResidentialBuilding {
    let building = new CResidentialBuilding().initResidentialBuildingDefault();
    return building;
}

// Original: sub_42fd72 at 0x42fd72
/** Factory: allocates and default-constructs a CRoad (tag table entry 1). */
export function createRoad(): CRoad {
    let road = new CRoad().initRoadDefault();
    return road;
}

// Original: sub_42fd94 at 0x42fd94
/** Factory: allocates and default-constructs a CEmptyLot (tag table entry 2). */
export function createEmptyLot(): CEmptyLot {
    let lot = new CEmptyLot().initEmptyLotDefault();
    return lot;
}

// Original: sub_4301d6 at 0x4301d6
// The tags are the strings "BUIL", "ROAD" and "FRPL". (The factories are static data in the original; they are set
// here too, before anything reads the table.)
/** Fills the BUIL/ROAD/FRPL tag pointers (and factories) of the map object tag table. */
export function initMapObjectTagTable(): string {
    G.mapObjectTagTable[0].factory = codePointer(createResidentialBuilding, 0x42fd50);
    G.mapObjectTagTable[1].factory = codePointer(createRoad, 0x42fd72);
    G.mapObjectTagTable[2].factory = codePointer(createEmptyLot, 0x42fd94);
    let tag = MAP_OBJECT_TAG_BUILDING;
    G.mapObjectTagTable[0].tag = tag;
    tag = MAP_OBJECT_TAG_ROAD;
    G.mapObjectTagTable[1].tag = tag;
    tag = MAP_OBJECT_TAG_FREE_LOT;
    G.mapObjectTagTable[2].tag = tag;
    return tag;
}
