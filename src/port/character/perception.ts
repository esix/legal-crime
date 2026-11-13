// CCharacter's periodic scan: the vision mask and map reveal, the search for the nearest target, and what the
// unit does about it (attack, order an attack, or step off a crowded cell).
// <imports>
import { int16 } from "../../runtime/mem.ts";
import {
    ACTION_STATE, CUnitOrderCommand, DIRECTION_DX, DIRECTION_DY, FACTORY_EVENT, ORDER_ACTION, ORDER_MODE
} from "../classes.ts";
import { FACTORY_ID, FAR_DISTANCE, KIND, LIST_OP, RELATION, STRUCTURE_KIND, UNIT_TYPE } from "../ids.ts";
import { randomBelow } from "../random.ts";
import { packPos, posX, posY } from "../world/pos.ts";
// </imports>
import type { CCharacter, CMapObject, CMobileObject, CStaticObject } from "../classes.ts";

// Distance up to which a unit in ORDER_MODE.DEFAULT (and a terrorist against a cadillac) attacks (float32).
const CLOSE_ATTACK_DISTANCE = 5;

// moveOffCrowdedCell steps by DIRECTION_DX / DIRECTION_DY, as stepInDirection moves. (The original copies them onto
// the stack as four dwords holding the int16 values dy[0..3], dx[0..3].)

/**
 * What the scan found: the nearest target unit not in combat, the nearest one in combat, the nearest enemy cell.
 *
 * A target unit is a living, revealed character that isScanTarget accepts: for a scanner with an owner, an enemy or a
 * unit without an owner; for a scanner without one, a unit with an owner.
 *
 * In combat (isInCombat) means attacking or hit at most a game hour ago; a unit never hit counts as in combat until
 * game minute 50, because initCharacter sets lastHitTime to -10.
 */
interface ScanTargets {
    nearestEnemy: CCharacter | 0;               // nearest target unit not in combat (isInCombat 0)
    nearestFighter: CCharacter | 0;             // nearest target unit in combat: attacking or hit at most a game hour ago
    nearestCellObj: CStaticObject | 0;          // nearest cell object of an enemy owner
    enemyDist: number;                          // float32 distances; FAR_DISTANCE when none was found
    fighterDist: number;
}

// Original: sub_42aa86 at 0x42aa86..0x42b3bd
/**
 * Periodic vision and target scan: rebuilds the vision mask when the unit moved, reveals what it sees, and
 * picks the nearest enemy to act on: as its current order directs, or on its own initiative.
 */
export function scanSurroundings(character: CCharacter): void {
    if (!followHost(character)) {
        return;
    }
    if (character.isExposed()) {
        character.markSeen();
        const host = character.getHostObject();
        if (host) {
            host.markSeen();
        }
    }
    updateVisionMask(character);
    const targets = findTargets(character);
    let nearestUnit: CCharacter | 0;
    if (targets.enemyDist < targets.fighterDist) {
        nearestUnit = targets.nearestEnemy;
    } else {
        nearestUnit = targets.nearestFighter;
    }
    if (!character.isAlive()) {
        return;
    }
    const orderTarget = character.orderTarget;
    if (orderTarget && !orderTarget.isAlive()) {
        character.orderTarget = 0;
    }
    if (steerByCurrentCommand(character, nearestUnit, targets.nearestCellObj)) {
        return;
    }
    actOnOwnInitiative(character, nearestUnit, targets.nearestFighter);
}

/**
 * Riding in a car, the unit takes the car's position; a unit held by a cop does not scan (returns false).
 *
 * Split from: scanSurroundings (sub_42aa86).
 */
function followHost(character: CCharacter): boolean {
    let host = character.getHostObject();
    if (host.getKind() === KIND.CHARACTER) {
        // riding in a car: take the car's position
        host = character.getHostObject();
        character.mobileCellPos = host.getPosition() | 0;
        return true;
    }
    host = character.getHostObject();
    return host.getKind() !== KIND.COP;
}

/**
 * Recomputes the vision mask when the unit's cell or vision radius changed.
 *
 * Split from: scanSurroundings (sub_42aa86).
 */
function updateVisionMask(character: CCharacter) {
    let rebuild = character.visionCenterX !== posX(character.mobileCellPos);
    if (!rebuild) {
        rebuild = character.visionCenterY !== posY(character.mobileCellPos);
    }
    if (!rebuild) {
        rebuild = int16(character.getVisionRadius()) !== character.visionMaskRadius;
    }
    if (rebuild) {
        const visRadius = character.getVisionRadius();
        character.world.computeVisibilityArea(character.visionMask, character.mobileCellPos, visRadius);
        character.visionCenterX = posX(character.mobileCellPos);
        character.visionCenterY = posY(character.mobileCellPos);
        character.visionMaskRadius = int16(character.getVisionRadius());
    }
}

/**
 * Walks the cells of the vision square: reveals what the unit sees (for the local player, or for an informant) and
 * finds the nearest enemy cell object and the nearest target units in and out of combat.
 *
 * Split from: scanSurroundings (sub_42aa86).
 */
function findTargets(character: CCharacter): ScanTargets {
    const found: ScanTargets = { nearestEnemy: 0, nearestFighter: 0, nearestCellObj: 0, enemyDist: FAR_DISTANCE, fighterDist: FAR_DISTANCE };
    let cellObjDist = FAR_DISTANCE;
    // The original keeps the radius in a dword with garbage upper bits; every use keeps only the low 16 bits.
    const radius = int16(character.getVisionRadius());
    const centerX = posX(character.mobileCellPos);
    const maxX = centerX + radius;
    let cellX = int16(centerX - radius);
    if (maxX < cellX) {
        return found;
    }
    do {
        // outer loop (column x)
        const centerY = posY(character.mobileCellPos);
        const maxY = centerY + radius;
        let cellY = int16(centerY - radius);
        if (maxY >= cellY) {
            const maskStride = 2 * radius + 1;
            do {
                // inner loop (row y)
                scanCell: {
                    // only the low 16 bits are used
                    const maskX = int16(cellX - posX(character.mobileCellPos) + radius);
                    const maskY = int16(cellY - posY(character.mobileCellPos) + radius);
                    // In bounds: the mask holds (2R+1)^2 bytes for the maximum vision radius R, and the current
                    // radius never exceeds R.
                    if (character.visionMask[((maskY * maskStride) + maskX)] === 0) {
                        break scanCell;
                    }
                    if (!character.world.isCellInMapBounds(packPos(cellX, cellY))) {
                        break scanCell;
                    }
                    // the cell grid holds static objects
                    const cellObj = character.world.getStaticObjectAt(packPos(cellX, cellY));
                    let reveal = character.isOwnedByLocalPlayer();
                    if (!reveal) {
                        reveal = !!character.isInformant();
                    }
                    if (reveal) {
                        cellObj.markSeen();
                        cellObj.updateRelation();
                    }
                    if (character.owner !== 0) {
                        const objOwner = cellObj.getOwner();
                        if (character.owner.getRelation(objOwner) === RELATION.ENEMY) {
                            const distance = character.getDistanceTo(cellObj);
                            if (distance < cellObjDist) {
                                found.nearestCellObj = cellObj;
                                cellObjDist = distance;
                            }
                        }
                    }
                    // mobile standing in the cell object
                    const unit = cellObj.getFirstOccupant();
                    if (unit) {
                        let revealUnit = character.isOwnedByLocalPlayer();
                        if (!revealUnit) {
                            revealUnit = !!character.isInformant();
                        }
                        if (revealUnit) {
                            unit.markSeen();
                            unit.updateRelation();
                        }
                    }
                    if (!unit) {
                        break scanCell;
                    }
                    if (unit.getKind() !== KIND.CHARACTER) {
                        break scanCell;
                    }
                    if (!unit.isAlive()) {
                        break scanCell;
                    }
                    if (!(unit as CCharacter).isRevealed()) {
                        break scanCell;
                    }
                    if (!isScanTarget(character, unit)) {
                        break scanCell;
                    }
                    const unitDist = character.getDistanceTo(unit);
                    if (unit.isInCombat()) {
                        if (unitDist < found.fighterDist) {
                            found.nearestFighter = unit as CCharacter;
                            found.fighterDist = unitDist;
                        }
                    } else {
                        if (unitDist < found.enemyDist) {
                            found.nearestEnemy = unit as CCharacter;
                            found.enemyDist = unitDist;
                        }
                    }
                }
                cellY = int16(cellY + 1);
            } while ((posY(character.mobileCellPos) + radius) >= cellY);
        }
        cellX = int16(cellX + 1);
    } while ((posX(character.mobileCellPos) + radius) >= cellX);
    return found;
}

/**
 * A unit counts as a target if it is an enemy or ownerless, or, for an ownerless scanner, if it has an owner. (The
 * calls are made in the original's order: getOwner, getRelation, getOwner.)
 *
 * Split from: scanSurroundings (sub_42aa86), by way of findTargets.
 */
function isScanTarget(character: CCharacter, unit: CMapObject): boolean {
    if (character.owner !== 0) {
        const unitOwner = unit.getOwner();
        if (character.owner.getRelation(unitOwner) === RELATION.ENEMY) {
            return true;
        }
        if (!unit.getOwner()) {
            return true;
        }
    }
    if (character.owner !== 0) {
        return false;
    }
    if (!unit.getOwner()) {
        return false;
    }
    return true;
}

// engage's target that stands for the unit's order target, read after the command is cancelled.
const ORDER_TARGET = null;

/**
 * Sets the targeting flags (mode null: getDefaultOrderMode(), called after the isAutoTargeting store), cancels the
 * current command, then attacks the target or, with viaOrder, orders an attack on it (issueAttackOrder).
 *
 * ORDER_TARGET reads character.orderTarget after the cancel, as the original does.
 *
 * Split from: scanSurroundings (sub_42aa86), by way of steerByCurrentCommand, which repeats it for every engagement.
 */
function engage(character: CCharacter, autoTargeting: number, mode: number | null, target: CMapObject | typeof ORDER_TARGET, viaOrder: boolean) {
    character.isAutoTargeting = autoTargeting;
    character.orderMode = mode === null ? character.getDefaultOrderMode() | 0 : mode;
    (character.currentCommand as CUnitOrderCommand).cancelCommand();
    const victim = target === ORDER_TARGET ? character.orderTarget as CMapObject : target;
    if (viaOrder) {
        issueAttackOrder(character, victim);
    } else {
        character.attack(victim);
    }
}

/**
 * A unit following a unit order, extort, patrol or steal command acts as the order's action mode (ORDER_ACTION)
 * directs: it may attack (cancelling the command) or order an attack. Returns true when that ends the scan; false
 * when the unit has no such command or a mode outside 0..4, and acts on its own initiative instead.
 *
 * Split from: scanSurroundings (sub_42aa86).
 */
function steerByCurrentCommand(character: CCharacter, nearestUnit: CCharacter | 0, nearestCellObj: CStaticObject | 0): boolean {
    const command = character.currentCommand;
    if (command === 0) {
        return false;
    }
    // Only unit order, extort, patrol and steal commands (factory ids compared as bytes) steer the attack.
    // (The original reads currentCommand again for each test; nothing changes it before the cancel.)
    let match = command.getFactoryId() === FACTORY_ID.UNIT_ORDER;
    if (!match) {
        match = command.getFactoryId() === FACTORY_ID.EXTORT;
    }
    if (!match) {
        match = command.getFactoryId() === FACTORY_ID.PATROL;
    }
    if (!match) {
        match = command.getFactoryId() === FACTORY_ID.STEAL;
    }
    if (!match) {
        return false;
    }
    character.attackTickCount = 0;
    const actionMode = (command as CUnitOrderCommand).getActionMode();
    switch (actionMode) {
        case ORDER_ACTION.MOVE: {
            const defaultMode = character.getDefaultOrderMode();
            character.orderMode = defaultMode | 0;
            return true;
        }
        case ORDER_ACTION.ATTACK_TARGET: {
            // (isTargetInRange is 0 for a 0 target, so orderTarget is set wherever it is attacked below.)
            if (!character.isTargetInRange(character.orderTarget)) {
                return true;
            }
            engage(character, 0, null, ORDER_TARGET, false);
            return true;
        }
        case ORDER_ACTION.MOVE_ENGAGE: {
            if (!nearestUnit) {
                return true;
            }
            if (!character.isTargetInRange(nearestUnit)) {
                return true;
            }
            engage(character, 1, null, nearestUnit, false);
            return true;
        }
        case ORDER_ACTION.ATTACK: {
            attackOrderTarget: {
                const mobileTarget = character.orderTarget;
                if (mobileTarget && mobileTarget.isMobileObject() && character.isTargetInRange(character.orderTarget)) {
                    break attackOrderTarget;
                }
                if (nearestUnit && character.isTargetInRange(nearestUnit)) {
                    engage(character, 1, ORDER_MODE.PURSUE, nearestUnit, false);
                    return true;
                }
                const ownedTarget = character.orderTarget;
                if (!ownedTarget) {
                    return true;
                }
                if (!ownedTarget.getOwner()) {
                    return true;
                }
                if (!character.isTargetInRange(character.orderTarget)) {
                    return true;
                }
            }
            engage(character, 1, ORDER_MODE.PURSUE, ORDER_TARGET, false);
            return true;
        }
        case ORDER_ACTION.FRENZY: {
            if (nearestUnit) {
                if (character.isTargetInRange(nearestUnit)) {
                    engage(character, 1, ORDER_MODE.FRENZY, nearestUnit, false);
                    return true;
                }
                engage(character, 1, ORDER_MODE.FRENZY, nearestUnit, true);
                return true;
            }
            if (nearestCellObj === 0) {
                return true;
            }
            if (character.isTargetInRange(nearestCellObj)) {
                engage(character, 1, ORDER_MODE.FRENZY, nearestCellObj, false);
                return true;
            }
            engage(character, 1, ORDER_MODE.FRENZY, nearestCellObj, true);
            return true;
        }
        default:
            return false;
    }
}

/**
 * Without a steering command: attacks the order target or the nearest enemy unit in range, orders an attack on a
 * nearer enemy (per orderMode), or else steps off a crowded cell and stands.
 *
 * Split from: scanSurroundings (sub_42aa86).
 */
function actOnOwnInitiative(character: CCharacter, nearestUnit: CCharacter | 0, nearestFighter: CCharacter | 0) {
    const orderTarget = character.orderTarget;
    if (orderTarget) {
        if (character.isTargetInRange(orderTarget) &&
            (character.isAutoTargeting === 0 || (character.orderTarget as CMapObject).isMobileObject())) {
            character.attack(character.orderTarget as CMapObject);
            return;
        }
        if (character.getUnitType() === UNIT_TYPE.SNIPER) {
            character.orderTarget = 0;
            character.attackTickCount = 0;
        }
    }
    if (nearestUnit && character.isTargetInRange(nearestUnit) && character.orderMode !== ORDER_MODE.PASSIVE) {
        character.attack(nearestUnit);
        return;
    }
    const ownedTarget = character.orderTarget;
    if (ownedTarget && ownedTarget.getOwner() && character.isTargetInRange(character.orderTarget)) {
        character.attack(character.orderTarget as CMapObject);
        return;
    }
    character.attackTickCount = 0;
    orderAttackOnNearest: {
        if (!nearestUnit) {
            break orderAttackOnNearest;
        }
        const mode = character.orderMode;
        let shouldAttack = mode === ORDER_MODE.PURSUE;
        if (!shouldAttack) {
            shouldAttack = mode === ORDER_MODE.FRENZY;
        }
        if (!shouldAttack && mode === ORDER_MODE.DEFAULT) {
            const distance = character.getDistanceTo(nearestUnit);
            if (distance <= CLOSE_ATTACK_DISTANCE) {
                shouldAttack = true;
            }
        }
        if (!shouldAttack) {
            if (character.unitType !== UNIT_TYPE.TERRORIST) {
                break orderAttackOnNearest;
            }
            if (nearestUnit.getKind() !== KIND.CHARACTER) {
                break orderAttackOnNearest;
            }
            if (nearestUnit.getUnitType() !== UNIT_TYPE.CADILLAC) {
                break orderAttackOnNearest;
            }
            const distance = character.getDistanceTo(nearestUnit);
            if (distance > CLOSE_ATTACK_DISTANCE) {
                break orderAttackOnNearest;
            }
        }
        issueAttackOrder(character, nearestUnit);
        return;
    }
    if (nearestFighter !== 0 && character.orderMode === ORDER_MODE.DEFAULT) {
        issueAttackOrder(character, nearestFighter);
        return;
    }
    moveOffCrowdedCell(character);
    character.actionState = ACTION_STATE.STANDING;
}

// Original: sub_42a8e1 at 0x42a8e1
/**
 * Schedules a CUnitOrderCommand ORDER_ACTION.ATTACK on the target (on a mobile target's host) at the current game time.
 *
 * Nothing happens when the character's host is a car (KIND.CHARACTER) or a KIND.COP object, or when its maximum damage
 * against the target is 0. There is no range test.
 */
function issueAttackOrder(character: CCharacter, target: CMapObject) {
    if (character.getHostObject().getKind() === KIND.CHARACTER) {
        return;
    }
    if (character.getHostObject().getKind() === KIND.COP) {
        return;
    }
    if (character.getMaxDamage(target) === 0) {
        return;
    }
    let command;
    if (target.isMobileObject()) {
        command = new CUnitOrderCommand();
        command = command.initUnitOrderCommand(character.world, (target as CMobileObject).getHostObject(), character, ORDER_ACTION.ATTACK);
    } else {
        command = new CUnitOrderCommand().initUnitOrderCommand(character.world, target, character, ORDER_ACTION.ATTACK);
    }
    const when = character.world.getGameTimeValue() >>> 0;
    character.world.scheduleEvent(command, FACTORY_EVENT.EXECUTE, when);
}

// Original: sub_42b500 at 0x42b500
/**
 * If idle in a cell shared with idle units, step to a free adjacent cell.
 *
 * Tries the 4 neighbouring cells starting at a random direction: first a road cell free of idle units,
 * then any road cell.
 */
function moveOffCrowdedCell(character: CCharacter) {
    if (character.currentCommand !== 0) {
        return;
    }
    const host = character.hostObject;
    if (host.getKind() === KIND.CHARACTER) {
        return;
    }
    if (isCellFreeOfIdleUnits(character, character.hostObject as CStaticObject)) {   // not KIND.CHARACTER: a static object
        return;
    }
    const roll = randomBelow(4);
    const startDir = int16(roll);
    // First a neighbouring road cell free of idle units, then any neighbouring road cell.
    let dir = findNeighbourRoad(character, startDir, true);
    if (dir < 0) {
        dir = findNeighbourRoad(character, startDir, false);
        if (dir < 0) {
            return;
        }
    }
    character.stepInDirection(dir, 0);
}

/**
 * Returns the DIRECTION of the first of the 4 neighbouring cells, starting at direction startDir (0..3), that is a road
 * (and free of idle units, with requireFree), or -1.
 *
 * Split from: moveOffCrowdedCell (sub_42b500), one pass of its loop, which the original writes twice.
 */
function findNeighbourRoad(character: CCharacter, startDir: number, requireFree: boolean): number {
    for (let i = 0; i < 4; i++) {
        const cellX = posX(character.mobileCellPos);
        const dir = ((i + startDir) % 4) | 0;            // a DIRECTION 0..3: both i and startDir are 0..3
        const newX = int16(cellX + DIRECTION_DX[dir]);
        const cellY = posY(character.mobileCellPos);
        const newY = int16(cellY + DIRECTION_DY[dir]);
        const newPos = packPos(newX, newY);
        if (character.world.isCellInMapBounds(newPos)) {
            const neighbor = character.world.getStaticObjectAt(newPos);
            if (neighbor.getStructureKind() === STRUCTURE_KIND.ROAD &&
                (!requireFree || isCellFreeOfIdleUnits(character, neighbor))) {
                return dir;
            }
        }
    }
    return -1;
}

// Original: sub_42b490 at 0x42b490
/** Returns 1 unless another live idle unit (no current command) stands in the cell. */
function isCellFreeOfIdleUnits(character: CCharacter, cellObject: CStaticObject): 0 | 1 {
    let isFree: 0 | 1 = 1;
    const list = cellObject.getOccupantList();
    let unit = list.seek(LIST_OP.FIRST, 0);
    if (unit === 0) {
        return isFree;
    }
    while (unit !== 0) {
        if (unit !== character && unit.getCurrentCommand() === 0 && unit.isAlive()) {
            isFree = 0;
        }
        unit = list.seek(LIST_OP.NEXT, 0);
    }
    return isFree;
}
