// CBusinessBuilding's capture rules: the chance that an extortion attempt captures the business (income
// curve, nearby units, hit points) and the alarm that unowned businesses raise.
// <imports>
import { G } from "../../runtime/globals.ts";
import { highInt16, idiv32, int16, pack16, ugt } from "../../runtime/mem.ts";
import { div, fromDouble, fromInt32, toFloat32, x87Lt } from "../../runtime/x87.ts";
import { playGameSound, postGameMessage } from "../app.ts";
import { CPoliceArrestCommand, FACTORY_EVENT } from "../classes.ts";
import { format } from "../crt.ts";
import { readTickCount } from "../gameTime.ts";
import { DISTRICT_CLASS, ILLEGAL_KIND, KIND, MESSAGE_KIND, UNIT_TYPE } from "../ids.ts";
import { randomBelow } from "../random.ts";
import { SOUND } from "../soundIds.ts";
import { TEXT_GROUP } from "../textGroups.ts";
// </imports>
import type { CBusinessBuilding, CCharacter, CCityBlock, CMobileObject, CStaticObject } from "../classes.ts";

// A failed capture still succeeds below this hit-point ratio (double).
const CAPTURE_HP_RATIO = 0.15;
// attemptCapture's changes to the capture chance (percent): a retry (attempt count above 0), an owned business, and an
// unowned business that has called the cops (at the alarm attempt and after it).
const CAPTURE_RETRY_PENALTY = 45;
const OWNED_CAPTURE_BONUS = 15;
const ALARM_CAPTURE_PENALTY = 100;
// computeCaptureChance counts the units within this many cells of the building (a 9x9 square).
const CAPTURE_SCAN_RADIUS = 4;
// Base capture chance by business income: piecewise linear over {income, chance} points (table at 0x47fcac).
const CAPTURE_CHANCE_CURVE = [{ income: 0, chance: 100 }, { income: 25000, chance: 90 }, { income: 100000, chance: 15 }, { income: 1000000, chance: 0 }, { income: 2147483647, chance: 0 }];

// Original: sub_422f50 at 0x422f50
// Base by district class (slum → 10, middle class → 5, else 0) plus a bonus by unit type; negative (as int16) → 0.
// (The original adds the bonus to the low word only; the upper half is 0 and the sum stays small, so a plain add
// gives the same int16.)
/** Attempt count (by district and unit type) at which a capture raises an alarm. */
function getAttemptsBeforeAlarm(building: CBusinessBuilding, unitType: number) {
  const blk = building.parentBlock as CCityBlock;
  const districtClass = blk.getDistrictClass();
  let attempts;
  if (districtClass === DISTRICT_CLASS.SLUM) {
    attempts = 10;
  } else if (districtClass === DISTRICT_CLASS.MIDDLE_CLASS) {
    attempts = 5;
  } else {
    attempts = 0;
  }
  if (!ugt(unitType, 9)) {
    switch (unitType) {
      case UNIT_TYPE.PISTOL_MAN: case UNIT_TYPE.SHOTGUN_MAN: attempts = attempts + 1; break;
      case UNIT_TYPE.THOMPSON_MAN: attempts = attempts + 3; break;
      case UNIT_TYPE.TERRORIST: case UNIT_TYPE.HITMAN: attempts = attempts + 5; break;
      case UNIT_TYPE.SNIPER: attempts = attempts + -2; break;
      default: break;                                        // unit types 0, 5, 6, 7
    }
  }
  let result = 0;
  if (int16(attempts) >= 0) {
    result = attempts;
  }
  return result;
}

// Original: sub_422fb4 at 0x422fb4
// attemptCount is read as 16 bits. Unowned businesses call the police after a number of attempts.
// Returns 1 (not capturable, or captured by the attacker) or 0.
export function attemptCapture(building: CBusinessBuilding, attacker: CCharacter, attemptCount: number) {
  let attempts = int16(attemptCount);
  if (attacker.getKind() !== KIND.CHARACTER) {
    return 1;
  }
  if (attacker.getOwner() === building.owner) {
    return 1;
  }
  let value = computeCaptureChance(building, attacker);
  if (attempts > 0) {
    value = (value - CAPTURE_RETRY_PENALTY) | 0;
  }
  if (building.owner !== 0) {
    value = (value + OWNED_CAPTURE_BONUS) | 0;
  }
  let chance = int16(value);
  const hp = building.getHitPoints();
  const hpX87 = fromInt32(hp);
  const maxHp = building.getMaxHitPoints();
  const hpRatio = toFloat32(div(hpX87, fromInt32(maxHp)));

  if (building.owner === 0) {
    const alarmAttempts = getAttemptsBeforeAlarm(building, attacker.getUnitType());
    if (int16(alarmAttempts) === attempts) {
      const alarmCmd = new CPoliceArrestCommand().initPoliceArrestCommand(building.world, attacker, 0);
      const tick = building.world.getGameTimeValue();
      building.world.scheduleEvent(alarmCmd, FACTORY_EVENT.EXECUTE, tick);
      chance = int16(chance + -ALARM_CAPTURE_PENALTY);
      const attackerOwner = attacker.getOwner();
      if (attackerOwner === building.world.getLocalPlayer()) {
        const name = building.getTypeName();
        const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x17);   // "%s owner calls the cops !"
        // Original bug: the unbounded sprintf can overflow the 0x100-byte buffer here; the port formats into a JS
        // string, so nothing is overwritten.
        const message = format(fmt, name);
        const pos = building.getPosition();
        postGameMessage(MESSAGE_KIND.WARNING, pos, message);
      }
    } else {
      const alarmAttempts2 = getAttemptsBeforeAlarm(building, attacker.getUnitType());   // asked again
      if (int16(alarmAttempts2) < attempts) {
        chance = int16(chance + -ALARM_CAPTURE_PENALTY);
      }
    }
  }

  let goSuccess;
  if (building.getIllegalKind() === ILLEGAL_KIND.LEGAL &&
      int16(randomBelow(100)) <= chance) {
    goSuccess = true;
  } else {
    // captured when hpRatio < 0.15 (and not unordered)
    goSuccess = x87Lt(fromDouble(hpRatio), fromDouble(CAPTURE_HP_RATIO));
  }

  if (goSuccess) {
    const attackerOwner = attacker.getOwner();
    if (attackerOwner === building.world.getLocalPlayer()) {
      const soundIndex = (readTickCount() % 6) | 0;
      if (ugt(soundIndex, 4)) {
        playGameSound(SOUND.BUSINESS_PAY6, 0);
      } else {
        switch (soundIndex) {
          case 0: playGameSound(SOUND.BUSINESS_PAY1, 0); break;
          case 1: playGameSound(SOUND.BUSINESS_PAY2, 0); break;
          case 2: playGameSound(SOUND.BUSINESS_PAY3, 0); break;
          case 3: playGameSound(SOUND.BUSINESS_PAY4, 0); break;
          default: playGameSound(SOUND.BUSINESS_PAY5, 0); break;
        }
      }
    }
    building.setOwner(attacker.getOwner());
    return 1;
  }

  if (attempts === 0) {
    const attackerOwner = attacker.getOwner();
    if (attackerOwner === building.world.getLocalPlayer()) {
      const soundIndex = (readTickCount() % 5) | 0;
      if (ugt(soundIndex, 3)) {
        playGameSound(SOUND.BUSINESS_REFUSE5, 0);
      } else {
        switch (soundIndex) {
          case 0: playGameSound(SOUND.BUSINESS_REFUSE1, 0); break;
          case 1: playGameSound(SOUND.BUSINESS_REFUSE2, 0); break;
          case 2: playGameSound(SOUND.BUSINESS_REFUSE3, 0); break;
          default: playGameSound(SOUND.BUSINESS_REFUSE4, 0); break;
        }
      }
    }
  }
  return 0;
}

// Original: sub_4232c1 at 0x4232c1
/** Capture-chance weight of a character by its unit type (0 if not a character). */
function getUnitCaptureInfluence(building: CBusinessBuilding, unit: CMobileObject) {
  if (unit.getKind() !== KIND.CHARACTER) {
    return 0;
  }
  const unitType = (unit as CCharacter).getUnitType();
  if (unitType === UNIT_TYPE.THUG) {
    return 5;
  }
  if (unitType === UNIT_TYPE.PISTOL_MAN || unitType === UNIT_TYPE.SHOTGUN_MAN) {
    return 6;
  }
  if (unitType === UNIT_TYPE.THOMPSON_MAN) {
    return 10;
  }
  if (unitType === UNIT_TYPE.TERRORIST || unitType === UNIT_TYPE.HITMAN) {
    return 20;
  }
  return 0;
}

// Original: sub_423330 at 0x423330
// Base chance interpolated by income from CAPTURE_CHANCE_CURVE, then adjusted by getUnitCaptureInfluence of the units
// in the 9x9 cells around the building (CAPTURE_SCAN_RADIUS): added for the attacker's units, subtracted for others.
// Returns the int16 chance. (The original returns it in the low 16 bits with the last loop bound in the upper half;
// attemptCapture, the only caller, reads only the low 16 bits.)
/** Capture percentage from income bracket, adjusted by nearby friendly/enemy units. */
function computeCaptureChance(building: CBusinessBuilding, attacker: CCharacter) {
  const income = building.computeIncome();
  let tier = 0;
  if (CAPTURE_CHANCE_CURVE[1].income < income) {
    let threshold;
    do {
      tier = int16(tier + 1);
      threshold = CAPTURE_CHANCE_CURVE[tier + 1].income;
    } while (threshold < income);
  }
  let value = CAPTURE_CHANCE_CURVE[tier].chance;
  value = (value - CAPTURE_CHANCE_CURVE[tier + 1].chance) | 0;
  const upperThreshold = CAPTURE_CHANCE_CURVE[tier + 1].income;
  const belowUpper = (upperThreshold - income) | 0;
  value = Math.imul(value, belowUpper);                   // low 32 bits
  const bracketWidth = (upperThreshold - CAPTURE_CHANCE_CURVE[tier].income) | 0;
  // bracketWidth is never 0: the thresholds 0, 25000, 100000, 1000000, 0x7fffffff strictly increase and the scan
  // above stops at the last one.
  value = idiv32(value, bracketWidth, 0x4233a4);
  value = (value + CAPTURE_CHANCE_CURVE[tier + 1].chance) | 0;   // the original reads the int16 value as a dword here
  let chance = int16(value);
  const attackerOwner = attacker.getOwner();
  value = int16(building.cellPos) + CAPTURE_SCAN_RADIUS;
  let cellX = int16(int16(building.cellPos) + -CAPTURE_SCAN_RADIUS);
  if (value >= cellX) {
    do {
      value = highInt16(building.cellPos) + CAPTURE_SCAN_RADIUS;
      let cellY = int16(highInt16(building.cellPos) + -CAPTURE_SCAN_RADIUS);
      if (value >= cellY) {
        let yLimit;
        do {
          if (building.world.isCellInMapBounds(pack16(cellX, cellY)) !== 0) {
            const objectId = building.world.getCellObjectId(pack16(cellX, cellY));
            const cell = building.world.getObjectById(objectId) as CStaticObject;
            const occupant = cell.getFirstOccupant();
            if (occupant !== 0) {
              if (occupant.getOwner() !== attackerOwner) {
                chance = int16(chance - getUnitCaptureInfluence(building, occupant));
              } else {
                chance = int16(chance + getUnitCaptureInfluence(building, occupant));
              }
            }
          }
          cellY = int16(cellY + 1);
          yLimit = highInt16(building.cellPos) + CAPTURE_SCAN_RADIUS;
        } while (yLimit >= cellY);
      }
      cellX = int16(cellX + 1);
      value = int16(building.cellPos) + CAPTURE_SCAN_RADIUS;
    } while (value >= cellX);
  }
  return chance;
}
