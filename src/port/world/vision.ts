// CWorld's line of sight: the visibility mask of the cells a unit or building sees around its cell, by
// precomputed shapes (radius 3, 4, 8, 9) or by ring-by-ring occlusion.
// <imports>
import { G } from "../../runtime/globals.ts";
import { cbyte, highInt16, highUint16, int16, pack16, uint16 } from "../../runtime/mem.ts";
import { abs, add, fcomSW, fromInt32, sqrt, toDouble, x87Eq, x87Gt, x87Le } from "../../runtime/x87.ts";
import { pow } from "../crt.ts";
import { spreadVisibility } from "../visibility.ts";
// </imports>
import type { CStaticObject, CWorld } from "../classes.ts";

// Original: sub_4470d0 at 0x4470d0
// The visibility buffer is (2r+1)^2 bytes; cell (dx, dy) is at (dy+r)*(2r+1) + dx + r.
/** Returns 1 if buffer cell (dx,dy) is set, in bounds, see-through and within radius, else 0. */
function isVisibilityCellLit(world: CWorld, visBuffer: Uint8Array, packedCenter: number, dx: number, dy: number, radius: number) {
    const rad = int16(radius);
    let bufIdx = int16(dy);
    bufIdx = (bufIdx + rad) | 0;
    const rowStride = 2 * rad + 1;
    bufIdx = Math.imul(bufIdx, rowStride);
    bufIdx = (bufIdx + int16(dx)) | 0;
    if (cbyte(visBuffer, (bufIdx + rad) | 0) !== 1) {
        return 0;
    }
    const cellX = (int16(packedCenter) + dx) & 0xffff;
    const cellY = (highInt16(packedCenter) + dy) & 0xffff;
    const pos = pack16(cellX, cellY);
    if (world.isCellInMapBounds(pos) === 0) {
        return 0;
    }
    const cellId = world.getCellObjectId(pos);
    const cell = world.getObjectById(cellId) as CStaticObject;
    if (cell.isSeeThrough() === 0) {
        return 0;
    }
    const dxSquared = pow(toDouble(fromInt32(int16(cellX) - int16(packedCenter))), 2.0);
    const dySquared = pow(toDouble(fromInt32(int16(cellY) - highInt16(packedCenter))), 2.0);
    const distance = sqrt(add(dySquared, dxSquared));
    if (!x87Le(distance, fromInt32(rad))) {       // farther than the radius, or unordered
        return 0;
    }
    return 1;
}

// Original: sub_4471d0 at 0x4471d0
// No caller reads the result: the lit neighbour's result, the x87 status word on the early exits, or the buffer
// offset after the clear.
/** Clears buffer cell (dx,dy) unless a neighbour one step closer to the centre is visible. */
function occludeVisibilityCell(world: CWorld, visBuffer: Uint8Array, packedCenter: number, dx_: number, dy_: number, radius: number) {
    const rad = int16(radius);
    const rowStride = int16(2 * rad + 1);
    const dx = int16(dx_);
    const dy = int16(dy_);
    let r = 0;
    clear: {
        if (dx === 0) {
            if (dy > 0) {
                r = isVisibilityCellLit(world, visBuffer, packedCenter, dx_, int16(dy - 1), rad);
                if (int16(r) !== 0) return r;
                break clear;
            }
            r = isVisibilityCellLit(world, visBuffer, packedCenter, dx_, int16(dy + 1), rad);
            if (int16(r) !== 0) return r;
            break clear;
        }
        if (dy === 0) {
            if (dx > 0) {
                r = isVisibilityCellLit(world, visBuffer, packedCenter, int16(dx - 1), dy_, rad);
                if (int16(r) !== 0) return r;
                break clear;
            }
            r = isVisibilityCellLit(world, visBuffer, packedCenter, int16(dx + 1), dy_, rad);
            if (int16(r) !== 0) return r;
            break clear;
        }
        if (x87Eq(abs(fromInt32(dy)), abs(fromInt32(dx)))) {
            // ---- diagonal ----
            if (dx < 0 && dy < 0) {
                r = isVisibilityCellLit(world, visBuffer, packedCenter, int16(dx + 1), int16(dy + 1), rad);
                if (int16(r) !== 0) return r;
                break clear;
            }
            if (dx > 0 && dy > 0) {
                r = isVisibilityCellLit(world, visBuffer, packedCenter, int16(dx - 1), int16(dy - 1), rad);
                if (int16(r) !== 0) return r;
                break clear;
            }
            if (dx > 0 && dy < 0) {
                r = isVisibilityCellLit(world, visBuffer, packedCenter, int16(dx - 1), int16(dy + 1), rad);
                if (int16(r) !== 0) return r;
                break clear;
            }
            if (dx >= 0 || dy <= 0) {
                // Divergence: the original returns the x87 status word of the compare above, 0x4000 (C3: equal); only
                // its low 16 bits are defined, and the port returns just those.
                return 0x4000;
            }
            r = isVisibilityCellLit(world, visBuffer, packedCenter, int16(dx + 1), int16(dy - 1), rad);
            if (int16(r) !== 0) return r;
            break clear;
        }
        if (x87Gt(abs(fromInt32(dy)), abs(fromInt32(dx)))) {
            if (dx > 0) {
                if (dy > 0) {
                    const yDec1 = int16(dy - 1);
                    r = isVisibilityCellLit(world, visBuffer, packedCenter, dx, yDec1, rad);
                    if (int16(r) !== 0) return r;
                    r = isVisibilityCellLit(world, visBuffer, packedCenter, int16(dx - 1), yDec1, rad);
                    if (int16(r) !== 0) return r;
                    break clear;
                }
                const yInc1 = int16(dy + 1);
                r = isVisibilityCellLit(world, visBuffer, packedCenter, dx_, yInc1, rad);
                if (int16(r) !== 0) return r;
                r = isVisibilityCellLit(world, visBuffer, packedCenter, int16(dx - 1), yInc1, rad);
                if (int16(r) !== 0) return r;
                break clear;
            }
            if (dy > 0) {
                const yDec2 = int16(dy - 1);
                r = isVisibilityCellLit(world, visBuffer, packedCenter, dx_, yDec2, rad);
                if (int16(r) !== 0) return r;
                r = isVisibilityCellLit(world, visBuffer, packedCenter, int16(dx + 1), yDec2, rad);
                if (int16(r) !== 0) return r;
                break clear;
            }
            const yInc2 = int16(dy + 1);
            r = isVisibilityCellLit(world, visBuffer, packedCenter, dx_, yInc2, rad);
            if (int16(r) !== 0) return r;
            r = isVisibilityCellLit(world, visBuffer, packedCenter, int16(dx + 1), yInc2, rad);
            if (int16(r) !== 0) return r;
            break clear;
        }
        const sw = fcomSW(abs(fromInt32(dx)), abs(fromInt32(dy)));
        if ((sw & 0x4100) !== 0) {                    // C3 or C0 set: |dx| <= |dy|
            // Divergence: the original returns the x87 status word; only its low 16 bits are defined, and the port
            // returns just those.
            return sw;
        }
        // ---- |dx| > |dy| ----
        if (dy > 0) {
            if (dx > 0) {
                const xDec1 = int16(dx - 1);
                r = isVisibilityCellLit(world, visBuffer, packedCenter, xDec1, int16(dy - 1), rad);
                if (int16(r) !== 0) return r;
                r = isVisibilityCellLit(world, visBuffer, packedCenter, xDec1, dy_, rad);
                if (int16(r) === 0) break clear;
                return r;
            }
            const xInc1 = int16(dx + 1);
            r = isVisibilityCellLit(world, visBuffer, packedCenter, xInc1, int16(dy - 1), rad);
            if (int16(r) !== 0) return r;
            r = isVisibilityCellLit(world, visBuffer, packedCenter, xInc1, dy_, rad);
            if (int16(r) !== 0) return r;
            break clear;
        }
        if (dx > 0) {
            const xDec2 = int16(dx - 1);
            r = isVisibilityCellLit(world, visBuffer, packedCenter, xDec2, int16(dy + 1), rad);
            if (int16(r) !== 0) return r;
            r = isVisibilityCellLit(world, visBuffer, packedCenter, xDec2, dy_, rad);
            if (int16(r) !== 0) return r;
            break clear;
        }
        const xInc2 = int16(dx + 1);
        r = isVisibilityCellLit(world, visBuffer, packedCenter, xInc2, int16(dy + 1), rad);
        if (int16(r) !== 0) return r;
        r = isVisibilityCellLit(world, visBuffer, packedCenter, xInc2, dy_, rad);
        if (int16(r) !== 0) return r;
    }
    let idx = Math.imul(dy + rad, rowStride);
    idx = (idx + dx) | 0;
    visBuffer[(idx + rad) | 0] = 0;
    // Divergence: the original returns a pointer into the buffer; no caller reads it, and the port returns the byte
    // offset from the buffer start instead.
    return idx;
}

// Original: sub_447660 at 0x447660
// Walks the square rings 2..r. Returns (2r+1)^2 when r < 2, else the last occludeVisibilityCell result (no
// caller reads it).
/** Fills a (2r+1)^2 visibility buffer, then clears occluded cells ring by ring outward. */
function computeVisibilityByRings(world: CWorld, visBuffer: Uint8Array, packedCenter: number, radius: number) {
    const r = int16(radius);
    const side = int16(2 * r + 1);
    let ring = 0;
    let result = side * side;
    if (result > ring) {
        const cellCount = result;
        do {
            visBuffer[ring] = 1;
            ring = int16(ring + 1);
        } while (ring < cellCount);
    }
    ring = 2;
    if (r < ring) {
        return result;
    }
    let minOff = int16(0xfffe);
    do {
        let dy = minOff;
        if (dy <= ring) {
            do {
                occludeVisibilityCell(world, visBuffer, packedCenter, minOff, dy, r);
                result = occludeVisibilityCell(world, visBuffer, packedCenter, ring, dy, r);
                dy = int16(dy + 1);
            } while (dy <= ring);
        }
        let dx = minOff;
        if (dx <= ring) {
            do {
                occludeVisibilityCell(world, visBuffer, packedCenter, dx, minOff, r);
                result = occludeVisibilityCell(world, visBuffer, packedCenter, dx, ring, r);
                dx = int16(dx + 1);
            } while (dx <= ring);
        }
        minOff = int16(minOff - 1);
        ring = int16(ring + 1);
    } while (ring <= r);
    return result;
}

// Original: sub_447870 at 0x447870
// The shape routines work on the scratch grid G.visibilityShapeGrid (uint8[31*31]); any other radius uses
// computeVisibilityByRings.
/** Computes the visibility mask around a cell, using precomputed shapes for radius 3/4/8/9. */
export function computeVisibilityArea(world: CWorld, visBuffer: Uint8Array, packedCenter: number, radius: number) {
    const r = int16(radius);
    if (r === 8 || r === 4 || r === 3 || r === 9) {
        computeVisibilityShape(world, G.visibilityShapeGrid, packedCenter, r);
        spreadVisibility(visBuffer, G.visibilityShapeGrid, r);
        return;                                       // (the original returns a value nobody reads)
    }
    return computeVisibilityByRings(world, visBuffer, packedCenter, r);
}

// Original: sub_4565be at 0x4565be (radius 3), sub_456f8c at 0x456f8c (radius 4), sub_448640 at 0x448640 (radius 8), sub_44e2ec at 0x44e2ec (radius 9)
// Fills the (2r+1)x(2r+1) grid around packedCenter, cell (dx, dy) at index (dy + r) * (2r + 1) + dx + r: 1 where
// dx*dx + dy*dy < r*r and the cell is on the map and see-through, else 0. (The original has one fully unrolled
// function per radius, probing the cells in its own order; the probes have no side effects.)
// Every other radius takes the ring path, whose disc test is sqrt(dx^2 + dy^2) <= r on the x87 (isVisibilityCellLit):
// the two paths draw different discs, as in the original (a precomputed shape leaves out the cells at distance r).
/** Visibility shape of see-through cells within radius r (3, 4, 8 or 9) around the centre. */
function computeVisibilityShape(world: CWorld, grid: Uint8Array, packedCenter: number, radius: number) {
    const size = 2 * radius + 1;
    for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
            let seeThrough = 0;
            if (dx * dx + dy * dy < radius * radius) {
                const cell = pack16(uint16(packedCenter) + dx, highUint16(packedCenter) + dy);
                if (world.isCellInMapBounds(cell) !== 0 && (world.getObjectById(world.getCellObjectId(cell)) as CStaticObject).isSeeThrough() !== 0) {
                    seeThrough = 1;
                }
            }
            grid[(dy + radius) * size + dx + radius] = seeThrough;
        }
    }
}
