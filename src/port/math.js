// Small math helpers: rectangle and line distances, unsigned compares, step tables, cell direction steps.
// <imports>
import { highInt16, int16, setHi16, setLo16, ugt, ult } from "../runtime/mem.js";
import { abs, add, div, fromDouble, fromInt32, mul, sqrt, sub, toDouble, toFloat32 } from "../runtime/x87.js";
import { crtFtoUint16, pow } from "./crt.js";
// </imports>

// Jump table of stepCellInDirection's switch (code addresses of the case blocks), indexed by direction 0..3.
const STEP_DIRECTION_JUMP_TABLE = [0x427c3c, 0x427c48, 0x427c42, 0x427c4e];

// Original: sub_403165 at 0x403165
// Each argument is a packed pair of int16 words (low, high). Builds 4 corner points A[] from the A ranges and B[]
// from the B ranges; returns the minimum over all 16 pairs of trunc16(sqrt(pow(dx,2) + pow(dy,2))), starting
// from 0x2710.
/** Returns the minimum distance between the corners of two rectangles (capped at 10000). */
export function getMinRectCornerDistance(xRangeA, yRangeA, xRangeB, yRangeB) {
    let minDist = 0x2710;
    // A[2*i] = x, A[2*i+1] = y
    const A = new Int16Array(8);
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
    // 16-bit loop counter
    for (let i = 0; i < 4; i = (i + 1) & 0xffff) {
        const pAx = 2 * i;
        const pAy = 2 * i + 1;
        for (let j = 0; j < 4; j = (j + 1) & 0xffff) {
            const deltaX = (A[pAx] - B[2 * j]) | 0;
            // int32 -> double is exact; pow returns an X87 value
            const st0_1 = pow(deltaX, 2.0);
            const dy = (A[pAy] - B[2 * j + 1]) | 0;
            // the first pow result is kept as the full X87 value
            const st0_2 = pow(dy, 2.0);
            // one x87 rounding for the sum, then x87 sqrt on the 80-bit sum
            const r = sqrt(add(st0_2, st0_1));
            const dist = crtFtoUint16(r);       // X87 → uint16, truncated
            if (int16(dist) < int16(minDist)) {
                minDist = dist;
            }
        }
    }
    return minDist;
}

// Original: sub_420b10 at 0x420b10
/** Returns 1 if a < b as unsigned 32-bit values, else 0. */
export function isUnsignedLess(a, b) {
    return ult(a, b) ? 1 : 0;
}

// Original: sub_427c28 at 0x427c28
// packedCell is x | y<<16; direction is read as a word. The original dispatches through a 4-entry jump table.
/** Returns the packed cell moved one square in direction 0..3 (x-1, y+1, x+1, y-1). */
export function stepCellInDirection(packedCell, direction) {
    let v = packedCell;                                          // modified in place by the original
    const dir = int16(direction);
    if (!ugt(dir, 3)) {
        switch (STEP_DIRECTION_JUMP_TABLE[dir]) {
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
// Nothing in the original binary calls or references this function.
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
// Arguments are packed (a, b), (c, d), (e, f), all words signed. Returns (X87) the distance from point (e, f) to
// the line through (a, b) and (c, d) (|c-e| / |d-f| for the axis-parallel cases). Every intermediate x87 step
// is one X87 operation; float32 locals are stored with toFloat32 and reloaded exactly.
/** Returns (X87) the distance from a point to the line through two packed points. */
export function pointToLineDistance(packedLineA, packedLineB, packedPoint) {
    const a = int16(packedLineA);
    const b = highInt16(packedLineA);
    const c = int16(packedLineB);
    const d = highInt16(packedLineB);
    const e = int16(packedPoint);
    const f = highInt16(packedPoint);
    if (a === c) {
        return abs(fromInt32(c - e));
    }
    if (b === d) {
        return abs(fromInt32(d - f));
    }
    // b - d
    const t1 = sub(fromInt32(b), fromInt32(d));
    // a - c
    const t2 = sub(fromInt32(a), fromInt32(c));
    // (b - d) / (a - c)
    const slope = toFloat32(div(t1, t2));
    const t3 = mul(fromDouble(slope), fromDouble(slope));
    const t4 = mul(t3, fromInt32(f));
    const t5 = mul(fromInt32(e), fromDouble(slope));
    const t6 = add(t4, t5);
    const t7 = mul(fromInt32(d), fromInt32(a));
    const cb = c * b;
    const t8 = sub(t7, fromInt32(cb));
    // a - c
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
    const x1 = toDouble(sub(fromInt32(e), fromDouble(footX)));
    const st0_1 = pow(x1, 2.0);                   // X87 result
    const x2 = toDouble(sub(fromInt32(f), fromDouble(footY)));
    // the first pow result is kept as the full X87 value
    const st0_2 = pow(x2, 2.0);
    return sqrt(add(st0_2, st0_1));
}

// Original: sub_429b50 at 0x429b50
/** Returns 1 if a > b as unsigned 32-bit values, else 0. */
export function isUnsignedGreater(lhs, rhs) {
    if (ugt(lhs, rhs)) {
        return 1;
    }
    return 0;
}

// Original: sub_430be8 at 0x430be8
// table is an array of {key (int32), value (float32)} entries terminated by key -1 (the original takes the address
// of such a read-only table). Starts with entry 0's value, then walks entries 1.. while key <= value (signed),
// taking each entry's value. Entry 0's key is never read. Returns an X87 value.
/** Returns the float of the last {key, value} step-table entry whose key is <= value. */
export function lookupStepTable(table, value) {
    const limit = value | 0;                                  // int32, compared signed below
    let i = 1;                                          // 16-bit counter
    let result = toFloat32(fromDouble(table[0].value));
    if (table[1].key !== -1) {
        for (;;) {
            const key = table[i].key;
            if (key > limit) {
                break;
            }
            result = toFloat32(fromDouble(table[i].value));
            i = int16(i + 1);
            if (table[i].key === -1) {
                break;
            }
        }
    }
    return fromDouble(result);
}
