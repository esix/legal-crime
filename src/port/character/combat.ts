// CCharacter's combat: the target range test, attack (pacing, gates, facing; the volley itself is CMapObject.attack),
// taking damage, death and arrest, and the hit man's damage getters. CCharacter forwards its methods here; the
// combat overview is in the CCharacter.ts header.
// <imports>
import { G } from "../../runtime/globals.ts";
import { int16, ugt, uint16 } from "../../runtime/mem.ts";
import { playGameSound, postGameMessage } from "../app.ts";
import { ACTION_STATE, CHARACTER_EVENT, CMobileObject, SHOT_EFFECT, forType, recentShotWindowEnd } from "../classes.ts";
import { format } from "../crt.ts";
import { UNIT_TYPES } from "../gameData.ts";
import { addGameTime, readTickCount } from "../gameTime.ts";
import { KIND, MESSAGE_KIND, NOTIFY, UNIT_TYPE } from "../ids.ts";
import { isUnsignedGreater } from "../math.ts";
import { scheduleAfter } from "../schedule.ts";
import { SOUND } from "../soundIds.ts";
import { formatNumberWithSpaces } from "../text.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { posX, posY } from "../world/pos.ts";
// </imports>
import type { CCharacter, CMapObject, CPlayer, CStaticObject, TypeTable } from "../classes.ts";

// The damage range of a UNIT_TYPE.HITMAN against units on foot while it counts as having fired recently
// (recentShotWindowEnd: within RECENT_SHOT_HOURS after its last shot at anything), in place of its UNIT_TYPES row's:
// CMapObject.attack deals min + randomBelow(max - min), so 20..29. The row's 161 is the damage of a shot fired after a
// quiet spell (lastShotTime is set after the volley).
const HITMAN_RECENT_SHOT_MIN_DAMAGE = 20;
const HITMAN_RECENT_SHOT_MAX_DAMAGE = 30;
// Shot sound per unit type 0..12.
const UNIT_SHOT_SOUNDS = [
    SOUND.HIT, SOUND.GUN, SOUND.MACHGUN, SOUND.BANG, SOUND.RIFLE, SOUND.CAR_GO, SOUND.MACHGUN, SOUND.HIT,
    SOUND.SHOTGUN, SOUND.HITMAN, SOUND.HITMAN, SOUND.HIT, SOUND.HIT
];
// onDestroyed: the death cry of the local player's unit (0x42b94d..0x42bb4a).
const DEATH_SOUNDS: TypeTable = {
    byType: [
        SOUND.THUG_DIE, SOUND.PISTOL_DIE, SOUND.THOMPSON_DIE, SOUND.BOMBMAN_DIE, SOUND.SNIPER_DIE, SOUND.THUG_DIE,
        SOUND.THUG_DIE, SOUND.THUG_DIE, SOUND.SHOTGUN_DIE, SOUND.HITMAN_DIE, SOUND.THUG_DIE, SOUND.THIEF_DIE,
        SOUND.GODFATHER_DIE,
    ],
    other: SOUND.THUG_DIE,
};
/**
 * Returns true if a fight between two objects can be seen (it plays its sounds only then): host is visible, or other
 * is, or other is a character whose host is.
 *
 * Helper (not an original function). The original writes the test out at each place.
 */
export function isFightVisible(host: CMapObject, other: CMapObject): boolean {
    return host.isVisible() !== 0 || other.isVisible() !== 0 ||
        (other.getKind() === KIND.CHARACTER && (other as CCharacter).getHostObject().isVisible() !== 0);
}

// Original: sub_42b750 at 0x42b750
/**
 * Returns 1 if the target lies inside the vision mask, is within the unit type's range (float32 at
 * UNIT_TYPES[type].range) and is alive; else 0.
 *
 * A unit on foot in a cell with combat never qualifies.
 */
export function isTargetInRange(character: CCharacter, target: CMapObject | 0): 0 | 1 {
    const host = character.hostObject;
    if (host.getKind() !== KIND.CHARACTER &&
        character.isCombatInCell(character.hostObject as CStaticObject)) {   // not KIND.CHARACTER: a static object
        return 0;
    }
    if (target === 0) {
        return 0;
    }
    const targetPos = target.getPosition();
    character.getVisionRadius();                 // result unused (kept: the original makes this virtual call)
    const maskX = int16(posX(targetPos) - character.visionCenterX + character.visionMaskRadius);
    const maskY = int16(posY(targetPos) - character.visionCenterY + character.visionMaskRadius);
    if (maskX < 0) {
        return 0;
    }
    if (maskY < 0) {
        return 0;
    }
    const maskSize = 2 * int16(character.getMaxVisionRadius()) + 1;
    if (maskSize < maskX) {
        return 0;
    }
    const maskSizeForY = 2 * int16(character.getMaxVisionRadius()) + 1;
    if (maskSizeForY < maskY) {
        return 0;
    }
    // Original bug: the original can read past the end of the vision mask here: the bound checks accept up to 2R+1
    // inclusive for the maximum radius R, while the row stride uses the current radius. Ported literally: the JS
    // read past the end yields undefined, which counts as nonzero.
    const idx = (Math.imul((2 * character.visionMaskRadius + 1) | 0, maskY) + maskX) | 0;
    if (character.visionMask[idx] === 0) {
        return 0;
    }
    const distance = character.getDistanceTo(target);
    if (UNIT_TYPES[character.unitType].range < distance) {
        return 0;
    }
    if (!target.isAlive()) {
        return 0;
    }
    return 1;
}

// Original: sub_42b8a3 at 0x42b8a3
/**
 * Handles the unit's death.
 *
 * killer is the attacker or 0. Plays the death sound, transfers the carried money to the killer's owner
 * with a message, schedules CHARACTER_EVENT.DEATH_ANIMATION and moves the unit to the back of its host's occupant
 * list (unless the host is a character: a car). A terrorist instead attacks its host when killed by someone.
 */
export function onDestroyed(character: CCharacter, killer: CMapObject | 0): void {
    if (character.unitType === UNIT_TYPE.TERRORIST && killer !== 0) {
        const hostA = character.getHostObject();
        character.attack(hostA);
        return;
    }
    if (killer !== 0) {
        const hostB = character.getHostObject();
        if (isFightVisible(hostB, killer) && character.isOwnedByLocalPlayer()) {
            playGameSound(forType(DEATH_SOUNDS, character.unitType), 0);
        }
    }
    if (character.carriedMoney !== 0 && killer !== 0 && killer.getOwner() !== 0) {
        const money = character.carriedMoney;
        const payee = killer.getOwner() as CPlayer;
        payee.addIncome(money);
        const killerOwner = killer.getOwner();
        const localPlayer = character.world.getLocalPlayer();
        let killedByLocalPlayer = false;
        if (killerOwner === localPlayer && character.owner !== 0) {
            killedByLocalPlayer = true;
        }
        if (killedByLocalPlayer) {
            const moneyStr = formatNumberWithSpaces(character.carriedMoney);
            const victimOwner = character.owner as CPlayer;
            const nameStr = victimOwner.getName();
            // "%s потерял $%s." (<name> lost $<amount>)
            const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x10);
            const message = format(fmt, nameStr, moneyStr);
            const pos = killer.getPosition();
            postGameMessage(MESSAGE_KIND.INFO, pos, message);
        } else {
            const localPl = character.world.getLocalPlayer();
            const myOwner = character.owner;
            if (localPl === myOwner && myOwner !== 0) {
                let warning: string;
                if (killer.getOwner() === 0) {
                    const moneyStr = formatNumberWithSpaces(character.carriedMoney);
                    const nameStr = killer.getTypeName();
                    const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x11);   // "%s stole $%s."
                    warning = format(fmt, nameStr, moneyStr);
                } else {
                    const moneyStr = formatNumberWithSpaces(character.carriedMoney);
                    const rival = killer.getOwner() as CPlayer;
                    const nameStr = rival.getName();
                    const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x12);   // "%s stole $%s."
                    warning = format(fmt, nameStr, moneyStr);
                }
                const pos = character.getPosition();
                postGameMessage(MESSAGE_KIND.WARNING, pos, warning);
            }
        }
    }
    scheduleAfter(character.world, character, CHARACTER_EVENT.DEATH_ANIMATION, 1);
    character.actionState = ACTION_STATE.DYING_FIRST;
    character.animFrame = 0;
    const host = character.hostObject;
    if (host.getKind() !== KIND.CHARACTER) {
        const staticHost = character.hostObject as CStaticObject;   // not KIND.CHARACTER: a static object
        staticHost.moveOccupantToBack(character);
    }
}

// Original: sub_42bc00 at 0x42bc00
/**
 * Applies the base-class damage, resets the attack counters, plays a "hurt" voice (CollectorHit*.wav) for
 * the local player's collector when HP drops through half of max HP, and records the time of the hit in lastHitTime.
 */
export function adjustHitPoints(character: CCharacter, delta: number, source: CMapObject | 0) {
    const oldHp = character.hitPoints;              // u16
    CMobileObject.prototype.adjustHitPoints.call(character, delta, source);
    character.attackTickCount = 0;
    if (int16(character.getFireInterval()) > character.fireAnimCounter && int16(character.getFireInterval()) > 1) {
        character.fireAnimCounter = 0;
    }
    if (character.unitType === UNIT_TYPE.COLLECTOR && character.isOwnedByLocalPlayer() &&
        (character.getMaxHitPoints() >>> 1) < uint16(oldHp) &&
        (character.getMaxHitPoints() >>> 1) >= uint16(character.hitPoints)) {
        // signed remainder
        const soundIdx = (readTickCount() | 0) % 3;
        if (soundIdx === 0) {
            playGameSound(SOUND.COLLECTOR_HIT1, 0);
        } else if (soundIdx === 1) {
            playGameSound(SOUND.COLLECTOR_HIT2, 0);
        } else if (soundIdx === 2) {
            playGameSound(SOUND.COLLECTOR_HIT3, 0);
        }
    }
    character.lastHitTime.setValue(character.world.getGameTimeValue());
}

// Original: sub_42bd15 at 0x42bd15
/**
 * Counts attack ticks (attackTickCount, fireAnimCounter), fires through the base class when the fire
 * interval and reload time have passed, then faces the target (actionState 5..8).
 */
export function attack(character: CCharacter, target: CMapObject): void {
    if (!isAttackAllowed(character, target)) {
        return;
    }
    paceAttack(character, target);
    fireWhenReady(character, target);
    const myX = posX(character.mobileCellPos);
    const deltaX = int16(myX - posX(target.getPosition()));
    const myY = posY(character.mobileCellPos);
    // (The original calls getPosition again for y.)
    const deltaY = int16(myY - posY(target.getPosition()));
    // face the target: actionState 5..8
    character.actionState = attackFacing(deltaX, deltaY);
    // A terrorist blows himself up on every attack call that gets this far, whether or not the volley fired.
    if (character.unitType === UNIT_TYPE.TERRORIST) {
        character.hitPoints = 0;
        character.onDestroyed(0);
    }
}

/**
 * The attack's gates: false (no attack) in a car the unit cannot fire from, when held by a cop (KIND.COP host), or
 * when its maximum damage against the target is 0.
 *
 * Split from: attack (sub_42bd15).
 */
function isAttackAllowed(character: CCharacter, target: CMapObject): boolean {
    const host = character.getHostObject();
    if (host.getKind() === KIND.CHARACTER && character.canFireFromCar() === 0) {
        return false;
    }
    const myHost = character.getHostObject();
    if (myHost.getKind() === KIND.COP) {
        return false;
    }
    if (character.getMaxDamage(target) === 0) {
        return false;
    }
    return true;
}

/**
 * The attack's pacing: a sniper takes a new target as its order target (restarting the count); a count starting at 0
 * resets animFrame; counts attackTickCount, and fireAnimCounter except while a shotgun man reloads; a sniper past
 * half its fire interval is revealed, with its host, when its target is the local player's.
 *
 * Split from: attack (sub_42bd15).
 */
function paceAttack(character: CCharacter, target: CMapObject) {
    if (character.getUnitType() === UNIT_TYPE.SNIPER) {
        const prevTarget = character.orderTarget;
        if (prevTarget === 0 || prevTarget !== target) {
            character.orderTarget = target;
            character.isAutoTargeting = 0;
            character.attackTickCount = 0;
        }
    }
    if (character.attackTickCount === 0) {
        character.animFrame = 0;
    }
    character.attackTickCount = int16(character.attackTickCount + 1);
    let advanceFireCounter = true;          // false: a shotgun man still reloading
    if (character.getUnitType() === UNIT_TYPE.SHOTGUN_MAN) {
        const reload = (int16(character.getReloadTime())) >>> 0;
        const readyTime = addGameTime(character.lastShotTime.value, reload);
        const now = character.world.getGameTimeValue();
        if (ugt(readyTime, now)) {
            advanceFireCounter = false;
        }
    }
    if (advanceFireCounter) {
        character.fireAnimCounter = int16(character.fireAnimCounter + 1);
    }
    if (character.getUnitType() === UNIT_TYPE.SNIPER) {
        const fireInterval = int16(character.getFireInterval());
        const half = (fireInterval / 2) | 0;
        if (half < character.attackTickCount) {
            const targetOwner = target.getOwner();
            if (targetOwner === character.world.getLocalPlayer()) {
                const host = character.getHostObject();
                host.markSeen();
                character.markSeen();
            }
        }
    }
}

/**
 * Fires the volley (CMobileObject.attack) once attackTickCount reaches the fire interval and the reload time since
 * lastShotTime has passed: plays the shot sound if the fight is visible, records lastShotTime, restarts the count
 * and sets the shot effect.
 *
 * Split from: attack (sub_42bd15).
 */
function fireWhenReady(character: CCharacter, target: CMapObject) {
    if (int16(character.getFireInterval()) <= character.attackTickCount) {
        const reload = (int16(character.getReloadTime())) >>> 0;
        const readyTime = addGameTime(character.lastShotTime.value, reload);
        const now = character.world.getGameTimeValue();
        if (!ugt(readyTime, now)) {
            CMobileObject.prototype.attack.call(character, target);
            const host = character.getHostObject();
            if (isFightVisible(host, target)) {
                playGameSound(UNIT_SHOT_SOUNDS[character.unitType], 0);
            }
            const shotTime = character.world.getGameTimeValue();
            character.lastShotTime.setValue(shotTime);
            character.attackTickCount = 0;
            const shooterType = character.getUnitType();
            if (shooterType === UNIT_TYPE.SNIPER) {
                character.shotEffectFrame = SHOT_EFFECT.SNIPER_FIRST;
            } else if (shooterType === UNIT_TYPE.SHOTGUN_MAN) {
                character.shotEffectFrame = SHOT_EFFECT.SHOTGUN_FIRST;
            } else {
                character.shotEffectFrame = SHOT_EFFECT.NONE;
            }
        }
    }
}

/**
 * The attack state (ACTION_STATE.ATTACK_*) facing a target at (own x - target x, own y - target y).
 *
 * Split from: attack (sub_42bd15).
 */
function attackFacing(deltaX: number, deltaY: number): number {
    let facingState;
    if (deltaX === 0) {
        facingState = (deltaY < 0) ? ACTION_STATE.ATTACK_Y_PLUS : ACTION_STATE.ATTACK_Y_MINUS;
    } else if (deltaY === 0) {
        facingState = (deltaX < 0) ? ACTION_STATE.ATTACK_X_PLUS : ACTION_STATE.ATTACK_X_MINUS;
    } else if (deltaX > 0) {
        if (deltaY >= deltaX) {
            facingState = ACTION_STATE.ATTACK_Y_MINUS;
        } else {
            facingState = (((-deltaY) | 0) >= deltaX) ? ACTION_STATE.ATTACK_Y_PLUS : ACTION_STATE.ATTACK_X_MINUS;
        }
    } else {
        if (deltaY > deltaX) {
            facingState = (((-deltaY) | 0) > deltaX) ? ACTION_STATE.ATTACK_X_PLUS : ACTION_STATE.ATTACK_Y_MINUS;
        } else {
            facingState = ACTION_STATE.ATTACK_Y_PLUS;
        }
    }
    return facingState;
}

// Original: sub_42c890 at 0x42c890
/**
 * Returns the lower end of the damage range against target: the UNIT_TYPES row's minDamageVsPerson against a unit on
 * foot, else its minDamage; a UNIT_TYPE.HITMAN that fired recently gets HITMAN_RECENT_SHOT_MIN_DAMAGE against a unit
 * on foot.
 */
export function getMinDamage(character: CCharacter, target: CMapObject) {
    if (target && target.getKind() === KIND.CHARACTER && (target as CCharacter).getUnitType() !== UNIT_TYPE.CADILLAC) {
        if (character.getUnitType() === UNIT_TYPE.HITMAN) {
            // fired within the last RECENT_SHOT_HOURS
            const now = character.world.getGameTimeValue();
            const windowEnd = recentShotWindowEnd(character) >>> 0;
            if (isUnsignedGreater(windowEnd, now)) {
                return HITMAN_RECENT_SHOT_MIN_DAMAGE;
            }
        }
        return UNIT_TYPES[character.unitType].minDamageVsPerson;
    }
    return UNIT_TYPES[character.unitType].minDamage;
}

// Original: sub_42c960 at 0x42c960
/**
 * Returns the upper end (exclusive) of the damage range against target: the UNIT_TYPES row's maxDamageVsPerson against
 * a unit on foot, else its maxDamage; a UNIT_TYPE.HITMAN that fired recently gets HITMAN_RECENT_SHOT_MAX_DAMAGE against
 * a unit on foot.
 */
export function getMaxDamage(character: CCharacter, target: CMapObject) {
    if (target && target.getKind() === KIND.CHARACTER && (target as CCharacter).getUnitType() !== UNIT_TYPE.CADILLAC) {
        if (character.getUnitType() === UNIT_TYPE.HITMAN) {
            // fired within the last RECENT_SHOT_HOURS
            const now = character.world.getGameTimeValue();
            const windowEnd = recentShotWindowEnd(character) >>> 0;
            if (isUnsignedGreater(windowEnd, now)) {
                return HITMAN_RECENT_SHOT_MAX_DAMAGE;
            }
        }
        return UNIT_TYPES[character.unitType].maxDamageVsPerson;
    }
    return UNIT_TYPES[character.unitType].maxDamage;
}

// Original: sub_42e4c1 at 0x42e4c1
/** Zeroes HP, notifies current command, posts NOTIFY.UNIT_REMOVED, removes unit from world. */
export function arrest(character: CCharacter) {
    character.hitPoints = 0;
    const command = character.currentCommand;
    if (command !== 0) {
        command.cancelCommand();
    }
    character.notifyChange(NOTIFY.UNIT_REMOVED);
    character.world.unregisterObject(character);
}
