// Small math helpers: rectangle and line distances, unsigned compares, step tables, cell direction steps.
// <imports>
import { ro_f32, ro_i32, ro_u32 } from "../runtime/image.js";
import { highInt16, int16, setHi16, setLo16, ugt, ult } from "../runtime/mem.js";
import { abs, add, div, fromDouble, fromInt32, mul, sqrt, sub, toDouble, toFloat32 } from "../runtime/x87.js";
import { crtFtoUint16, pow } from "./crt.js";
// </imports>

// Original: sub_403165 at 0x403165
// cdecl (plain ret), 4 stack slots, each a packed dword of two int16 words (lo = [ebp+8+4k], hi = [ebp+0xa+4k]).
// Builds 4 corner points A[] from (s0,s1) and B[] from (s2,s3); returns the minimum over all 16 pairs of
// trunc16(sqrt(pow(dx,2) + pow(dy,2))), starting from 0x2710. Caller 0x4032f7 pushes edx:eax of two vt+0x18c calls.
/** Returns the minimum distance between the corners of two rectangles (capped at 10000). */
export function getMinRectCornerDistance(xRangeA, yRangeA, xRangeB, yRangeB) {
    let minDist = 0x2710;
    // A[] at [ebp-0x3c] (stride 4: x at +0, y at +2) → A[2*i] = x, A[2*i+1] = y
    const A = new Int16Array(8);
    // B[] at [ebp-0x2c] (stride 4)
    const B = new Int16Array(8);
    A[0] = int16(xRangeA);
    A[2] = int16(xRangeA);
    A[4] = highInt16(xRangeA);
    A[6] = highInt16(xRangeA);
    B[0] = int16(xRangeB);
    B[2] = int16(xRangeB);
    B[4] = highInt16(xRangeB);
    B[6] = highInt16(xRangeB);
    A[1] = int16(yRangeA);
    A[3] = highInt16(yRangeA);
    A[5] = int16(yRangeA);
    A[7] = highInt16(yRangeA);
    B[1] = int16(yRangeB);
    B[3] = highInt16(yRangeB);
    B[5] = int16(yRangeB);
    B[7] = highInt16(yRangeB);
    // loop test 0x403276..0x40327e: inc word
    for (let i = 0; i < 4; i = (i + 1) & 0xffff) {
        // index movsx word i * 4
        const pAx = 2 * i;
        const pAy = 2 * i + 1;
        // loop test 0x403266..0x403270: inc bx
        for (let j = 0; j < 4; j = (j + 1) & 0xffff) {
            // push 0 → y = 2.0 (double)
            const deltaX = (A[pAx] - B[2 * j]) | 0;
            // int32 -> double, exact; pow, returns X87
            const st0_1 = pow(deltaX, 2.0);
            const dy = (A[pAy] - B[2 * j + 1]) | 0;
            // fstp tbyte [ebp-0x10] (first pow result kept as the X87 value)
            const st0_2 = pow(dy, 2.0);
            // fld tbyte [ebp-0x10] → st0 = st0_1, st1 = st0_2
            // faddp st(1),st → st1 = st1 + st0 (one x87 rounding, §12a)
            // x87 sqrt on the 80-bit sum, §12a / §11 pow decision
            const r = sqrt(add(st0_2, st0_1));
            const dist = crtFtoUint16(r);       // ST0 X87 → uint16 chop
            if (int16(dist) < int16(minDist)) {
                minDist = dist;
            }
        }
    }
    return minDist;
}

// Original: sub_420b10 at 0x420b10
// cdecl (s0, s1), plain ret. Returns 1 if s0 < s1 (unsigned), else 0.
/** Returns 1 if a < b as unsigned 32-bit values, else 0. */
export function isUnsignedLess(a, b) {
    return ult(a, b) ? 1 : 0;
}

// Original: sub_427c28 at 0x427c28
// cdecl (s0 = packed cell x | y<<16, s1 = direction (read as word)), plain ret. Steps the cell one square in
// direction s1 and returns the modified packed dword. Jump table 0x4837e8 (4 entries, read from the image):
/** Returns the packed cell moved one square in direction 0..3 (x-1, y+1, x+1, y-1). */
export function stepCellInDirection(packedCell, direction) {
    let v = packedCell;                                          // [ebp+0x8] (modified in place by the original)
    const dir = int16(direction);
    if (!ugt(dir, 3)) {
        switch (ro_u32(0x4837e8 + (dir * 4))) {
            case 0x427c3c:
                v = setLo16(v, int16(v) - 1);
                break;
            case 0x427c42:
                v = setLo16(v, int16(v) + 1);
                break;
            case 0x427c48:
                v = setHi16(v, highInt16(v) + 1);
                break;
            case 0x427c4e:
                v = setHi16(v, highInt16(v) - 1);
                break;
            default:
                throw new Error('sub_427c28: unexpected jump target in table 0x4837e8');
        }
    }
    return v;
}

// Original: sub_427c82 at 0x427c82
// cdecl (s0 = packed cell, s1 = packed cell, s2 = direction), plain ret. No reference to 0x427c82 exists in
// the binary (no call, no code pointer); it is not listed in _open_questions.md §X6, so it is ported.
// Returns 1 if stepping s0 in direction s2 gives s1, else 0.
/** Returns 1 if stepping packedFrom in the given direction lands on packedTo, else 0. */
export function isCellStepInDirection(packedFrom, packedTo, direction) {
    const stepped = stepCellInDirection(packedFrom, direction);
    let result;
    if (int16(stepped) === int16(packedTo) && highInt16(stepped) === highInt16(packedTo)) {
        result = 1;
    } else {
        result = 0;
    }
    result = ((result < 1) ? -1 : 0) + 1;
    return result;
}

// Original: sub_428116 at 0x428116
// cdecl (s0 = packed (a, b), s1 = packed (c, d), s2 = packed (e, f); all words signed), plain ret.
// Returns st0 (X87): the distance from point (e, f) to the line through (a, b) and (c, d) (|c-e| / |d-f| for
// the axis-parallel cases). Every intermediate x87 step is one X87 operation; float32 locals are
// stored with toFloat32 and reloaded exactly.
/** Returns (X87) the distance from a point to the line through two packed points. */
export function pointToLineDistance(packedLineA, packedLineB, packedPoint) {
    const a = int16(packedLineA);                                 // word [ebp+0x8]
    const b = highInt16(packedLineA);                                 // word [ebp+0xa]
    const c = int16(packedLineB);                                 // word [ebp+0xc]
    const d = highInt16(packedLineB);                                 // word [ebp+0xe]
    const e = int16(packedPoint);                                 // word [ebp+0x10]
    const f = highInt16(packedPoint);                                 // word [ebp+0x12]
    if (a === c) {
        return abs(fromInt32(c - e));
    }
    if (b === d) {
        return abs(fromInt32(d - f));
    }
    // fsubp st(1), st  → b - d
    const t1 = sub(fromInt32(b), fromInt32(d));
    // c, eax = movsx c kept; fsubp st(1), st → a - c
    const t2 = sub(fromInt32(a), fromInt32(c));
    // fdivp st(1), st → (b - d) / (a - c)
    const slope = toFloat32(div(t1, t2));
    const t3 = mul(fromDouble(slope), fromDouble(slope));
    const t4 = mul(t3, fromInt32(f));
    const t5 = mul(fromInt32(e), fromDouble(slope));
    const t6 = add(t4, t5);
    const t7 = mul(fromInt32(d), fromInt32(a));
    const cb = c * b;
    const t8 = sub(t7, fromInt32(cb));
    // fsubp st(1), st → a - c
    const t9 = sub(fromInt32(a), fromInt32(c));
    const t10 = div(t8, t9);
    const intercept = toFloat32(t10);
    const t11 = add(t6, t10);
    const t12 = mul(fromDouble(slope), fromDouble(slope));
    const t13 = add(t12, fromInt32(1));
    const t14 = div(t11, t13);
    const footY = toFloat32(t14);
    const t15 = sub(t14, fromDouble(intercept));
    const t16 = div(t15, fromDouble(slope));
    const footX = toFloat32(t16);
    // push 0 → second pow argument = 2.0 (double)
    const x1 = toDouble(sub(fromInt32(e), fromDouble(footX)));
    const st0_1 = pow(x1, 2.0);                   // pow, X87 result
    const x2 = toDouble(sub(fromInt32(f), fromDouble(footY)));
    // fstp tbyte [ebp-0x18] (first pow result kept as the X87 value)
    const st0_2 = pow(x2, 2.0);
    // fld tbyte [ebp-0x18] → st0 = var_18, st1 = st0_2
    return sqrt(add(st0_2, st0_1));
}

// Original: sub_429b50 at 0x429b50
// cdecl (s0, s1), plain ret. Returns 1 if s0 > s1 (unsigned), else 0.
/** Returns 1 if a > b as unsigned 32-bit values, else 0. */
export function isUnsignedGreater(lhs, rhs) {
    if (ugt(lhs, rhs)) {
        return 1;
    }
    return 0;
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
