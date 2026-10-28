// CCharacter's periodic scan: the vision mask and map reveal, the search for the nearest target, and what the
// unit does about it (attack, order an attack, or step off a crowded cell).
// <imports>
import { highInt16, int16, pack16, ugt, uint16 } from "../../runtime/mem.ts";
import { fromDouble, toFloat32, x87Le, x87Lt } from "../../runtime/x87.ts";
import { ACTION_STATE, CUnitOrderCommand, DIRECTION_DX, DIRECTION_DY, FACTORY_EVENT, ORDER_ACTION, ORDER_MODE } from "../classes.ts";
import { FACTORY_ID, KIND, LIST_OP, RELATION, STRUCTURE_KIND, UNIT_TYPE } from "../ids.ts";
import { randomBelow } from "../random.ts";
// </imports>
import type { CCharacter, CMapObject, CMobileObject, CStaticObject } from "../classes.ts";

// Initial "nearest so far" distance of the target searches (float32). TODO(r13): move to ids.ts (P2's FAR_DISTANCE).
const FAR_DISTANCE = 10000;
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
  const orderTgt = character.orderTarget;
  if (orderTgt) {
    if (!orderTgt.isAlive()) {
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
  let cellX = ((centerX - radius) << 16) >> 16;
  if (maxX < cellX) {
    return found;
  }
  do {
    // outer loop (column x)
    const centerY = highInt16(character.mobileCellPos);
    const maxY = centerY + radius;
    let cellY = ((centerY - radius) << 16) >> 16;
    if (!(maxY < cellY)) {
      const maskStride = 2 * radius + 1;
      do {
        // inner loop (row y)
        scanCell: {
          // only the low 16 bits are used
          const maskX = ((cellX - character.mobileCellPos + radius) << 16) >> 16;
          const maskY = ((cellY - highInt16(character.mobileCellPos) + radius) << 16) >> 16;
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
            let reveal2 = character.world.getLocalPlayer() === character.owner;
            if (!reveal2) {
              reveal2 = !!character.isInformant();
            }
            if (reveal2) {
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
          // A unit counts as a target if it is an enemy or ownerless, or, for an ownerless scanner, if it
          // has an owner.
          isTarget: {
            if (character.owner !== 0) {
              const unitOwner = unit.getOwner();
              if (character.owner.getRelation(unitOwner) === RELATION.ENEMY) {
                break isTarget;
              }
              if (!unit.getOwner()) {
                break isTarget;
              }
            }
            if (character.owner !== 0) {
              break scanCell;
            }
            if (!unit.getOwner()) {
              break scanCell;
            }
          }
          const unitDist = character.getDistanceTo(unit);
          if (unit.isUnderAttack()) {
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
        cellY = ((cellY + 1) << 16) >> 16;
      } while ((highInt16(character.mobileCellPos) + radius) >= cellY);
    }
    cellX = ((cellX + 1) << 16) >> 16;
  } while ((int16(character.mobileCellPos) + radius) >= cellX);
  return found;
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
  let match = (command.getFactoryId() & 0xff) === FACTORY_ID.UNIT_ORDER;
  if (!match) {
    match = ((character.currentCommand as CUnitOrderCommand).getFactoryId() & 0xff) === FACTORY_ID.EXTORT;
  }
  if (!match) {
    match = ((character.currentCommand as CUnitOrderCommand).getFactoryId() & 0xff) === FACTORY_ID.PATROL;
  }
  if (!match) {
    match = ((character.currentCommand as CUnitOrderCommand).getFactoryId() & 0xff) === FACTORY_ID.STEAL;
  }
  if (!match) {
    return false;
  }
  character.attackTickCount = 0;
  const actionMode = (character.currentCommand as CUnitOrderCommand).getActionMode();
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
      character.isAutoTargeting = 0;
      character.orderMode = character.getDefaultOrderMode() | 0;
      (character.currentCommand as CUnitOrderCommand).cancelCommand();
      character.attack(character.orderTarget as CMapObject);
      return true;
    }
    case ORDER_ACTION.MOVE_ENGAGE: {
      if (!nearestUnit) {
        return true;
      }
      if (!character.isTargetInRange(nearestUnit)) {
        return true;
      }
      character.isAutoTargeting = 1;
      character.orderMode = character.getDefaultOrderMode() | 0;
      (character.currentCommand as CUnitOrderCommand).cancelCommand();
      character.attack(nearestUnit);
      return true;
    }
    case ORDER_ACTION.ATTACK: {
      attackOrderTarget: {
        const orderTgt1 = character.orderTarget;
        if (orderTgt1) {
          if (orderTgt1.isMobileObject()) {
            if (character.isTargetInRange(character.orderTarget)) {
              break attackOrderTarget;
            }
          }
        }
        if (nearestUnit) {
          if (character.isTargetInRange(nearestUnit)) {
            character.isAutoTargeting = 1;
            character.orderMode = ORDER_MODE.PURSUE;
            (character.currentCommand as CUnitOrderCommand).cancelCommand();
            character.attack(nearestUnit);
            return true;
          }
        }
        const orderTgt2 = character.orderTarget;
        if (!orderTgt2) {
          return true;
        }
        if (!orderTgt2.getOwner()) {
          return true;
        }
        if (!character.isTargetInRange(character.orderTarget)) {
          return true;
        }
      }
      character.isAutoTargeting = 1;
      character.orderMode = ORDER_MODE.PURSUE;
      (character.currentCommand as CUnitOrderCommand).cancelCommand();
      character.attack(character.orderTarget as CMapObject);
      return true;
    }
    case ORDER_ACTION.FRENZY: {
      if (nearestUnit) {
        if (character.isTargetInRange(nearestUnit)) {
          character.isAutoTargeting = 1;
          character.orderMode = ORDER_MODE.FRENZY;
          (character.currentCommand as CUnitOrderCommand).cancelCommand();
          character.attack(nearestUnit);
          return true;
        }
        character.isAutoTargeting = 1;
        character.orderMode = ORDER_MODE.FRENZY;
        (character.currentCommand as CUnitOrderCommand).cancelCommand();
        issueAttackOrder(character, nearestUnit);
        return true;
      }
      if (nearestCellObj === 0) {
        return true;
      }
      if (character.isTargetInRange(nearestCellObj)) {
        character.isAutoTargeting = 1;
        character.orderMode = ORDER_MODE.FRENZY;
        (character.currentCommand as CUnitOrderCommand).cancelCommand();
        character.attack(nearestCellObj);
        return true;
      }
      character.isAutoTargeting = 1;
      character.orderMode = ORDER_MODE.FRENZY;
      (character.currentCommand as CUnitOrderCommand).cancelCommand();
      issueAttackOrder(character, nearestCellObj);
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
  const orderTgt3 = character.orderTarget;
  if (orderTgt3) {
    if (character.isTargetInRange(orderTgt3)) {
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
  const orderTgt4 = character.orderTarget;
  if (orderTgt4) {
    if (orderTgt4.getOwner()) {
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
  let i = 0;
  let dir = 0;                                 // direction index, set in the loop
  let found = false;
  // First pass: a neighbouring road cell free of idle units.
  do {
    const cellX = int16(character.mobileCellPos);
    dir = ((i + startDir) % 4) | 0;
    const k = (dir << 16) >> 16;
    // k is always a DIRECTION 0..3: both i and startDir are 0..3.
    const newX = ((cellX + DIRECTION_DX[k]) << 16) >> 16;
    const cellY = highInt16(character.mobileCellPos);
    const newY = ((cellY + DIRECTION_DY[k]) << 16) >> 16;
    const newPos = pack16(newX, newY);
    if (character.world.isCellInMapBounds(newPos) !== 0) {
      const objId = character.world.getCellObjectId(newPos);
      const neighbor = character.world.getObjectById(objId) as CStaticObject;
      if (neighbor.getStructureKind() === STRUCTURE_KIND.ROAD) {
        if (isCellFreeOfIdleUnits(character, neighbor) !== 0) {
          found = true;
          break;
        }
      }
    }
    i = (i + 1) & 0xffff;
  } while (i < 4);
  if (!found) {
    // Second pass: any neighbouring road cell.
    i = 0;
    do {
      const cellX = int16(character.mobileCellPos);
      dir = ((i + startDir) % 4) | 0;
      const k = (dir << 16) >> 16;
      const newX = ((cellX + DIRECTION_DX[k]) << 16) >> 16;
      const cellY = highInt16(character.mobileCellPos);
      const newY = ((cellY + DIRECTION_DY[k]) << 16) >> 16;
      const newPos = pack16(newX, newY);
      if (character.world.isCellInMapBounds(newPos) !== 0) {
        const objId = character.world.getCellObjectId(newPos);
        const neighbor = character.world.getObjectById(objId) as CStaticObject;
        if (neighbor.getStructureKind() === STRUCTURE_KIND.ROAD) {
          found = true;
          break;
        }
      }
      i = (i + 1) & 0xffff;
    } while (i < 4);
    if (!found) {
      return;
    }
  }
  character.stepInDirection(dir, 0);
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
