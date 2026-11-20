// CBusinessBuilding's capture rules: the chance that an extortion attempt captures the business (income
// curve, nearby units, hit points) and the alarm that unowned businesses raise.
// <imports>
import { G } from "../../runtime/globals.ts";
import { int16 } from "../../runtime/mem.ts";
import { div, fromInt32, toFloat32 } from "../../runtime/x87.ts";
import { playGameSound, postGameMessage } from "../app.ts";
import { CPoliceArrestCommand, FACTORY_EVENT } from "../classes.ts";
import { format } from "../crt.ts";
import { readTickCount } from "../gameTime.ts";
import { DISTRICT_CLASS, ILLEGAL_KIND, KIND, MESSAGE_KIND, UNIT_TYPE } from "../ids.ts";
import { randomBelow } from "../random.ts";
import { SOUND } from "../soundIds.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { packPos, posX, posY } from "../world/pos.ts";
// </imports>
import type { CBusinessBuilding, CCharacter, CCityBlock, CMobileObject } from "../classes.ts";

// A failed capture still succeeds below this hit-point ratio (double).
const CAPTURE_HP_RATIO = 0.15;
// attemptBusinessCapture's changes to the capture chance (percent): a retry (attempt count above 0), an owned
// business, and an unowned business that has called the cops (at the alarm attempt and after it).
const CAPTURE_RETRY_PENALTY = 45;
const OWNED_CAPTURE_BONUS = 15;
const ALARM_CAPTURE_PENALTY = 100;
// computeCaptureChance counts the units within this many cells of the building (a 9x9 square).
const CAPTURE_SCAN_RADIUS = 4;
// The voices of a business that pays (captured) or refuses (first failed attempt), picked by the tick count.
const PAY_SOUNDS = [
    SOUND.BUSINESS_PAY1, SOUND.BUSINESS_PAY2, SOUND.BUSINESS_PAY3, SOUND.BUSINESS_PAY4, SOUND.BUSINESS_PAY5, SOUND.BUSINESS_PAY6,
];
const REFUSE_SOUNDS = [SOUND.BUSINESS_REFUSE1, SOUND.BUSINESS_REFUSE2, SOUND.BUSINESS_REFUSE3, SOUND.BUSINESS_REFUSE4,
    SOUND.BUSINESS_REFUSE5];
// Base capture chance by business income: piecewise linear over {income, chance} points (table at 0x47fcac).
const CAPTURE_CHANCE_CURVE = [{ income: 0, chance: 100 }, { income: 25000, chance: 90 }, { income: 100000, chance: 15 }, { income: 1000000, chance: 0 }, { income: 2147483647, chance: 0 }];
// getAttemptsBeforeAlarm: the attempts by the business's district class (any other class: 0), plus those by the
// attacker's unit type (any other type: 0).
const ALARM_ATTEMPTS_BY_DISTRICT: Readonly<Partial<Record<number, number>>> = {
    [DISTRICT_CLASS.SLUM]: 10,
    [DISTRICT_CLASS.MIDDLE_CLASS]: 5,
};
const ALARM_ATTEMPTS_BY_UNIT_TYPE: Readonly<Partial<Record<number, number>>> = {
    [UNIT_TYPE.PISTOL_MAN]: 1,
    [UNIT_TYPE.SHOTGUN_MAN]: 1,
    [UNIT_TYPE.THOMPSON_MAN]: 3,
    [UNIT_TYPE.TERRORIST]: 5,
    [UNIT_TYPE.HITMAN]: 5,
    [UNIT_TYPE.SNIPER]: -2,
};
// getUnitCaptureInfluence: the weight of a character by its unit type (any other type: 0).
const CAPTURE_INFLUENCE_BY_UNIT_TYPE: Readonly<Partial<Record<number, number>>> = {
    [UNIT_TYPE.THUG]: 5,
    [UNIT_TYPE.PISTOL_MAN]: 6,
    [UNIT_TYPE.SHOTGUN_MAN]: 6,
    [UNIT_TYPE.THOMPSON_MAN]: 10,
    [UNIT_TYPE.TERRORIST]: 20,
    [UNIT_TYPE.HITMAN]: 20,
};

// Original: sub_422f50 at 0x422f50
/**
 * Attempt count (by district and unit type) at which a capture raises an alarm.
 *
 * ALARM_ATTEMPTS_BY_DISTRICT of the building's district class plus ALARM_ATTEMPTS_BY_UNIT_TYPE of the attacker's unit
 * type; negative (as int16) → 0. (The original compares the district class and switches on the unit type through a
 * jump table, and adds the unit type's attempts to the low word only: the upper half is 0 and the sum stays small, so
 * a plain add gives the same int16.)
 */
function getAttemptsBeforeAlarm(building: CBusinessBuilding, unitType: number) {
    const blk = building.parentBlock as CCityBlock;
    const districtClass = blk.getDistrictClass();
    let attempts = ALARM_ATTEMPTS_BY_DISTRICT[districtClass] ?? 0;
    attempts = attempts + (ALARM_ATTEMPTS_BY_UNIT_TYPE[unitType] ?? 0);
    let result = 0;
    if (int16(attempts) >= 0) {
        result = attempts;
    }
    return result;
}

// Original: sub_422fb4 at 0x422fb4
/**
 * One attempt of attacker to capture the business.
 *
 * attemptCount is read as 16 bits. Unowned businesses call the police after a number of attempts.
 * Returns 1 (not capturable, or captured by the attacker) or 0.
 */
export function attemptBusinessCapture(building: CBusinessBuilding, attacker: CCharacter, attemptCount: number): 0 | 1 {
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
            chance = int16(chance - ALARM_CAPTURE_PENALTY);
            const attackerOwner = attacker.getOwner();
            if (attackerOwner === building.world.getLocalPlayer()) {
                const name = building.getTypeName();
                const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x17);   // "%s owner calls the cops !"
                // Original bug: the unbounded sprintf can overflow the 0x100-byte buffer here; the port formats into a
                // JS string, so nothing is overwritten.
                const message = format(fmt, name);
                const pos = building.getPosition();
                postGameMessage(MESSAGE_KIND.WARNING, pos, message);
            }
        } else {
            if (int16(getAttemptsBeforeAlarm(building, attacker.getUnitType())) < attempts) {   // asked again
                chance = int16(chance - ALARM_CAPTURE_PENALTY);
            }
        }
    }

    let goSuccess;
    if (building.getIllegalKind() === ILLEGAL_KIND.LEGAL &&
        int16(randomBelow(100)) <= chance) {
        goSuccess = true;
    } else {
        // captured when hpRatio < 0.15
        goSuccess = hpRatio < CAPTURE_HP_RATIO;
    }

    if (goSuccess) {
        const attackerOwner = attacker.getOwner();
        if (attackerOwner === building.world.getLocalPlayer()) {
            playGameSound(PAY_SOUNDS[readTickCount() % 6], 0);
        }
        building.setOwner(attacker.getOwner());
        return 1;
    }

    if (attempts === 0) {
        const attackerOwner = attacker.getOwner();
        if (attackerOwner === building.world.getLocalPlayer()) {
            playGameSound(REFUSE_SOUNDS[readTickCount() % 5], 0);
        }
    }
    return 0;
}

// Original: sub_4232c1 at 0x4232c1
/**
 * Capture-chance weight of a character by its unit type (CAPTURE_INFLUENCE_BY_UNIT_TYPE; 0 if not a character).
 *
 * (The original tests the unit types one after the other.)
 */
function getUnitCaptureInfluence(building: CBusinessBuilding, unit: CMobileObject) {
    if (unit.getKind() !== KIND.CHARACTER) {
        return 0;
    }
    const unitType = (unit as CCharacter).getUnitType();
    return CAPTURE_INFLUENCE_BY_UNIT_TYPE[unitType] ?? 0;
}

// Original: sub_423330 at 0x423330
/**
 * Capture percentage from income bracket, adjusted by nearby friendly/enemy units.
 *
 * Base chance interpolated by income from CAPTURE_CHANCE_CURVE, then adjusted by getUnitCaptureInfluence of the units
 * in the 9x9 cells around the building (CAPTURE_SCAN_RADIUS): added for the attacker's units, subtracted for others.
 * Returns the int16 chance. (The original returns it in the low 16 bits with the last loop bound in the upper half;
 * attemptBusinessCapture, the only caller, reads only the low 16 bits.)
 */
function computeCaptureChance(building: CBusinessBuilding, attacker: CCharacter) {
    let chance = captureChanceFromIncome(building.computeIncome());
    const attackerOwner = attacker.getOwner();
    const centerX = posX(building.cellPos);
    const centerY = posY(building.cellPos);
    const lastX = centerX + CAPTURE_SCAN_RADIUS;
    const lastY = centerY + CAPTURE_SCAN_RADIUS;
    for (let cellX = int16(centerX - CAPTURE_SCAN_RADIUS); lastX >= cellX; cellX = int16(cellX + 1)) {
        for (let cellY = int16(centerY - CAPTURE_SCAN_RADIUS); lastY >= cellY; cellY = int16(cellY + 1)) {
            if (!building.world.isCellInMapBounds(packPos(cellX, cellY))) {
                continue;
            }
            const cellObject = building.world.getStaticObjectAt(packPos(cellX, cellY));
            const occupant = cellObject.getFirstOccupant();
            if (occupant !== 0) {
                if (occupant.getOwner() !== attackerOwner) {
                    chance = int16(chance - getUnitCaptureInfluence(building, occupant));
                } else {
                    chance = int16(chance + getUnitCaptureInfluence(building, occupant));
                }
            }
        }
    }
    return chance;
}

/**
 * Returns the chance of the income's segment of CAPTURE_CHANCE_CURVE, interpolated from its upper end.
 *
 * Split from: computeCaptureChance (sub_423330).
 */
function captureChanceFromIncome(income: number) {
    let segment = 0;
    while (CAPTURE_CHANCE_CURVE[segment + 1].income < income) {
        segment++;
    }
    const lower = CAPTURE_CHANCE_CURVE[segment];
    const upper = CAPTURE_CHANCE_CURVE[segment + 1];
    const chanceDrop = (lower.chance - upper.chance) | 0;
    const belowUpper = (upper.income - income) | 0;
    const scaled = Math.imul(chanceDrop, belowUpper);       // low 32 bits
    // The segment width is never 0: the incomes 0, 25000, 100000, 1000000, 0x7fffffff strictly increase and the scan
    // above stops at the last one.
    const width = (upper.income - lower.income) | 0;
    // (The original reads the int16 upper chance as a dword here.)
    return int16((((scaled / width) | 0) + upper.chance) | 0);
}
