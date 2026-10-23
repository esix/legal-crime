// free_42ff42.js — free functions (no owning class per _owners_final.json), batch B_42ff42.
// Strict port of: the sub_42fe20 jump-table fragments sub_42ff42, sub_42ff62, sub_42ff82, sub_42ffa2,
// sub_42ffc2, sub_42ffe2, sub_430002, sub_430022, sub_430042, sub_430065, sub_430088, sub_4300a8, sub_4300c8,
// sub_4300e8, sub_430108, sub_430128, sub_430148, sub_430165, sub_430182, sub_43019f and its shared epilogue
// sub_4301d0 (stubs; their code is inlined in sub_42fe20, free_427c28.js), then sub_4301d6, sub_430be8,
// sub_432dc0, sub_433af0.
//
// Representations used in this file:
//  - A pointer into a read-only image table (sub_430be8's s0 = 0x4881cc / 0x4881f4) is its VA as a number,
//    read with ro_i32 / ro_f32.
//  - x87 values are X87 objects.
//  - Out-params (`lea eax,[ebp-x]; push eax` of a scalar local) are localRef().
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_i32 } from "../runtime/image.js";
import { int16, localRef } from "../runtime/mem.js";
import { Ordinal_WSOCK32_12 } from "../runtime/win32.js";
import { fromDouble, toFloat32 } from "../runtime/x87.js";
// </imports>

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

// Original: sub_430be8 at 0x430be8
// cdecl (s0 = VA of a read-only table of {int32 key; float32 value} pairs terminated by key -1,
// e.g. 0x4881cc / 0x4881f4 pushed at 0x430d60 / 0x430d82; s1 = int32 lookup value), plain ret, returns st0.
// Step-table lookup: starts with entry 0's value, then walks entries 1.. while key <= s1 (signed jg exit),
// taking each entry's value. Entry 0's key is never read.
/** Returns the float of the last {key, value} step-table entry whose key is <= value. */
export function lookupStepTable(tableAddr, value) {
    const limit = value | 0;                                  // int32, signed jg below
    let i = 1;                                          // used as 16-bit bx
    let result = toFloat32(fromDouble(ro_f32(tableAddr + 4)));
    if (ro_i32(tableAddr + 8) !== -1) {
        for (;;) {
            const entryAddr = (tableAddr + (i * 8)) | 0;
            const key = ro_i32(entryAddr);
            if (key > limit) {
                break;
            }
            result = toFloat32(fromDouble(ro_f32(entryAddr + 4)));
            i = int16(i + 1);
            if (ro_i32((tableAddr + (i * 8)) | 0) === -1) {
                break;
            }
        }
    }
    return fromDouble(result);
}

// Original: sub_432dc0 at 0x432dc0
// cdecl (s0, s1 = two dwords compared for equality), plain ret. Returns 1 if equal, else 0.
/** Returns 1 if the two time dwords are equal, else 0. */
export function isGameTimeEqual(firstTime, secondTime) {
    if (firstTime === secondTime) {
        return 1;
    }
    return 0;
}

// Original: sub_433af0 at 0x433af0
// cdecl (s0 = SOCKET), plain ret. Sets the socket non-blocking: ioctlsocket(s0, FIONBIO = 0x8004667e, &1)
// through the WSOCK32 ordinal 12 thunk sub_472c56 (crt-library.json sub_472c56). Returns s0, or -1 if the
// call's result is negative (js).
/** Puts a socket into non-blocking mode; returns the socket or -1 on error. */
export function setSocketNonBlocking(socket) {
    const argp = localRef(1);
    let result = Ordinal_WSOCK32_12(socket, 0x8004667e, argp);
    if ((result | 0) < 0) {
        result = -1;
        return result;
    }
    result = socket;
    return result;
}
