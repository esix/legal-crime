// The city block type table, the map object tag table and factories, and business value tiers.
// <imports>
import { callAddr } from "../runtime/fnreg.js";
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u16, ro_u32, ro_u8 } from "../runtime/image.js";
import { cbyte, int16, setLo16, uge, ult } from "../runtime/mem.js";
import { CEmptyLot, CResidentialBuilding, CRoad } from "./classes.ts";
import { strcmp } from "./crt.js";
// </imports>

// Original: sub_4207d0 at 0x4207d0
// cdecl, no params, plain ret. ax-only return: the word at 0x47ca90 (read-only, file value 0x26 =
// number of block types). The upper 16 bits of eax are the caller's stale eax.
/** Returns the number of city block types (16-bit). */
export function getBlockTypeCount() {
    // UNVERIFIED: returns the 16-bit value only (ax-only); eax's upper bits are stale and not representable. The only
    // caller (0x403a7e in sub_4037b6) uses ax alone (0x403a83: cmp ax, word [ebp-0x32]).
    return ro_u16(0x47ca90);
}

// Original: sub_4207e0 at 0x4207e0
// cdecl (s0 = block type, low word used), plain ret. Returns the 16-bit word at 0x47c830 + type*16
// (block type table data_47C830, +0); upper 16 bits of eax = upper half of (type << 4).
/** Returns the cell width of a city block type from the block type table. */
export function getBlockTypeWidth(blockType) {
    let offset = int16(blockType);
    offset = offset << 4;
    return setLo16(offset, ro_u16(offset + 0x47c830));
}

// Original: sub_4207f3 at 0x4207f3
// cdecl (s0 = block type, low word used), plain ret. Returns the 16-bit word at 0x47c832 + type*16
// (block type table data_47C830, +2); upper 16 bits of eax = upper half of (type << 4).
/** Returns the cell height of a city block type from the block type table. */
export function getBlockTypeHeight(blockType) {
    let offset = int16(blockType);
    offset = offset << 4;
    return setLo16(offset, ro_u16(offset + 0x47c832));
}

// Original: sub_420806 at 0x420806
// cdecl, 6 slots (caller 0x403aff pushes 6, cleans 0x18): s0 = block type (word), s1 = byte grid (char*),
// s2 = grid row stride (word), s3 = never read, s4 = column offset (word), s5 = row offset (word).
// Stamps the block's character grid (row pointers at *(0x47c83c + type*16)) into s1 at (s4, s5);
// returns 0 as soon as a destination byte is already non-zero, 1 when done.
/** Copies a block type's cell-code grid into a map grid; fails if a cell is occupied. */
export function stampBlockTypeGrid(blockType, grid, rowStride, unused1, column, row) {
    let colIdx = 0;
    if (int16(getBlockTypeWidth(blockType)) > 0) {
        const baseRow = int16(row);
        const stride = int16(rowStride);
        const baseCol = int16(column);
        const rowsAddr = (int16(blockType) << 4) + 0x47c83c;
        do {
            let rowIdx = 0;
            if (int16(getBlockTypeHeight(blockType)) > rowIdx) {
                const col = colIdx;
                do {
                    let off = (Math.imul(rowIdx + baseRow, stride) + baseCol) | 0;
                    if (cbyte(grid, (off + col) | 0) !== 0) {
                        return 0;
                    }
                    const code = ro_u8((ro_u32((ro_u32(rowsAddr) + (rowIdx << 2)) | 0) + col) | 0);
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
// cdecl (s0 = business index into the 0x30-byte table 0x47ddc0), plain ret. Returns a 0/1/2 class from the
// entry's +0x24 category (0x47dde4) and +0x04 value (0x47ddc4, compared unsigned).
/** Returns a 0/1/2 value tier for a business from its category and price. */
export function getBusinessValueTier(businessIndex) {
    const offset = Math.imul(businessIndex, 0x30);
    let tmp = ro_i32((offset + 0x47dde4) | 0);
    const category = tmp;
    tmp = (tmp === 0) ? 1 : 0;
    const val = ro_u32((offset + 0x47ddc4) | 0);           // [eax+0x47ddc4] (compared unsigned: jb / jae)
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
// No params. Factory entry 0 of the table 0x485858 (+4 code pointer 0x42fd50 in the file): new CResidentialBuilding.
/** Factory: allocates and default-constructs a CResidentialBuilding (tag table entry 0). */
export function createResidentialBuilding() {
    let building = new CResidentialBuilding().initResidentialBuildingDefault();
    return building;
}

// Original: sub_42fd72 at 0x42fd72
// No params. Factory entry 1 of the table 0x485858 (+4 code pointer 0x42fd72 in the file): new CRoad.
/** Factory: allocates and default-constructs a CRoad (tag table entry 1). */
export function createRoad() {
    let road = new CRoad().initRoadDefault();
    return road;
}

// Original: sub_42fd94 at 0x42fd94
// No params. Factory entry 2 of the table 0x485858 (+4 code pointer 0x42fd94 in the file): new CEmptyLot.
/** Factory: allocates and default-constructs a CEmptyLot (tag table entry 2). */
export function createEmptyLot() {
    let lot = new CEmptyLot().initEmptyLotDefault();
    return lot;
}

// Original: sub_42fdb6 at 0x42fdb6
// cdecl (s0 = char* tag), plain ret. Looks s0 up in the {char* tag; code ptr} table 0x485858 (G.data_485858,
// _globals.md: tags patched by sub_4301d6, terminator {0,0}) with strcmp and calls the matching factory
// (no arguments); returns its eax, or 0 if no tag matches.
/** Looks the tag up in the factory table 0x485858 and returns the created object, or 0. */
export function createCityObjectByTag(tag) {
    let index = 0;                                          // only bx is used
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
    // code pointer, no arguments
    return callAddr(G.data_485858[int16(index)].field_0x4);
}

// Original: sub_4301d6 at 0x4301d6
// cdecl, no params, plain ret. Fills the tag pointers (+0x0) of entries 0..2 of the {char* tag; fn} table
// G.data_485858 (_globals.md 0x485858) with the read-only image pointers at 0x475764 ("BUIL"),
// 0x488990 ("ROAD") and 0x476ae0 ("FRPL") (_globals.md: ptr file fixups, mutable: false).
/** Fills the BUIL/ROAD/FRPL tag pointers of the map object tag table. */
export function initMapObjectTagTable() {
    let ptr = ro_i32(0x475764);
    G.data_485858[0].field_0x0 = ptr;
    ptr = ro_i32(0x488990);
    G.data_485858[1].field_0x0 = ptr;
    ptr = ro_i32(0x476ae0);
    G.data_485858[2].field_0x0 = ptr;
    return ptr;
}
