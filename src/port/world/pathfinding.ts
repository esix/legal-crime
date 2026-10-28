// CWorld's path search for moving units: whether a cell can be entered, the next step toward the goal (with
// sidesteps), and the detour waypoint around an obstacle.
// <imports>
import { highInt16, int16, int8, pack16, uint16 } from "../../runtime/mem.ts";
import { fromDouble, toFloat32, x87Eq, x87Lt } from "../../runtime/x87.ts";
import { addGameTime, getMinutesPerHour, roundUpToNextPeriod } from "../gameTime.ts";
import { FACTORY_ID, KIND } from "../ids.ts";
import { isUnsignedLess, pointToLineDistance, stepCellInDirection } from "../math.ts";
import { randomBelow } from "../random.ts";
// </imports>
import type { CMobileObject, CMovementCommand, CStaticObject, CUnitOrderCommand, CWorld } from "../classes.ts";

// Original: sub_427be3 at 0x427be3
/** Returns 1 if the cell is in bounds and its grid object lets mover enter, else 0. */
function canObjectEnterCell(world: CWorld, mover: CMobileObject, packedCell: number) {
    if (world.isCellInMapBounds(packedCell) !== 0) {
        const objectId = world.getCellObjectId(packedCell);
        const cellObj = world.getObjectById(objectId) as CStaticObject;
        if (cellObj.canBeEnteredBy(mover) !== 0) {
            return 1;
        }
    }
    return 0;
}

// Original: sub_427c58 at 0x427c58
/** Returns whether mover can enter the cell one step from its position in direction. */
function canObjectStepInDirection(world: CWorld, mover: CMobileObject, direction: number) {
    const pos = mover.getPosition();
    const nextCell = stepCellInDirection(pos, direction);
    return canObjectEnterCell(world, mover, nextCell);
}

// Original: sub_427cc0 at 0x427cc0
/** Classifies a path cell: 0 blocked, 1..5 occupancy classes, 6 when the cell is the goal. */
function classifyPathCellForMover(world: CWorld, mover: CMobileObject, packedCell: number, packedGoal: number) {
    if (world.isCellInMapBounds(packedCell) === 0) {
        return 0;
    }
    const objectId = world.getCellObjectId(packedCell);
    const cellObj = world.getObjectById(objectId) as CStaticObject;
    if (int16(packedCell) === int16(packedGoal) && highInt16(packedCell) === highInt16(packedGoal)) {
        return 6;
    }
    if (canObjectEnterCell(world, mover, packedCell) === 0) {
        return 0;
    }
    const occupantCount = uint16(cellObj.countLiveOccupants());
    if (occupantCount === 0) {
        if (cellObj.getKind() === KIND.ROAD) {
            return 5;
        }
        return 4;
    }
    if (occupantCount !== 1) {
        return 1;
    }
    const occupant = cellObj.getFirstOccupant() as CMobileObject;   // occupantCount is 1
    const command = occupant.getCurrentCommand();
    if (!command) {
        return 2;
    }
    if ((command.getFactoryId() & 0xff) === FACTORY_ID.UNIT_ORDER) {
        const nextPeriod = roundUpToNextPeriod(world.getGameTimeValue());
        const interval = getMinutesPerHour() >>> 0;
        const deadline = addGameTime((command as CUnitOrderCommand).getTimestamp(), interval) >>> 0;
        if (isUnsignedLess(deadline, nextPeriod) !== 0) {
            return 4;
        }
    }
    return 3;
}

// Original: sub_427df6 at 0x427df6
// Returns the first perpendicular direction whose step is passable and whose further step in the original
// direction is valid, else 5.
/** Tries both perpendicular directions (random order) to get around; returns one, or 5 if none. */
function findSidestepDirection(world: CWorld, mover: CMobileObject, packedCell: number, packedGoal: number, direction: number) {
    const dir = int16(direction);
    let turn = randomBelow(2);
    turn = (turn + turn) | 0;
    turn = (turn + 1) | 0;
    const sideDir = ((dir + int16(turn)) % 4) | 0;     // signed remainder; | 0 avoids -0
    const sideCell = stepCellInDirection(packedCell, sideDir);
    const sideClass = classifyPathCellForMover(world, mover, sideCell, packedGoal);
    if (int16(sideClass) > 3) {
        const sideCell2 = stepCellInDirection(packedCell, sideDir);
        const sideNext = stepCellInDirection(sideCell2, dir);
        if (canObjectEnterCell(world, mover, sideNext) !== 0) {
            return sideDir;
        }
    }
    const altDir = (((dir + int16(turn)) + 2) % 4) | 0; // signed remainder; | 0 avoids -0
    const altCell = stepCellInDirection(packedCell, altDir);
    const altClass = classifyPathCellForMover(world, mover, altCell, packedGoal);
    if (int16(altClass) > 3) {
        const altCell2 = stepCellInDirection(packedCell, altDir);
        const altNext = stepCellInDirection(altCell2, dir);
        if (canObjectEnterCell(world, mover, altNext) !== 0) {
            return altDir;
        }
    }
    return 5;
}

// Original: sub_427ef5 at 0x427ef5
// Some paths of the original return only a 16-bit value with stale upper bits; they are returned as the
// 16-bit value here.
/**
 * Picks the next step toward the goal: a DIRECTION 0..3, tie-broken by the route line; STEP_RESULT.AT_GOAL (4) at the
 * goal, or next to it when the goal cell cannot be entered; STEP_RESULT.BLOCKED (5) when no cell toward the goal can
 * be entered (DIRECTION and STEP_RESULT: CMobileObject.ts, CMovementCommand.ts).
 */
export function chooseStepDirectionTowardGoal(world: CWorld, mover: CMobileObject, packedCell: number, packedGoal: number, packedLineStart: number, packedLineEnd: number) {
    let dirCount = 0;                                          // 16-bit counter
    const w = new Int16Array(4);
    if (int16(packedCell) === int16(packedGoal) && highInt16(packedCell) === highInt16(packedGoal)) {
        return 4;
    }
    w[0] = 5;
    w[1] = 5;
    if (int16(packedCell) < int16(packedGoal)) {
        const i = dirCount; dirCount = (dirCount + 1) & 0xffff; w[int16(i)] = 2;
    }
    if (int16(packedCell) > int16(packedGoal)) {
        const i = dirCount; dirCount = (dirCount + 1) & 0xffff; w[int16(i)] = 0;
    }
    if (highInt16(packedCell) < highInt16(packedGoal)) {
        const i = dirCount; dirCount = (dirCount + 1) & 0xffff; w[int16(i)] = 1;
    }
    if (highInt16(packedCell) > highInt16(packedGoal)) {
        const i = dirCount; dirCount = (dirCount + 1) & 0xffff; w[int16(i)] = 3;
    }
    w[2] = 0;
    w[3] = 0;
    let j = 0;
    if (int16(dirCount) > 0) {
        do {
            // stepCellInDirection reads only the low word (the direction w[slot])
            const slot = int16(j);
            const nextCell = stepCellInDirection(packedCell, pack16(w[slot], w[slot + 1]));
            const cellClass = classifyPathCellForMover(world, mover, nextCell, packedGoal);
            w[2 + slot] = cellClass;
            j = (j + 1) & 0xffff;
        } while (int16(j) < int16(dirCount));
    }
    if (w[2] < w[3]) {
        const savedClass = w[2];
        const savedDir = w[0];
        w[2] = w[3];
        w[0] = w[1];
        w[3] = savedClass;
        w[1] = savedDir;
    }
    if (w[2] === 6) {
        if (canObjectStepInDirection(world, mover, pack16(w[0], w[1])) !== 0) {
            return w[0];
        }
        return 4;
    }
    if (w[2] === 0) {
        return 5;
    }
    if (w[2] !== w[3]) {
        if (w[3] === 0 && w[2] < 4) {
            // As in the original, no sidestep is tried in every third turn (sync phase divisible by 3).
            const phaseMod = int8(world.getSyncPhase()) % 3;
            if (phaseMod !== 0) {
                const sidestep = findSidestepDirection(world, mover, packedCell, packedGoal, pack16(w[0], w[1]));
                if (int16(sidestep) !== 5) {
                    return sidestep;
                }
            }
        }
        return w[0];
    }
    const pos = mover.getPosition();
    const cellA = stepCellInDirection(pos, pack16(w[0], w[1]));
    const cellB = stepCellInDirection(pos, pack16(w[1], w[2]));
    const distA = toFloat32(pointToLineDistance(packedLineStart, packedLineEnd, cellA));
    const distBUnrounded = pointToLineDistance(packedLineStart, packedLineEnd, cellB);
    const distB = toFloat32(distBUnrounded);
    // compares the rounded first distance with the unrounded second result
    if (x87Eq(fromDouble(distA), distBUnrounded)) {
        const pick = randomBelow(2);                 // 0 or 1
        return w[int16(pick)];
    }
    if (x87Lt(fromDouble(distA), fromDouble(distB))) {
        return w[0];
    }
    return w[1];
}

// Original: sub_428244 at 0x428244
// historyOwner is the CMovementCommand whose position history is checked, or 0.
// Up to four probes walk out from startPos, one per direction (0..3, as stepCellInDirection) that has a
// neighbouring direction leading toward the goal. Each round, every probe that has not stopped steps one cell;
// from an enterable cell it tries a sidestep in each neighbouring direction that leads toward the goal, and the
// first enterable sidestep cell the mover has not visited is the waypoint. A probe stops on a blocked cell, or
// when a sidestep it found was already visited. There are as many rounds as the map is wide.
// (The original keeps the three arrays in one stack area, stores the waypoint through a pointer and returns 1,
// or 0 when there is none.)
/** Searches a detour step around an obstacle from start toward goal: the waypoint, or null. */
export function findDetourWaypoint(world: CWorld, actor: CMobileObject, startPos: number, goalPos: number, historyOwner: CMovementCommand | 0): number | null {
    const towardGoal = [0, 0, 0, 0];                      // per direction: it leads toward the goal
    const stopped = [0, 0, 0, 0];                         // per probe
    const probe = new Int32Array(4).fill(startPos | 0);   // per probe: its packed cell
    if (highInt16(startPos) < highInt16(goalPos)) {
        towardGoal[1] = 1;
    }
    if (highInt16(startPos) > highInt16(goalPos)) {
        towardGoal[3] = 1;
    }
    if (int16(startPos) < int16(goalPos)) {
        towardGoal[2] = 1;
    }
    if (int16(startPos) > int16(goalPos)) {
        towardGoal[0] = 1;
    }
    const notVisited = (cell: number) => historyOwner === 0 || (historyOwner.countPositionInHistory(cell) & 0xffff) === 0;
    for (let radius = 0; radius < int16(world.getMapWidth()); radius++) {
        for (let dir = 0; dir < 4; dir++) {
            if (stopped[dir] !== 0) {
                continue;
            }
            const sideA = (dir + 1) % 4;
            const sideB = (dir + 3) % 4;
            if (towardGoal[sideA] === 0 && towardGoal[sideB] === 0) {
                continue;
            }
            const next = stepCellInDirection(probe[dir], dir);
            probe[dir] = next;
            if (canObjectEnterCell(world, actor, next) === 0) {
                stopped[dir] = 1;
                continue;
            }
            if (towardGoal[sideA] !== 0) {
                const cell = stepCellInDirection(probe[dir], sideA);
                if (canObjectEnterCell(world, actor, cell) !== 0) {
                    if (notVisited(cell)) {
                        return cell;
                    }
                    stopped[dir] = 1;
                }
            }
            if (towardGoal[sideB] === 0) {
                continue;
            }
            const cell = stepCellInDirection(probe[dir], sideB);
            if (canObjectEnterCell(world, actor, cell) === 0) {
                continue;
            }
            if (notVisited(cell)) {
                return cell;
            }
            stopped[dir] = 1;
        }
    }
    return null;
}
