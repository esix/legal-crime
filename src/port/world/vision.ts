// CWorld's line of sight: the visibility mask of the cells a unit or building sees around its cell, by
// precomputed shapes (radius 3, 4, 8, 9) or by ring-by-ring occlusion.
//
// A unit's vision radius, and what depends on it:
//   - UNIT_TYPES (gameData.ts) gives each type visionRadius (standing or fighting) and walkVisionRadius (walking).
//     CCharacter.getVisionRadius picks one by actionState and shrinks visionRadius during the death animation (never
//     below 1). Buildings use BUILDING_VISION_RADIUS (below). A cop (CCop, never created) does not use a radius or
//     a mask: its scanSurroundings walks the 25 x 25 cells around it itself.
//   - The unit's visionMask is allocated once, by the CCharacter constructor: (2R+1)^2 bytes for R =
//     getMaxVisionRadius(), the larger of the two type radii. The current radius must never exceed R.
//   - updateVisionMask (character/perception.ts) recomputes the mask with computeVisibilityArea below when the unit's
//     cell or its current radius changed, and keeps that radius in visionMaskRadius.
//   - findTargets (perception.ts) walks the square of the current radius and reads the mask with a row stride of
//     2 * radius + 1: what the unit reveals (fog of war) and what it can pick as a target.
//   - isTargetInRange (character/combat.ts) checks the target's mask cell against the bounds of R but indexes with the
//     stride of visionMaskRadius (its Original bug note), then compares the distance with UNIT_TYPES range.
//   - computeVisibilityArea takes radius 3, 4, 8 and 9 from precomputed shapes (computeVisibilityShape,
//     spreadVisibility) and every other radius from the ring path (computeVisibilityByRings). Both light the 3 x 3
//     centre unconditionally and then, ring by ring outward, a cell whose neighbour one step closer to the centre (the
//     same neighbours in both) is lit, on the map and see-through. The shape path also requires the cell to lie in
//     the disc dx^2 + dy^2 < r^2. The ring path tests a distance only for the neighbour (sqrt(dx^2 + dy^2) <= r,
//     isVisibilityCellLit), never for the cell itself, so it lights cells up to one step beyond radius r: on open
//     ground radius 6 lights 157 cells and radius 7 201 (the discs dx^2 + dy^2 <= r^2 hold 113 and 149), and (6, 3),
//     at distance 6.7, is lit at radius 6. The shipped types use 3, 6, 7, 8 and 9: radius 6 and 7 take the ring path,
//     and so do most radii a dying unit passes through.
// <imports>
import { G } from "../../runtime/globals.ts";
import { cbyte, int16 } from "../../runtime/mem.ts";
import { add, fromInt32, sqrt, x87Le } from "../../runtime/x87.ts";
import { pow } from "../crt.ts";
import { packPos, posX, posXu, posY, posYu } from "./pos.ts";
import { spreadVisibility } from "./visibility.ts";
import type { PackedPos } from "./pos.ts";
// </imports>
import type { CWorld } from "../classes.ts";

/**
 * The vision radius of the buildings: CHotelHQ.getVisionRadius and CBusinessBuilding.getVisionRadius. The local
 * player's HQ and buildings reveal the cells within it (CStaticObject.scanSurroundings), and a fortification looks for
 * targets there (CBusinessBuilding's findFortificationTarget). computeVisibilityArea takes it from a precomputed shape.
 *
 * Their scratch grids, G.staticObjectVisionGrid and G.businessVisionGrid, hold 31 x 31 cells, so the radius must stay
 * at or below 15: both scans index the grid with a row stride of 2 * radius + 1 and no bounds check (cbyte throws past
 * the 964-byte buffer).
 */
export const BUILDING_VISION_RADIUS = 4;

// Original: sub_4470d0 at 0x4470d0
/**
 * Returns 1 if buffer cell (dx,dy) is set, in bounds, see-through and within radius, else 0.
 *
 * The visibility buffer is (2r+1)^2 bytes; cell (dx, dy) is at (dy+r)*(2r+1) + dx + r.
 */
function isVisibilityCellLit(world: CWorld, visBuffer: Uint8Array, packedCenter: PackedPos, dx: number, dy: number, radius: number): 0 | 1 {
    const rad = int16(radius);
    let bufIdx = int16(dy);
    bufIdx = (bufIdx + rad) | 0;
    const rowStride = 2 * rad + 1;
    bufIdx = Math.imul(bufIdx, rowStride);
    bufIdx = (bufIdx + int16(dx)) | 0;
    if (cbyte(visBuffer, (bufIdx + rad) | 0) !== 1) {
        return 0;
    }
    const cellX = (posX(packedCenter) + dx) & 0xffff;
    const cellY = (posY(packedCenter) + dy) & 0xffff;
    const pos = packPos(cellX, cellY);
    if (!world.isCellInMapBounds(pos)) {
        return 0;
    }
    const cellObject = world.getStaticObjectAt(pos);
    if (!cellObject.isSeeThrough()) {
        return 0;
    }
    const dxSquared = pow(int16(cellX) - posX(packedCenter), 2.0);
    const dySquared = pow(int16(cellY) - posY(packedCenter), 2.0);
    const distance = sqrt(add(dySquared, dxSquared));
    if (!x87Le(distance, fromInt32(rad))) {       // farther than the radius, or unordered
        return 0;
    }
    return 1;
}

// Original: sub_4471d0 at 0x4471d0
/**
 * Clears buffer cell (dx,dy) unless a neighbour one step closer to the centre is visible.
 *
 * The neighbours one step closer to the centre are tested in the original's order; the first lit one ends the test.
 * The only caller passes int16 offsets.
 */
function occludeVisibilityCell(world: CWorld, visBuffer: Uint8Array, packedCenter: PackedPos, dxArg: number, dyArg: number, radius: number): void {
    const rad = int16(radius);
    const rowStride = int16(2 * rad + 1);
    const dx = int16(dxArg);
    const dy = int16(dyArg);
    const litAt = (x: number, y: number) => int16(isVisibilityCellLit(world, visBuffer, packedCenter, x, y, rad)) !== 0;
    if (dx === 0) {
        if (dy > 0) {
            if (litAt(dx, int16(dy - 1))) return;
        } else if (litAt(dx, int16(dy + 1))) {
            return;
        }
    } else if (dy === 0) {
        if (dx > 0) {
            if (litAt(int16(dx - 1), dy)) return;
        } else if (litAt(int16(dx + 1), dy)) {
            return;
        }
    } else if (Math.abs(dy) === Math.abs(dx)) {
        // ---- diagonal ----
        if (dx < 0 && dy < 0) {
            if (litAt(int16(dx + 1), int16(dy + 1))) return;
        } else if (dx > 0 && dy > 0) {
            if (litAt(int16(dx - 1), int16(dy - 1))) return;
        } else if (dx > 0 && dy < 0) {
            if (litAt(int16(dx - 1), int16(dy + 1))) return;
        } else {
            // dx < 0 && dy > 0, the only case left. (The original tests it again and has an exit for the other
            // cases, which cannot be reached.)
            if (litAt(int16(dx + 1), int16(dy - 1))) return;
        }
    } else if (Math.abs(dy) > Math.abs(dx)) {
        // ---- |dy| > |dx| ----
        if (dx > 0) {
            if (dy > 0) {
                const yDec1 = int16(dy - 1);
                if (litAt(dx, yDec1) || litAt(int16(dx - 1), yDec1)) return;
            } else {
                const yInc1 = int16(dy + 1);
                if (litAt(dx, yInc1) || litAt(int16(dx - 1), yInc1)) return;
            }
        } else if (dy > 0) {
            const yDec2 = int16(dy - 1);
            if (litAt(dx, yDec2) || litAt(int16(dx + 1), yDec2)) return;
        } else {
            const yInc2 = int16(dy + 1);
            if (litAt(dx, yInc2) || litAt(int16(dx + 1), yInc2)) return;
        }
    } else {
        // ---- |dx| > |dy| ---- (The original compares |dx| with |dy| once more here and has an exit for
        // |dx| <= |dy|, which cannot be reached.)
        if (dy > 0) {
            if (dx > 0) {
                const xDec1 = int16(dx - 1);
                if (litAt(xDec1, int16(dy - 1)) || litAt(xDec1, dy)) return;
            } else {
                const xInc1 = int16(dx + 1);
                if (litAt(xInc1, int16(dy - 1)) || litAt(xInc1, dy)) return;
            }
        } else if (dx > 0) {
            const xDec2 = int16(dx - 1);
            if (litAt(xDec2, int16(dy + 1)) || litAt(xDec2, dy)) return;
        } else {
            const xInc2 = int16(dx + 1);
            if (litAt(xInc2, int16(dy + 1)) || litAt(xInc2, dy)) return;
        }
    }
    let idx = Math.imul(dy + rad, rowStride);
    idx = (idx + dx) | 0;
    visBuffer[(idx + rad) | 0] = 0;
}

// Original: sub_447660 at 0x447660
/**
 * Fills a (2r+1)^2 visibility buffer, then clears occluded cells ring by ring outward.
 *
 * Walks the square rings 2..r.
 */
function computeVisibilityByRings(world: CWorld, visBuffer: Uint8Array, packedCenter: PackedPos, radius: number): void {
    const r = int16(radius);
    const side = int16(2 * r + 1);
    visBuffer.fill(1, 0, side * side);
    for (let ring = 2, minOff = -2; ring <= r; minOff--, ring++) {
        for (let dy = minOff; dy <= ring; dy++) {
            occludeVisibilityCell(world, visBuffer, packedCenter, minOff, dy, r);
            occludeVisibilityCell(world, visBuffer, packedCenter, ring, dy, r);
        }
        for (let dx = minOff; dx <= ring; dx++) {
            occludeVisibilityCell(world, visBuffer, packedCenter, dx, minOff, r);
            occludeVisibilityCell(world, visBuffer, packedCenter, dx, ring, r);
        }
    }
}

// Original: sub_447870 at 0x447870
/**
 * Computes the visibility mask around a cell, using precomputed shapes for radius 3/4/8/9.
 *
 * The shape routines work on the scratch grid G.visibilityShapeGrid (uint8[31*31]); any other radius uses
 * computeVisibilityByRings.
 */
export function computeVisibilityArea(world: CWorld, visBuffer: Uint8Array, packedCenter: PackedPos, radius: number): void {
    const r = int16(radius);
    if (r === 8 || r === 4 || r === 3 || r === 9) {
        computeVisibilityShape(world, G.visibilityShapeGrid, packedCenter, r);
        spreadVisibility(visBuffer, G.visibilityShapeGrid, r);
        return;
    }
    computeVisibilityByRings(world, visBuffer, packedCenter, r);
}

// Original: sub_4565be at 0x4565be (radius 3)
// Original: sub_456f8c at 0x456f8c (radius 4)
// Original: sub_448640 at 0x448640 (radius 8)
// Original: sub_44e2ec at 0x44e2ec (radius 9)
/**
 * Visibility shape of see-through cells within radius r (3, 4, 8 or 9) around the centre.
 *
 * Fills the (2r+1)x(2r+1) grid around packedCenter, cell (dx, dy) at index (dy + r) * (2r + 1) + dx + r: 1 where
 * dx*dx + dy*dy < r*r and the cell is on the map and see-through, else 0. (The original has one fully unrolled
 * function per radius, probing the cells in its own order; the probes have no side effects.)
 * Every other radius takes the ring path (computeVisibilityByRings), which tests the distance of the neighbour, not of
 * the cell, and so lights a larger area; the file header compares the two.
 */
function computeVisibilityShape(world: CWorld, grid: Uint8Array, packedCenter: PackedPos, radius: number) {
    const size = 2 * radius + 1;
    for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
            let seeThrough = 0;
            if (dx * dx + dy * dy < radius * radius) {
                const pos = packPos(posXu(packedCenter) + dx, posYu(packedCenter) + dy);
                if (world.isCellInMapBounds(pos) && world.getStaticObjectAt(pos).isSeeThrough()) {
                    seeThrough = 1;
                }
            }
            grid[(dy + radius) * size + dx + radius] = seeThrough;
        }
    }
}
