// Small math helpers: point-to-line distance, unsigned compares, step tables, cell direction steps.
// <imports>
import { int16, ugt, ult } from "../runtime/mem.ts";
import { abs, add, div, fromDouble, fromInt32, mul, sqrt, sub, toDouble, toFloat32 } from "../runtime/x87.ts";
import { DIRECTION } from "./classes.ts";
import { pow } from "./crt.ts";
import { posX, posY, withPosX, withPosY } from "./world/pos.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { X87 } from "../runtime/x87.ts";

// Original: sub_420b10 at 0x420b10
/** Returns 1 if a < b as unsigned 32-bit values, else 0. */
export function isUnsignedLess(a: number, b: number): number {
    return ult(a, b) ? 1 : 0;
}

// Original: sub_427c28 at 0x427c28
/**
 * Returns the packed cell moved one square in a DIRECTION (0..3: x-1, y+1, x+1, y-1).
 *
 * packedCell is x | y<<16; direction is read as a word. The original dispatches through a 4-entry jump table; other
 * directions leave the cell unchanged.
 */
export function stepCellInDirection(packedCell: PackedPos, direction: number): PackedPos {
    let v = packedCell;                                          // modified in place by the original
    const dir = int16(direction);
    switch (dir) {
        case DIRECTION.X_MINUS:
            v = withPosX(v, posX(v) - 1);
            break;
        case DIRECTION.Y_PLUS:
            v = withPosY(v, posY(v) + 1);
            break;
        case DIRECTION.X_PLUS:
            v = withPosX(v, posX(v) + 1);
            break;
        case DIRECTION.Y_MINUS:
            v = withPosY(v, posY(v) - 1);
            break;
    }
    return v;
}

// Original: sub_428116 at 0x428116
/**
 * Returns (X87) the distance from a point to the line through two packed points.
 *
 * Arguments are packed (a, b), (c, d), (e, f), all words signed. Returns (X87) the distance from point (e, f) to
 * the line through (a, b) and (c, d) (|c-e| / |d-f| for the axis-parallel cases). Every intermediate x87 step
 * is one X87 operation; float32 locals are stored with toFloat32 and reloaded exactly.
 */
export function pointToLineDistance(packedLineA: PackedPos, packedLineB: PackedPos, packedPoint: PackedPos): X87 {
    const a = posX(packedLineA);
    const b = posY(packedLineA);
    const c = posX(packedLineB);
    const d = posY(packedLineB);
    const e = posX(packedPoint);
    const f = posY(packedPoint);
    if (a === c) {
        return abs(fromInt32(c - e));
    }
    if (b === d) {
        return abs(fromInt32(d - f));
    }
    const rise = sub(fromInt32(b), fromInt32(d));
    const run = sub(fromInt32(a), fromInt32(c));
    // the line y = slope * x + intercept (float32 locals)
    const slope = toFloat32(div(rise, run));
    const slopeSquared = mul(fromDouble(slope), fromDouble(slope));
    const slopeSquaredF = mul(slopeSquared, fromInt32(f));
    const eSlope = mul(fromInt32(e), fromDouble(slope));
    const footYPart = add(slopeSquaredF, eSlope);
    const da = mul(fromInt32(d), fromInt32(a));
    const cb = c * b;
    const interceptNumerator = sub(da, fromInt32(cb));
    // a - c again: the original recomputes it rather than reusing run
    const runAgain = sub(fromInt32(a), fromInt32(c));
    const interceptX87 = div(interceptNumerator, runAgain);
    const intercept = toFloat32(interceptX87);
    // the foot of the perpendicular from (e, f): the y sum uses the unrounded intercept still on the x87 stack
    const footYNumerator = add(footYPart, interceptX87);
    // slope² again, also recomputed by the original
    const slopeSquaredAgain = mul(fromDouble(slope), fromDouble(slope));
    const footYDenominator = add(slopeSquaredAgain, fromInt32(1));
    const footYX87 = div(footYNumerator, footYDenominator);
    const footY = toFloat32(footYX87);
    const footXNumerator = sub(footYX87, fromDouble(intercept));
    const footXX87 = div(footXNumerator, fromDouble(slope));
    const footX = toFloat32(footXX87);
    const dx = toDouble(sub(fromInt32(e), fromDouble(footX)));
    // the first pow result stays on the x87 stack as the full X87 value
    const dxSquared = pow(dx, 2.0);
    const dy = toDouble(sub(fromInt32(f), fromDouble(footY)));
    const dySquared = pow(dy, 2.0);
    return sqrt(add(dySquared, dxSquared));
}

// Original: sub_429b50 at 0x429b50
/** Returns 1 if a > b as unsigned 32-bit values, else 0. */
export function isUnsignedGreater(lhs: number, rhs: number): number {
    if (ugt(lhs, rhs)) {
        return 1;
    }
    return 0;
}

// Original: sub_430be8 at 0x430be8
/**
 * Returns the float of the last {key, value} step-table entry whose key is <= value.
 *
 * table is an array of {key (int32), value (float32)} entries terminated by key -1 (the original takes the address
 * of such a read-only table). Starts with entry 0's value, then walks entries 1.. while key <= value (signed),
 * taking each entry's value. Entry 0's key is never read. Returns an X87 value.
 */
export function lookupStepTable(table: readonly { key: number, value: number }[], value: number): X87 {
    const limit = value | 0;                                  // int32, compared signed below
    let i = 1;
    let result = Math.fround(table[0].value);
    if (table[1].key !== -1) {
        for (;;) {
            const key = table[i].key;
            if (key > limit) {
                break;
            }
            result = Math.fround(table[i].value);
            i++;
            if (table[i].key === -1) {
                break;
            }
        }
    }
    return fromDouble(result);
}
