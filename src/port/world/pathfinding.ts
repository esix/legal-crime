// CWorld's path search for moving units: whether a cell can be entered, the next step toward the goal (with
// sidesteps), and the detour waypoint around an obstacle.
// <imports>
import { highInt16, int16, int8, pack16, uint16 } from "../../runtime/mem.ts";
import { fromDouble, toFloat32, x87Eq, x87Lt } from "../../runtime/x87.ts";
import { DIRECTION, STEP_RESULT } from "../classes.ts";
import { addGameTime, getMinutesPerHour, roundUpToNextPeriod } from "../gameTime.ts";
import { FACTORY_ID, KIND } from "../ids.ts";
import { isUnsignedLess, pointToLineDistance, stepCellInDirection } from "../math.ts";
import { randomBelow } from "../random.ts";
// </imports>
import type { CMobileObject, CMovementCommand, CStaticObject, CUnitOrderCommand, CWorld } from "../classes.ts";

// Source of truth: classifyPathCellForMover's returns and its readers (findSidestepDirection,
// chooseStepDirectionTowardGoal).
/**
 * The classes of a path cell (classifyPathCellForMover). A class above OCCUPANT_BUSY (> 3) means the cell can be
 * stepped into now; the larger, the better.
 */
const PATH_CELL_CLASS = {
    /** Off the map, or the mover cannot enter it. */
    BLOCKED: 0,
    /** More than one live occupant. */
    CROWDED: 1,
    /** One live occupant without a command. */
    OCCUPANT_IDLE: 2,
    /** One live occupant with a command (a unit order no older than an hour). */
    OCCUPANT_BUSY: 3,
    /** No live occupant (and not a road), or one whose unit order is older than an hour, so it counts as free. */
    FREE: 4,
    /** An empty road. */
    FREE_ROAD: 5,
    /** The goal cell. */
    GOAL: 6,
} as const;
// "No direction": findSidestepDirection's result when no sidestep works, and an unused direction slot of
// chooseStepDirectionTowardGoal (stepCellInDirection leaves the cell unchanged for it). Equal to STEP_RESULT.BLOCKED.
const NO_DIRECTION = 5;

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
/** Classifies a path cell for the mover: a PATH_CELL_CLASS. */
function classifyPathCellForMover(world: CWorld, mover: CMobileObject, packedCell: number, packedGoal: number) {
    if (world.isCellInMapBounds(packedCell) === 0) {
        return PATH_CELL_CLASS.BLOCKED;
    }
    const objectId = world.getCellObjectId(packedCell);
    const cellObj = world.getObjectById(objectId) as CStaticObject;
    if (int16(packedCell) === int16(packedGoal) && highInt16(packedCell) === highInt16(packedGoal)) {
        return PATH_CELL_CLASS.GOAL;
    }
    if (canObjectEnterCell(world, mover, packedCell) === 0) {
        return PATH_CELL_CLASS.BLOCKED;
    }
    const occupantCount = uint16(cellObj.countLiveOccupants());
    if (occupantCount === 0) {
        if (cellObj.getKind() === KIND.ROAD) {
            return PATH_CELL_CLASS.FREE_ROAD;
        }
        return PATH_CELL_CLASS.FREE;
    }
    if (occupantCount !== 1) {
        return PATH_CELL_CLASS.CROWDED;
    }
    const occupant = cellObj.getFirstOccupant() as CMobileObject;   // occupantCount is 1
    const command = occupant.getCurrentCommand();
    if (!command) {
        return PATH_CELL_CLASS.OCCUPANT_IDLE;
    }
    if ((command.getFactoryId() & 0xff) === FACTORY_ID.UNIT_ORDER) {
        const nextPeriod = roundUpToNextPeriod(world.getGameTimeValue());
        const interval = getMinutesPerHour() >>> 0;
        const deadline = addGameTime((command as CUnitOrderCommand).getTimestamp(), interval) >>> 0;
        // an occupant whose order is older than an hour counts as free
        if (isUnsignedLess(deadline, nextPeriod) !== 0) {
            return PATH_CELL_CLASS.FREE;
        }
    }
    return PATH_CELL_CLASS.OCCUPANT_BUSY;
}

// Original: sub_427df6 at 0x427df6
// Returns the first perpendicular direction whose step is passable and whose further step in the original
// direction is valid, else NO_DIRECTION.
/** Tries both perpendicular directions (random order) to get around; returns one, or NO_DIRECTION if none. */
function findSidestepDirection(world: CWorld, mover: CMobileObject, packedCell: number, packedGoal: number, direction: number) {
    const dir = int16(direction);
    let turn = randomBelow(2);
    turn = (turn + turn) | 0;
    turn = (turn + 1) | 0;
    const sideDir = ((dir + int16(turn)) % 4) | 0;     // signed remainder; | 0 avoids -0
    const sideCell = stepCellInDirection(packedCell, sideDir);
    const sideClass = classifyPathCellForMover(world, mover, sideCell, packedGoal);
    if (int16(sideClass) > PATH_CELL_CLASS.OCCUPANT_BUSY) {
        const sideStepCell = stepCellInDirection(packedCell, sideDir);
        const sideNext = stepCellInDirection(sideStepCell, dir);
        if (canObjectEnterCell(world, mover, sideNext) !== 0) {
            return sideDir;
        }
    }
    const altDir = (((dir + int16(turn)) + 2) % 4) | 0; // signed remainder; | 0 avoids -0
    const altCell = stepCellInDirection(packedCell, altDir);
    const altClass = classifyPathCellForMover(world, mover, altCell, packedGoal);
    if (int16(altClass) > PATH_CELL_CLASS.OCCUPANT_BUSY) {
        const altStepCell = stepCellInDirection(packedCell, altDir);
        const altNext = stepCellInDirection(altStepCell, dir);
        if (canObjectEnterCell(world, mover, altNext) !== 0) {
            return altDir;
        }
    }
    return NO_DIRECTION;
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
    // The up to two directions toward the goal and the PATH_CELL_CLASS of the cell each leads to. (The original keeps
    // them in four int16 stack slots and passes a direction as the dword of two slots; only its low word is read.)
    let dirCount = 0;
    const dirs = [0, 0];
    const classes = [0, 0];
    if (int16(packedCell) === int16(packedGoal) && highInt16(packedCell) === highInt16(packedGoal)) {
        return STEP_RESULT.AT_GOAL;
    }
    dirs[0] = NO_DIRECTION;
    dirs[1] = NO_DIRECTION;
    if (int16(packedCell) < int16(packedGoal)) {
        dirs[dirCount++] = DIRECTION.X_PLUS;
    }
    if (int16(packedCell) > int16(packedGoal)) {
        dirs[dirCount++] = DIRECTION.X_MINUS;
    }
    if (highInt16(packedCell) < highInt16(packedGoal)) {
        dirs[dirCount++] = DIRECTION.Y_PLUS;
    }
    if (highInt16(packedCell) > highInt16(packedGoal)) {
        dirs[dirCount++] = DIRECTION.Y_MINUS;
    }
    classes[0] = PATH_CELL_CLASS.BLOCKED;
    classes[1] = PATH_CELL_CLASS.BLOCKED;
    for (let slot = 0; slot < dirCount; slot++) {
        const nextCell = stepCellInDirection(packedCell, dirs[slot]);
        classes[slot] = classifyPathCellForMover(world, mover, nextCell, packedGoal);
    }
    if (classes[0] < classes[1]) {
        const savedClass = classes[0];
        const savedDir = dirs[0];
        classes[0] = classes[1];
        dirs[0] = dirs[1];
        classes[1] = savedClass;
        dirs[1] = savedDir;
    }
    if (classes[0] === PATH_CELL_CLASS.GOAL) {
        if (canObjectStepInDirection(world, mover, dirs[0]) !== 0) {
            return dirs[0];
        }
        return STEP_RESULT.AT_GOAL;
    }
    if (classes[0] === PATH_CELL_CLASS.BLOCKED) {
        return STEP_RESULT.BLOCKED;
    }
    if (classes[0] !== classes[1]) {
        if (classes[1] === PATH_CELL_CLASS.BLOCKED && classes[0] < PATH_CELL_CLASS.FREE) {
            // As in the original, no sidestep is tried in every third turn (sync phase divisible by 3).
            const phaseMod = int8(world.getSyncPhase()) % 3;
            if (phaseMod !== 0) {
                const sidestep = findSidestepDirection(world, mover, packedCell, packedGoal, dirs[0]);
                if (int16(sidestep) !== NO_DIRECTION) {
                    return sidestep;
                }
            }
        }
        return dirs[0];
    }
    const pos = mover.getPosition();
    const cellA = stepCellInDirection(pos, dirs[0]);
    const cellB = stepCellInDirection(pos, dirs[1]);
    const distA = toFloat32(pointToLineDistance(packedLineStart, packedLineEnd, cellA));
    const distBUnrounded = pointToLineDistance(packedLineStart, packedLineEnd, cellB);
    const distB = toFloat32(distBUnrounded);
    // compares the rounded first distance with the unrounded second result
    if (x87Eq(fromDouble(distA), distBUnrounded)) {
        const pick = randomBelow(2);                 // 0 or 1
        return dirs[pick];
    }
    if (x87Lt(fromDouble(distA), fromDouble(distB))) {
        return dirs[0];
    }
    return dirs[1];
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
        towardGoal[DIRECTION.Y_PLUS] = 1;
    }
    if (highInt16(startPos) > highInt16(goalPos)) {
        towardGoal[DIRECTION.Y_MINUS] = 1;
    }
    if (int16(startPos) < int16(goalPos)) {
        towardGoal[DIRECTION.X_PLUS] = 1;
    }
    if (int16(startPos) > int16(goalPos)) {
        towardGoal[DIRECTION.X_MINUS] = 1;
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
