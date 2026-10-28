// CCharacter's periodic scan: the vision mask and map reveal, the search for the nearest target, and what the
// unit does about it (attack, order an attack, or step off a crowded cell).
// <imports>
import { highInt16, int16, pack16, ugt, uint16 } from "../../runtime/mem.ts";
import { fromDouble, toFloat32, x87Le, x87Lt } from "../../runtime/x87.ts";
import { ACTION_STATE, CUnitOrderCommand, DIRECTION_DX, DIRECTION_DY, FACTORY_EVENT, ORDER_ACTION, ORDER_MODE } from "../classes.ts";
import { FACTORY_ID, FAR_DISTANCE, KIND, LIST_OP, RELATION, STRUCTURE_KIND, UNIT_TYPE } from "../ids.ts";
import { randomBelow } from "../random.ts";
// </imports>
import type { CCharacter, CMapObject, CMobileObject, CStaticObject } from "../classes.ts";

// Distance up to which a unit in ORDER_MODE.DEFAULT (and a terrorist against a cadillac) attacks (float32).
const CLOSE_ATTACK_DISTANCE = 5;

// moveOffCrowdedCell steps by DIRECTION_DX / DIRECTION_DY, as stepInDirection moves. (The original copies them onto
// the stack as four dwords holding the int16 values dy[0..3], dx[0..3].)

/** What the scan found: the nearest enemy unit not in combat, the nearest one in combat, the nearest enemy cell. */
interface ScanTargets {
  nearestEnemy: CCharacter | 0;               // nearest enemy unit not under attack
  nearestFighter: CCharacter | 0;             // nearest enemy unit under attack
  nearestCellObj: CStaticObject | 0;          // nearest cell object of an enemy owner
  enemyDist: number;                          // float32 distances; FAR_DISTANCE when none was found
  fighterDist: number;
}

// Original: sub_42aa86 at 0x42aa86..0x42b3bd
// Periodic vision and target scan: rebuilds the vision mask when the unit moved, reveals what it sees, and
// picks the nearest enemy to act on: as its current order directs, or on its own initiative. (The original returns a
// different value on each exit path; no caller reads it.)
export function scanSurroundings(character: CCharacter): void {
  if (!followHost(character)) {
    return;
  }
  if (character.isExposed()) {
    character.markSeen();
    if (character.getHostObject()) {
      const host = character.getHostObject();
      host.markSeen();
    }
  }
  updateVisionMask(character);
  const targets = findTargets(character);
  let nearestUnit: CCharacter | 0;
  if (x87Lt(fromDouble(targets.enemyDist), fromDouble(targets.fighterDist))) {
    nearestUnit = targets.nearestEnemy;
  } else {
    nearestUnit = targets.nearestFighter;
  }
  if (!character.isAlive()) {
    return;
  }
  const orderTarget = character.orderTarget;
  if (orderTarget) {
    if (!orderTarget.isAlive()) {
      character.orderTarget = 0;
    }
  }
  if (steerByCurrentCommand(character, nearestUnit, targets.nearestCellObj)) {
    return;
  }
  actOnOwnInitiative(character, nearestUnit, targets.nearestFighter);
}

// Part of scanSurroundings in the original.
/** Riding in a car, the unit takes the car's position; a unit held by a cop does not scan (returns false). */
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

// Part of scanSurroundings in the original.
/** Recomputes the vision mask when the unit's cell or vision radius changed. */
function updateVisionMask(character: CCharacter) {
  let rebuild = character.visionCenterX !== int16(character.mobileCellPos);
  if (!rebuild) {
    rebuild = character.visionCenterY !== highInt16(character.mobileCellPos);
  }
  if (!rebuild) {
    rebuild = int16(character.getVisionRadius()) !== character.visionMaskRadius;
  }
  if (rebuild) {
    const visRadius = character.getVisionRadius();
    character.world.computeVisibilityArea(character.visionMask, character.mobileCellPos, visRadius);
    character.visionCenterX = int16(character.mobileCellPos);
    character.visionCenterY = highInt16(character.mobileCellPos);
    character.visionMaskRadius = int16(character.getVisionRadius());
  }
}

// Part of scanSurroundings in the original.
/**
 * Walks the cells of the vision square: reveals what the unit sees (for the local player, or for an informant) and
 * finds the nearest enemy cell object and the nearest enemy units in and out of combat.
 */
function findTargets(character: CCharacter): ScanTargets {
  const found: ScanTargets = { nearestEnemy: 0, nearestFighter: 0, nearestCellObj: 0, enemyDist: FAR_DISTANCE, fighterDist: FAR_DISTANCE };
  let cellObjDist = FAR_DISTANCE;
  // The original keeps the radius in a dword with garbage upper bits; every use keeps only the low 16 bits.
  const radius = int16(character.getVisionRadius());
  const centerX = int16(character.mobileCellPos);
  const maxX = centerX + radius;
  let cellX = int16(centerX - radius);
  if (maxX < cellX) {
    return found;
  }
  do {
    // outer loop (column x)
    const centerY = highInt16(character.mobileCellPos);
    const maxY = centerY + radius;
    let cellY = int16(centerY - radius);
    if (!(maxY < cellY)) {
      const maskStride = 2 * radius + 1;
      do {
        // inner loop (row y)
        scanCell: {
          // only the low 16 bits are used
          const maskX = int16(cellX - character.mobileCellPos + radius);
          const maskY = int16(cellY - highInt16(character.mobileCellPos) + radius);
          // In bounds: the mask holds (2R+1)^2 bytes for the maximum vision radius R, and the current
          // radius never exceeds R.
          if (character.visionMask[((maskY * maskStride) + maskX)] === 0) {
            break scanCell;
          }
          if (!character.world.isCellInMapBounds(pack16(cellX, cellY))) {
            break scanCell;
          }
          const objId = character.world.getCellObjectId(pack16(cellX, cellY));
          // the cell grid holds static objects
          const cellObj = character.world.getObjectById(objId) as CStaticObject;
          let reveal = character.world.getLocalPlayer() === character.owner;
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
              const distanceX87 = fromDouble(distance);
              const dist = toFloat32(distanceX87);
              if (x87Lt(distanceX87, fromDouble(cellObjDist))) {
                found.nearestCellObj = cellObj;
                cellObjDist = dist;
              }
            }
          }
          // mobile standing in the cell object
          const unit = cellObj.getFirstOccupant();
          if (unit) {
            let revealUnit = character.world.getLocalPlayer() === character.owner;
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
            if (x87Lt(fromDouble(unitDist), fromDouble(found.fighterDist))) {
              found.nearestFighter = unit as CCharacter;
              found.fighterDist = unitDist;
            }
          } else {
            if (x87Lt(fromDouble(unitDist), fromDouble(found.enemyDist))) {
              found.nearestEnemy = unit as CCharacter;
              found.enemyDist = unitDist;
            }
          }
        }
        cellY = int16(cellY + 1);
      } while ((highInt16(character.mobileCellPos) + radius) >= cellY);
    }
    cellX = int16(cellX + 1);
  } while ((int16(character.mobileCellPos) + radius) >= cellX);
  return found;
}

// Part of findTargets in the original.
/**
 * A unit counts as a target if it is an enemy or ownerless, or, for an ownerless scanner, if it has an owner. (The
 * calls are made in the original's order: getOwner, getRelation, getOwner.)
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
 * Part of steerByCurrentCommand in the original, which repeats it for every engagement: sets the targeting flags
 * (mode null: getDefaultOrderMode(), called after the isAutoTargeting store), cancels the current command, then
 * attacks the target or, with viaOrder, orders an attack on it (issueAttackOrder). ORDER_TARGET reads
 * character.orderTarget after the cancel, as the original does.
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

// Part of scanSurroundings in the original.
/**
 * A unit following a unit order, extort, patrol or steal command acts as the order's action mode (ORDER_ACTION)
 * directs: it may attack (cancelling the command) or order an attack. Returns true when that ends the scan; false
 * when the unit has no such command or a mode outside 0..4, and acts on its own initiative instead.
 */
function steerByCurrentCommand(character: CCharacter, nearestUnit: CCharacter | 0, nearestCellObj: CStaticObject | 0): boolean {
  const command = character.currentCommand;
  if (!command) {
    return false;
  }
  // Only unit order, extort, patrol and steal commands (factory ids compared as bytes) steer the attack.
  // (The original reads currentCommand again for each test; nothing changes it before the cancel.)
  let match = (command.getFactoryId() & 0xff) === FACTORY_ID.UNIT_ORDER;
  if (!match) {
    match = (command.getFactoryId() & 0xff) === FACTORY_ID.EXTORT;
  }
  if (!match) {
    match = (command.getFactoryId() & 0xff) === FACTORY_ID.PATROL;
  }
  if (!match) {
    match = (command.getFactoryId() & 0xff) === FACTORY_ID.STEAL;
  }
  if (!match) {
    return false;
  }
  character.attackTickCount = 0;
  const actionMode = (command as CUnitOrderCommand).getActionMode();
  if (ugt(actionMode, 4)) {
    return false;
  }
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
        if (mobileTarget) {
          if (mobileTarget.isMobileObject()) {
            if (character.isTargetInRange(character.orderTarget)) {
              break attackOrderTarget;
            }
          }
        }
        if (nearestUnit) {
          if (character.isTargetInRange(nearestUnit)) {
            engage(character, 1, ORDER_MODE.PURSUE, nearestUnit, false);
            return true;
          }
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
  }
  return false;                                // not reached: every mode 0..4 has a case
}

// Part of scanSurroundings in the original.
/**
 * Without a steering command: attacks the order target or the nearest enemy unit in range, orders an attack on a
 * nearer enemy (per orderMode), or else steps off a crowded cell and stands.
 */
function actOnOwnInitiative(character: CCharacter, nearestUnit: CCharacter | 0, nearestFighter: CCharacter | 0) {
  const orderTarget = character.orderTarget;
  if (orderTarget) {
    if (character.isTargetInRange(orderTarget)) {
      if (character.isAutoTargeting === 0 || (character.orderTarget as CMapObject).isMobileObject()) {
        character.attack(character.orderTarget as CMapObject);
        return;
      }
    }
    if (character.getUnitType() === UNIT_TYPE.SNIPER) {
      character.orderTarget = 0;
      character.attackTickCount = 0;
    }
  }
  if (nearestUnit) {
    if (character.isTargetInRange(nearestUnit)) {
      if (character.orderMode !== ORDER_MODE.PASSIVE) {
        character.attack(nearestUnit);
        return;
      }
    }
  }
  const ownedTarget = character.orderTarget;
  if (ownedTarget) {
    if (ownedTarget.getOwner()) {
      if (character.isTargetInRange(character.orderTarget)) {
        character.attack(character.orderTarget as CMapObject);
        return;
      }
    }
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
      if (x87Le(fromDouble(distance), fromDouble(CLOSE_ATTACK_DISTANCE))) {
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
      if (!x87Le(fromDouble(distance), fromDouble(CLOSE_ATTACK_DISTANCE))) {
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
/** If target in range, schedules a CUnitOrderCommand ORDER_ACTION.ATTACK order on it. */
function issueAttackOrder(character: CCharacter, target: CMapObject) {
  if (character.getHostObject().getKind() === KIND.CHARACTER) {
    return;
  }
  if (character.getHostObject().getKind() === KIND.COP) {
    return;
  }
  if (uint16(character.getMaxDamage(target)) === 0) {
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
// Tries the 4 neighbouring cells starting at a random direction: first a road cell free of idle units,
// then any road cell. (The original returns a different value on each path; no caller reads it.)
/** If idle in a cell shared with idle units, step to a free adjacent cell. */
function moveOffCrowdedCell(character: CCharacter) {
  if (character.currentCommand !== 0) {
    return;
  }
  const host = character.hostObject as CMapObject | 0;
  if (host === 0) {
    return;
  }
  if (host.getKind() === KIND.CHARACTER) {
    return;
  }
  if (isCellFreeOfIdleUnits(character, character.hostObject as CStaticObject) !== 0) {   // not KIND.CHARACTER: a static object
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

// One pass of moveOffCrowdedCell (the original writes the loop twice): the first of the 4 neighbouring cells,
// starting at direction startDir (0..3), that is a road (and free of idle units, with requireFree); its DIRECTION,
// or -1.
function findNeighbourRoad(character: CCharacter, startDir: number, requireFree: boolean): number {
  for (let i = 0; i < 4; i++) {
    const cellX = int16(character.mobileCellPos);
    const dir = ((i + startDir) % 4) | 0;            // a DIRECTION 0..3: both i and startDir are 0..3
    const newX = int16(cellX + DIRECTION_DX[dir]);
    const cellY = highInt16(character.mobileCellPos);
    const newY = int16(cellY + DIRECTION_DY[dir]);
    const newPos = pack16(newX, newY);
    if (character.world.isCellInMapBounds(newPos) !== 0) {
      const objId = character.world.getCellObjectId(newPos);
      const neighbor = character.world.getObjectById(objId) as CStaticObject;
      if (neighbor.getStructureKind() === STRUCTURE_KIND.ROAD) {
        if (!requireFree || isCellFreeOfIdleUnits(character, neighbor) !== 0) {
          return dir;
        }
      }
    }
  }
  return -1;
}

// Original: sub_42b490 at 0x42b490
/** Returns 1 unless another live idle unit (no current command) stands in the cell. */
function isCellFreeOfIdleUnits(character: CCharacter, cell: CStaticObject) {
  let isFree = 1;
  const list = cell.getOccupantList();
  let unit = list.seek(LIST_OP.FIRST, 0);
  if (unit === 0) {
    return isFree;
  }
  do {
    if (unit !== character) {
      if (unit.getCurrentCommand() === 0) {
        if (unit.isAlive() !== 0) {
          isFree = 0;
        }
      }
    }
    unit = list.seek(LIST_OP.NEXT, 0);
  } while (unit !== 0);
  return isFree;
}
