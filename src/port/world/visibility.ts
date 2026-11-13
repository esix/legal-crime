// Fog of war: spreading visibility from a unit over the cells around it.
// <imports>
// </imports>

// Original: sub_456d98 at 0x456d98 (radius 3)
// Original: sub_457d79 at 0x457d79 (radius 4)
// Original: sub_44c237 at 0x44c237 (radius 8)
// Original: sub_453bf1 at 0x453bf1 (radius 9)
/**
 * Spreads visibility from the centre through see-through cells within radius r (3, 4, 8 or 9).
 *
 * visGrid is the (2r+1)x(2r+1) grid (cell (dx, dy) at index (dy + r) * (2r + 1) + dx + r), filled ring by ring outward.
 * The 3x3 centre is visible. A cell inside the disc dx*dx + dy*dy < r*r takes visGrid & probeGrid (bitwise) of its
 * neighbours one step closer to the centre, ORed: the straight neighbour along the longer axis plus the diagonal one,
 * or only the diagonal one on a diagonal. Cells outside the disc get 0. probeGrid is the shape grid of
 * computeVisibilityShape. (The original has one fully unrolled function per radius; each reads only cells it has
 * already written.)
 */
export function spreadVisibility(visGrid: Uint8Array, probeGrid: Uint8Array, radius: number): void {
    const size = 2 * radius + 1;
    const at = (dx: number, dy: number) => (dy + radius) * size + dx + radius;
    const reach = (dx: number, dy: number) => visGrid[at(dx, dy)] & probeGrid[at(dx, dy)];
    for (let ring = 0; ring <= radius; ring++) {
        for (let dy = -ring; dy <= ring; dy++) {
            for (let dx = -ring; dx <= ring; dx++) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) {
                    continue;
                }
                let visible: number;
                if (ring <= 1) {
                    visible = 1;
                } else if (dx * dx + dy * dy >= radius * radius) {
                    visible = 0;
                } else {
                    const sx = Math.sign(dx), sy = Math.sign(dy);
                    if (Math.abs(dx) > Math.abs(dy)) {
                        visible = reach(dx - sx, dy) | (dy !== 0 ? reach(dx - sx, dy - sy) : 0);
                    } else if (Math.abs(dy) > Math.abs(dx)) {
                        visible = reach(dx, dy - sy) | (dx !== 0 ? reach(dx - sx, dy - sy) : 0);
                    } else {
                        visible = reach(dx - sx, dy - sy);
                    }
                }
                visGrid[at(dx, dy)] = visible;
            }
        }
    }
}
