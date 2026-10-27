// CCharacter's periodic scan: the vision mask and map reveal, the search for the nearest target, and what the
// unit does about it (attack, order an attack, or step off a crowded cell).
// <imports>
import { highInt16, int16, pack16, rd16s, ugt, uint16, wr32 } from "../../runtime/mem.ts";
import { fromDouble, toFloat32, x87Le, x87Lt } from "../../runtime/x87.ts";
import { ACTION_STATE, CMobileObject, CUnitOrderCommand, ORDER_ACTION, ORDER_MODE, randomBelow } from "../classes.ts";
import { FACTORY_ID, KIND, LIST_OP, RELATION, STRUCTURE_KIND, UNIT_TYPE } from "../ids.ts";
// </imports>
import type { CCharacter, CMapObject, CStaticObject } from "../classes.ts";

// Initial "nearest so far" distance of the target searches (float32).
const FAR_DISTANCE = 10000;
// Distance up to which a unit in ORDER_MODE.DEFAULT (and a terrorist against a cadillac) attacks (float32).
const CLOSE_ATTACK_DISTANCE = 5;

// Direction table copied onto the stack (4 dwords; as int16: dy = 0, 1, 0, -1, then dx = -1, 0, 1, 0).
const DIR_TABLE_DWORDS = [0x10000, 0xffff0000, 0xffff, 0x1];

// Original: sub_42aa86 at 0x42aa86..0x42b3bd
// Periodic vision and target scan: rebuilds the vision mask when the unit moved, reveals what it sees, and
// picks the nearest enemy to act on. The return value differs per exit path, as in the original.
export function scanSurroundings(character: CCharacter) {
  let nearestEnemy: CCharacter | 0 = 0;       // nearest enemy unit not under attack
  let nearestFighter: CCharacter | 0 = 0;     // nearest enemy unit under attack
  let nearestCellObj: CStaticObject | 0 = 0;  // nearest cell object of an enemy owner
  let host = character.getHostObject();
  if (host.getKind() === KIND.CHARACTER) {
    // riding in a car: take the car's position
    host = character.getHostObject();
    character.mobileCellPos = host.getPosition() | 0;
  } else {
    host = character.getHostObject();
    const kind = host.getKind();
    if (kind === KIND.COP) {
      return kind;
    }
  }
  if (character.isExposed()) {
    character.markSeen();
    if (character.getHostObject()) {
      host = character.getHostObject();
      host.markSeen();
    }
  }
  // vision rebuild when position or radius changed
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
  let enemyDist = FAR_DISTANCE;
  let fighterDist = FAR_DISTANCE;
  let cellObjDist = FAR_DISTANCE;
  // The original keeps the radius in a dword with garbage upper bits; every use keeps only the low 16 bits.
  const radius = int16(character.getVisionRadius());
  const centerX = int16(character.mobileCellPos);
  const maxX = centerX + radius;
  let cellX = ((centerX - radius) << 16) >> 16;
  if (!(maxX < cellX)) {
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
                  nearestCellObj = cellObj;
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
            if (!unit.isVisibleTo(character)) {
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
              if (x87Lt(fromDouble(unitDist), fromDouble(fighterDist))) {
                nearestFighter = unit;
                fighterDist = unitDist;
              }
            } else {
              if (x87Lt(fromDouble(unitDist), fromDouble(enemyDist))) {
                nearestEnemy = unit;
                enemyDist = unitDist;
              }
            }
          }
          cellY = ((cellY + 1) << 16) >> 16;
        } while ((highInt16(character.mobileCellPos) + radius) >= cellY);
      }
      cellX = ((cellX + 1) << 16) >> 16;
    } while ((int16(character.mobileCellPos) + radius) >= cellX);
  }
  let nearestUnit: CCharacter | 0;
  if (x87Lt(fromDouble(enemyDist), fromDouble(fighterDist))) {
    nearestUnit = nearestEnemy;
  } else {
    nearestUnit = nearestFighter;
  }
  if (!character.isAlive()) {
    return 0;
  }
  const orderTgt = character.orderTarget;
  if (orderTgt) {
    if (!orderTgt.isAlive()) {
      character.orderTarget = 0;
    }
  }
  const command = character.currentCommand;
  commandSteering: {
    if (!command) {
      break commandSteering;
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
      break commandSteering;
    }
    character.attackTickCount = 0;
    const actionMode = (character.currentCommand as CUnitOrderCommand).getActionMode();
    if (ugt(actionMode, 4)) {
      break commandSteering;
    }
    switch (actionMode) {
      case ORDER_ACTION.MOVE: {
        const defaultMode = character.getDefaultOrderMode();
        character.orderMode = defaultMode | 0;
        return defaultMode;
      }
      case ORDER_ACTION.ATTACK_TARGET: {
        // (isTargetInRange is 0 for a 0 target, so orderTarget is set wherever it is attacked below.)
        if (!character.isTargetInRange(character.orderTarget)) {
          return 0;
        }
        character.isAutoTargeting = 0;
        character.orderMode = character.getDefaultOrderMode() | 0;
        (character.currentCommand as CUnitOrderCommand).cancelCommand();
        return character.attack(character.orderTarget as CMapObject);
      }
      case ORDER_ACTION.MOVE_ENGAGE: {
        if (!nearestUnit) {
          return actionMode;                 // MOVE_ENGAGE, the getActionMode result
        }
        if (!character.isTargetInRange(nearestUnit)) {
          return 0;
        }
        character.isAutoTargeting = 1;
        character.orderMode = character.getDefaultOrderMode() | 0;
        (character.currentCommand as CUnitOrderCommand).cancelCommand();
        return character.attack(nearestUnit);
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
              return character.attack(nearestUnit);
            }
          }
          const orderTgt2 = character.orderTarget;
          if (!orderTgt2) {
            return 0;
          }
          if (!orderTgt2.getOwner()) {
            return 0;
          }
          if (!character.isTargetInRange(character.orderTarget)) {
            return 0;
          }
        }
        character.isAutoTargeting = 1;
        character.orderMode = ORDER_MODE.PURSUE;
        (character.currentCommand as CUnitOrderCommand).cancelCommand();
        return character.attack(character.orderTarget as CMapObject);
      }
      case ORDER_ACTION.FRENZY: {
        if (nearestUnit) {
          if (character.isTargetInRange(nearestUnit)) {
            character.isAutoTargeting = 1;
            character.orderMode = ORDER_MODE.FRENZY;
            (character.currentCommand as CUnitOrderCommand).cancelCommand();
            return character.attack(nearestUnit);
          }
          character.isAutoTargeting = 1;
          character.orderMode = ORDER_MODE.FRENZY;
          (character.currentCommand as CUnitOrderCommand).cancelCommand();
          return issueAttackOrder(character, nearestUnit);
        }
        if (nearestCellObj === 0) {
          return actionMode;                 // FRENZY, the getActionMode result
        }
        if (character.isTargetInRange(nearestCellObj)) {
          character.isAutoTargeting = 1;
          character.orderMode = ORDER_MODE.FRENZY;
          (character.currentCommand as CUnitOrderCommand).cancelCommand();
          return character.attack(nearestCellObj);
        }
        character.isAutoTargeting = 1;
        character.orderMode = ORDER_MODE.FRENZY;
        (character.currentCommand as CUnitOrderCommand).cancelCommand();
        return issueAttackOrder(character, nearestCellObj);
      }
    }
  }
  const orderTgt3 = character.orderTarget;
  if (orderTgt3) {
    if (character.isTargetInRange(orderTgt3)) {
      if (character.isAutoTargeting === 0 || (character.orderTarget as CMapObject).isMobileObject()) {
        return character.attack(character.orderTarget as CMapObject);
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
        return character.attack(nearestUnit);
      }
    }
  }
  const orderTgt4 = character.orderTarget;
  if (orderTgt4) {
    if (orderTgt4.getOwner()) {
      if (character.isTargetInRange(character.orderTarget)) {
        return character.attack(character.orderTarget as CMapObject);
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
    return issueAttackOrder(character, nearestUnit);
  }
  if (nearestFighter !== 0 && character.orderMode === ORDER_MODE.DEFAULT) {
    return issueAttackOrder(character, nearestFighter);
  }
  const result = moveOffCrowdedCell(character);
  character.actionState = ACTION_STATE.STANDING;
  return result;
}

// Original: sub_42a8e1 at 0x42a8e1
/** If target in range, schedules a CUnitOrderCommand ORDER_ACTION.ATTACK order on it. */
function issueAttackOrder(character: CCharacter, target: CMapObject) {
  const hostKind = character.getHostObject().getKind();
  if (hostKind === KIND.CHARACTER) {
    return hostKind;
  }
  const hostKind2 = character.getHostObject().getKind();
  if (hostKind2 === KIND.COP) {
    return hostKind2;
  }
  const maxDamage = character.getMaxDamage(target);
  if (uint16(maxDamage) === 0) {
    return maxDamage;
  }
  let command;
  if (target.isMobileObject()) {
    command = new CUnitOrderCommand();
    command = command.initUnitOrderCommand(character.world, (target as CMobileObject).getHostObject(), character, ORDER_ACTION.ATTACK);
  } else {
    command = new CUnitOrderCommand().initUnitOrderCommand(character.world, target, character, ORDER_ACTION.ATTACK);
  }
  const when = character.world.getGameTimeValue() >>> 0;
  return character.world.scheduleEvent(command, 1, when);
}

// Original: sub_42b500 at 0x42b500
// Tries the 4 neighbouring cells starting at a random direction: first a road cell free of idle units,
// then any road cell. The return value differs per path, as in the original.
/** If idle in a cell shared with idle units, step to a free adjacent cell. */
function moveOffCrowdedCell(character: CCharacter) {
  let result: any = character;
  if (character.currentCommand !== 0) {
    return result;
  }
  const host = character.hostObject as CMapObject | 0;
  if (host === 0) {
    return result;
  }
  result = host.getKind();
  if (result === KIND.CHARACTER) {
    return result;
  }
  result = isCellFreeOfIdleUnits(character, character.hostObject as CStaticObject);   // not KIND.CHARACTER: a static object
  if (result !== 0) {
    return result;
  }
  const roll = randomBelow(4);
  const startDir = int16(roll);
  // Direction table copied onto the stack. As int16: [0..3] = dy = (0, 1, 0, -1), [4..7] = dx = (-1, 0, 1, 0).
  const dirTable = new Uint8Array(16);
  wr32(dirTable, 0, DIR_TABLE_DWORDS[0]);
  wr32(dirTable, 4, DIR_TABLE_DWORDS[1]);
  wr32(dirTable, 8, DIR_TABLE_DWORDS[2]);
  wr32(dirTable, 12, DIR_TABLE_DWORDS[3]);
  let i = 0;
  let dir = 0;                                 // direction index, set in the loop
  let found = false;
  // First pass: a neighbouring road cell free of idle units.
  do {
    const cellX = int16(character.mobileCellPos);
    dir = ((i + startDir) % 4) | 0;
    const k = (dir << 16) >> 16;
    // k is always 0..3: both i and startDir are 0..3.
    const newX = ((cellX + rd16s(dirTable, 8 + 2 * k)) << 16) >> 16;
    const cellY = highInt16(character.mobileCellPos);
    const newY = ((cellY + rd16s(dirTable, 2 * k)) << 16) >> 16;
    const newPos = pack16(newX, newY);
    result = character.world.isCellInMapBounds(newPos);
    if (result !== 0) {
      const objId = character.world.getCellObjectId(newPos);
      const neighbor = character.world.getObjectById(objId) as CStaticObject;
      result = neighbor.getStructureKind();
      if (result === STRUCTURE_KIND.ROAD) {
        result = isCellFreeOfIdleUnits(character, neighbor);
        if (result !== 0) {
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
      const newX = ((cellX + rd16s(dirTable, 8 + 2 * k)) << 16) >> 16;
      const cellY = highInt16(character.mobileCellPos);
      const newY = ((cellY + rd16s(dirTable, 2 * k)) << 16) >> 16;
      const newPos = pack16(newX, newY);
      result = character.world.isCellInMapBounds(newPos);
      if (result !== 0) {
        const objId = character.world.getCellObjectId(newPos);
        const neighbor = character.world.getObjectById(objId) as CStaticObject;
        result = neighbor.getStructureKind();
        if (result === STRUCTURE_KIND.ROAD) {
          found = true;
          break;
        }
      }
      i = (i + 1) & 0xffff;
    } while (i < 4);
    if (!found) {
      return result;
    }
  }
  return character.stepInDirection(dir, 0);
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
