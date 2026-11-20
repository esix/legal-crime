// A gangster or other unit walking the city: movement, combat, orders, vision, animation and its HUD panel
// (base CMobileObject). Cell positions are packed: low 16 bits x, high 16 bits y. Per-type stats are read
// from UNIT_TYPES (gameData.ts); the original's per-type switches are the tables below. The target scan lives
// in character/perception.ts, the sprite choice in character/sprites.ts and the animation and drawing in
// character/animation.ts, the HUD commands in character/commands.ts and the combat in character/combat.ts; the class
// keeps every method and forwards to them. The HUD command flow (buttons, arming, issueHudCommand /
// issueHudCommandAtCell) is described in the hudIds.ts header, the vision radius and what it drives in the
// world/vision.ts header, and what to change for a new unit type above UNIT_TYPES (gameData.ts).
//
// Combat in a nutshell:
//   1. Every game hour onTimerEvent(MOBILE_EVENT.SCAN) runs scanSurroundings (character/perception.ts): findTargets,
//      then steerByCurrentCommand (while an order runs) or actOnOwnInitiative.
//   2. attack (character/combat.ts): the gates, the pacing (fire interval, reload time) and the facing; a unit
//      ready to fire calls CMapObject.attack.
//   3. CMapObject.attack: the volley, scatter, hit roll and damage, from this unit's damage getters against the
//      victim (getMinDamage, getHitChance, ...).
//   4. The victim's adjustHitPoints (character/combat.ts, then CMapObject.adjustHitPoints).
//   5. onDestroyed (character/combat.ts), then the CHARACTER_EVENT.DEATH_ANIMATION events (onTimerEvent here).
//   6. The muzzle flash: shotEffectFrame, drawn by drawMobile (character/animation.ts).
// Other attackers: fortified businesses (CBusinessBuilding), CExtortCommand, and a terrorist, who attacks his host
// object when killed by someone (a non-zero killer) and blows himself up at the end of every attack call that gets
// past its early returns. A unit order (CUnitOrderCommand) only moves
// the unit; the scan cancels it when the unit engages.
// Original: vtable 0x485320, size 0xfc.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16, NULL, uge, uint16, ult } from "../runtime/mem.ts";
import { div, fromDouble, fromInt32, mul, sub } from "../runtime/x87.ts";
import { playGameSound } from "./app.ts";
import * as animation from "./character/animation.ts";
import * as combat from "./character/combat.ts";
import * as commands from "./character/commands.ts";
import * as perception from "./character/perception.ts";
import * as sprites from "./character/sprites.ts";
import {
    ANIMATION_KIND, CGameObject, CGameTimeValue, CMobileObject, CUnitOrderCommand, DIRECTION, MOBILE_EVENT, NAME_KIND,
    SEEN_VISIBLE_MINUTES, setClass
} from "./classes.ts";
import { cString, crtFtoUint16, crtFtoUint16Of } from "./crt.ts";
import { UNIT_TYPES } from "./gameData.ts";
import {
    DAYS_PER_WEEK, addGameTime, getAppTicksPerSecond, getMinutesPerHour, getMinutesPerDay, getMinutesPerWeek,
    getMinutesPerWeekIndirect
} from "./gameTime.ts";
import { KIND, LIST_OP, NOTIFY, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { isUnsignedGreater, isUnsignedLess } from "./math.ts";
import { scheduleAfter, scheduleFrom } from "./schedule.ts";
import { SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CMapObject, CPlayer, CRoad, CStaticObject, CTileSet, CWorld } from "./classes.ts";

/** Timer event codes of CCharacter (besides MOBILE_EVENT.SCAN, which it handles itself). */
export const CHARACTER_EVENT = {
    /** Pay the daily salary (an unpaid unit leaves its owner, a collector waits a day), then heal. */
    PAY_SALARY: 1,
    /** Count a month of service. */
    MONTH_OF_SERVICE: 2,
    /** Advance the death animation (CCadillac schedules it too). */
    DEATH_ANIMATION: 6,
} as const;

// exposedTime of an informant (set by the FBI snitch favour, BUILDING_COMMAND.FBI_SNITCH): a time far in the future,
// so the unit stays exposed, and the exact value isInformant tests.
export const INFORMANT_EXPOSED_TIME = 2000000;

/**
 * Values of CCharacter.shotEffectFrame: the muzzle flash frame that drawMobile (character/animation.ts) draws and
 * advances. A sniper's flash runs frames SNIPER_FIRST..SNIPER_LAST, a shotgun man's SHOTGUN_FIRST..SHOTGUN_LAST.
 */
export const SHOT_EFFECT = {
    /** No flash. */
    NONE: -1,
    SHOTGUN_FIRST: 1,
    SHOTGUN_LAST: 2,
    SNIPER_FIRST: 0xa,
    SNIPER_LAST: 0xb,
} as const;

/**
 * Values of CCharacter.actionState: standing, walking or attacking (with the facing), dying or gone.
 *
 * Source of truth: the actionState stores (stepInDirection, attack, onDestroyed, the DEATH_ANIMATION event) and its
 * readers (getSpriteId, getVisionRadius, isInCombat, getAnimationKind). Directions are map axes: stepInDirection's
 * DIRECTION 0..3 moves by x - 1, y + 1, x + 1, y - 1. An attack state is the walk state of the same facing + 4. States
 * 9..0xb are never set.
 */
export const ACTION_STATE = {
    /** Standing: set by the constructor and when a scan finds nothing to do. */
    STANDING: 0,
    /** Walking towards y - 1 (DIRECTION.Y_MINUS). */
    WALK_Y_MINUS: 1,
    /** Walking towards x + 1 (DIRECTION.X_PLUS). */
    WALK_X_PLUS: 2,
    /** Walking towards y + 1 (DIRECTION.Y_PLUS, and any direction outside 0..3). */
    WALK_Y_PLUS: 3,
    /** Walking towards x - 1 (DIRECTION.X_MINUS). */
    WALK_X_MINUS: 4,
    /** Attacking a target at smaller y (also a target in the same cell). */
    ATTACK_Y_MINUS: 5,
    /** Attacking a target at larger x. */
    ATTACK_X_PLUS: 6,
    /** Attacking a target at larger y. */
    ATTACK_Y_PLUS: 7,
    /** Attacking a target at smaller x. */
    ATTACK_X_MINUS: 8,
    /** First state of the death animation (onDestroyed); it advances one state per game hour. */
    DYING_FIRST: 0xc,
    /** The death animation is over and the unit has been unregistered. */
    GONE: 0x1b,
} as const;

/**
 * Values of CCharacter.orderMode: how the unit picks fights on its own when it has no order to follow.
 *
 * Source of truth: the orderMode stores (getDefaultOrderMode, CUnitOrderCommand's execute, scanSurroundings) and its
 * readers in scanSurroundings.
 */
export const ORDER_MODE = {
    /** Every unit but the terrorist: attacks enemy units in range, goes after one within CLOSE_ATTACK_DISTANCE. */
    DEFAULT: 1,
    /** Goes after the nearest enemy unit: set when an ORDER_ACTION.ATTACK order engages. */
    PURSUE: 2,
    /** The terrorist's default: does not attack enemy units in range on its own. */
    PASSIVE: 3,
    /** As PURSUE: set when an ORDER_ACTION.FRENZY order engages. */
    FRENZY: 4,
} as const;

// Game hours (getMinutesPerHour() each) after its last shot during which a unit counts as having fired recently: a
// disguised unit (and a hit man, always) can be seen, and a hit man deals its recent-shot damage to units on foot
// (HITMAN_RECENT_SHOT_MIN_DAMAGE..MAX in character/combat.ts, not its UNIT_TYPES row's). lastShotTime starts at 0, so
// every unit also counts as having fired recently during the game's first RECENT_SHOT_HOURS.
const RECENT_SHOT_HOURS = 30;
// Game hours a disguise lasts.
const DISGUISE_HOURS = 60;
// Game weeks (getMinutesPerWeek() each) between two CHARACTER_EVENT.MONTH_OF_SERVICE events: a month of service,
// counted in monthsServed (which nothing reads).
const SERVICE_MONTH_WEEKS = 4;
// exposedTime of a unit never exposed (the constructor's value): -(SEEN_VISIBLE_MINUTES + 1), so isExposed is 0 at
// time 0.
const NEVER_EXPOSED_TIME = -62;
// lastVoiceTick before the first order voice (the constructor's value, in milliseconds): far enough in the past that
// the first order plays the normal voice, not the "hurry" one (QUICK_ORDER_WINDOW_MS). The compare is signed, so while
// the tick count is between 2^31 and 2^32 (about 24.9 to 49.7 days after the machine started) the first order plays
// the "hurry" voice.
const NO_VOICE_YET_TICK = -1000;
// Fraction of the maximum hit points healed per heal tick (float32 0.1).
const HEAL_FRACTION = 0.10000000149011612;
// Hit chance factor when shooting from a car (float32 0.2).
const CAR_HIT_CHANCE_FACTOR = 0.20000000298023224;
// Mouse hit-test height of a unit (getPickHeight): how far above its cell's screen position, in pixels, a click still
// picks it (the pick walk in gameScreen/mapView.ts), and how far below a rubber band's bottom edge a unit's position
// may lie and still be selected by it (gameScreen/mouse.ts).
const UNIT_PICK_HEIGHT = 30;
// Dying units: the vision radius is visionRadius multiplied by (DEATH_END_STATE - actionState) / DEATH_STATE_SPAN
// (float32), which falls from 1 at ACTION_STATE.DYING_FIRST towards 0 at ACTION_STATE.GONE (27; the span is 15).
const DEATH_END_STATE = ACTION_STATE.GONE;
const DEATH_STATE_SPAN = ACTION_STATE.GONE - ACTION_STATE.DYING_FIRST;

// Per-type sounds and sprites, indexed by unit type 0..12 (types outside the table use `other`). Each is a switch on a
// jump table in the original (the case blocks' addresses noted).
export interface TypeTable {
    readonly byType: readonly number[];
    readonly other: number;
}
/** The entry of a TypeTable for a unit type. */
export function forType(table: TypeTable, type: number): number {
    return type >= 0 && type < table.byType.length ? table.byType[type] : table.other;
}
// paySalaryAndHeal: the voice of the local player's unit leaving unpaid (the *Resign.wav files; types 0, 5, 6, 7, 10
// and the others use the thug's). A switch on a jump table for types 0..11 in the original.
const RESIGN_SOUNDS: TypeTable = {
    byType: [
        SOUND.THUG_RESIGN, SOUND.PISTOL_RESIGN, SOUND.THOMPSON_RESIGN, SOUND.BOMBMAN_RESIGN, SOUND.SNIPER_RESIGN,
        SOUND.THUG_RESIGN, SOUND.THUG_RESIGN, SOUND.THUG_RESIGN, SOUND.SHOTGUN_RESIGN, SOUND.HITMAN_RESIGN, SOUND.THUG_RESIGN,
        SOUND.THIEF_RESIGN,
    ],
    other: SOUND.THUG_RESIGN,
};
// getPortraitSprite (0x42eb8d..0x42ebfb). USE_SPRITE_ID: the unit's current sprite (getSpriteId).
const USE_SPRITE_ID = -1;
const PORTRAIT_SPRITES: TypeTable = {
    byType: [0xdaf, 0xdae, 0xdad, 0xdb0, 0xd93, 0xdb2, USE_SPRITE_ID, 0xdb9, 0xae6, 0xd94, USE_SPRITE_ID, 0xdb1, 0xdbb],
    other: USE_SPRITE_ID,
};

/** The game time at which the unit's disguise runs out: DISGUISE_HOURS after disguiseStartTime. */
export function disguiseEndTime(character: CCharacter): number {
    return (Math.imul(getMinutesPerHour(), DISGUISE_HOURS) + character.disguiseStartTime) | 0;
}

/** The game time until which the unit counts as having fired recently: RECENT_SHOT_HOURS after its last shot. */
export function recentShotWindowEnd(character: CCharacter): number {
    const shotWindow = (Math.imul(getMinutesPerHour(), RECENT_SHOT_HOURS)) >>> 0;
    return addGameTime(character.lastShotTime.value, shotWindow);
}

export class CCharacter extends CMobileObject {
    unitName = "";                               // +0x3c int8[100]
    salary = 0;                                  // +0xa0
    carriedMoney = 0;                            // +0xa4
    currentCommand: CUnitOrderCommand | 0 = 0;   // +0xa8
    monthsServed = 0;                            // +0xac int16
    unitType = 0;                                // +0xb0 UNIT_TYPE, an index into UNIT_TYPES
    unusedB4 = 0;                                // +0xb4 only ever set to 0, never read
    orderTarget: CMapObject | 0 = 0;             // +0xb8
    actionState = 0;                             // +0xbc ACTION_STATE
    orderMode = 0;                               // +0xc0 ORDER_MODE
    isAutoTargeting = 0;                         // +0xc4
    attackTickCount = 0;                         // +0xc8 int16
    fireAnimCounter = 0;                         // +0xca int16
    lastHitTime = new CGameTimeValue();          // +0xcc CGameTimeValue
    lastShotTime = new CGameTimeValue();         // +0xd0 CGameTimeValue
    disguiseStartTime = 0;                       // +0xd4
    exposedTime = 0;                             // +0xd8
    idleFidgetCount = 0;                         // +0xdc int16
    lastVoiceTick = 0;                           // +0xe0
    // Allocated by the constructor: (2R+1)^2 bytes for the maximum vision radius R
    visionMask: Uint8Array = NULL;               // +0xe4
    visionCenterX = 0;                           // +0xe8 int16
    visionCenterY = 0;                           // +0xea int16
    visionMaskRadius = 0;                        // +0xec int16
    isActive = 0;                                // +0xf0
    shotEffectFrame = 0;                         // +0xf4 SHOT_EFFECT
    aiControlDisabled = 0;                       // +0xf8 int16

    // ---- Construction and timer events ----

    // Original: sub_42a150 at 0x42a150
    /** Constructor (CCharacter). */
    initCharacter(world: CWorld, host: CRoad, type: number, player: CPlayer): this {
        this.initMobileObject(world, host);
        this.lastHitTime.clearValue();
        this.lastShotTime.clearValue();
        setClass(this, CCharacter);
        // command button labels from the string table
        G.commandLabelGoTo = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0);
        G.commandLabelAttack = G.stringTable.getString(TEXT_GROUP.CHARACTER, 1);
        G.commandLabelExtort = G.stringTable.getString(TEXT_GROUP.CHARACTER, 3);
        G.commandLabelStandGround = G.stringTable.getString(TEXT_GROUP.CHARACTER, 4);
        // never read: no button carries FRENZY
        G.commandLabelFrenzy = G.stringTable.getString(TEXT_GROUP.CHARACTER, 5);
        G.commandLabelForceGoTo = G.stringTable.getString(TEXT_GROUP.CHARACTER, 6);
        G.commandLabelForceAttack = G.stringTable.getString(TEXT_GROUP.CHARACTER, 7);
        G.commandLabelEmpty = "";
        G.commandLabelPatrol = G.stringTable.getString(TEXT_GROUP.CHARACTER, 8);
        G.commandLabelUnload = G.stringTable.getString(TEXT_GROUP.CHARACTER, 9);
        G.commandLabelDisguise = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0xa);
        G.commandLabelAskCopsToArrest = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0xb);
        G.commandLabelPaySnitch = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0xc);
        if (type !== UNIT_TYPE.COLLECTOR) {
            const name = world.pickUniqueRandomName(NAME_KIND.GANGSTER, player);
            CCharacter.prototype.setUnitName.call(this, name);
        } else {
            const name = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0xd);   // "Collector"
            CCharacter.prototype.setUnitName.call(this, name);
        }
        this.unitType = type | 0;
        // salary from the unit-type table
        this.salary = UNIT_TYPES[type].salary;
        this.carriedMoney = 0;
        this.currentCommand = 0;
        this.owner = player;
        this.mobileCellPos = this.hostObject.getPosition() | 0;
        this.hostObject.addOccupant(this);
        this.monthsServed = 0;
        this.hitPoints = UNIT_TYPES[this.unitType].maxHitPoints;
        this.unusedB4 = 0;
        this.orderTarget = 0;
        this.actionState = ACTION_STATE.STANDING;
        this.orderMode = CCharacter.prototype.getDefaultOrderMode.call(this) | 0;
        this.isAutoTargeting = 1;
        this.attackTickCount = 0;
        const width = 2 * int16(CCharacter.prototype.getMaxVisionRadius.call(this)) + 1;
        const height = 2 * int16(CCharacter.prototype.getMaxVisionRadius.call(this)) + 1;
        const n = Math.imul(width, height) >>> 0;
        // the vision mask, (2R+1)^2 bytes for the maximum vision radius R
        this.visionMask = new Uint8Array(n);
        this.visionCenterX = -1;
        this.visionCenterY = -1;
        this.visionMaskRadius = 0;
        this.fireAnimCounter = 0;
        this.idleFidgetCount = 0;
        this.lastVoiceTick = NO_VOICE_YET_TICK;
        this.lastHitTime.setValue((-10) >>> 0);
        this.lastShotTime.setValue(0);
        this.disguiseStartTime = (-Math.imul(getMinutesPerHour(), DISGUISE_HOURS) - 1) | 0;
        this.exposedTime = NEVER_EXPOSED_TIME;
        this.isActive = 1;
        this.shotEffectFrame = SHOT_EFFECT.NONE;
        this.aiControlDisabled = 0;
        return this;
    }

    // Original: sub_42a438 at 0x42a438
    /** Returns default order mode: ORDER_MODE.PASSIVE for a UNIT_TYPE.TERRORIST, else ORDER_MODE.DEFAULT. */
    getDefaultOrderMode() {
        return this.unitType === UNIT_TYPE.TERRORIST ? ORDER_MODE.PASSIVE : ORDER_MODE.DEFAULT;
    }

    // Original: sub_42a477 at 0x42a477
    /**
     * Schedules the first PAY_SALARY and MONTH_OF_SERVICE events and joins WORLD_LIST.CHARACTERS (and the local
     * player's WORLD_LIST.LOCAL_CHARACTERS).
     */
    onAddedToWorld() {
        super.onAddedToWorld();
        scheduleAfter(this.world, this, CHARACTER_EVENT.PAY_SALARY, 1);
        const now = this.world.getGameTimeValue();
        scheduleFrom(this.world, this, CHARACTER_EVENT.MONTH_OF_SERVICE, now,
            SERVICE_MONTH_WEEKS * getMinutesPerWeek());
        this.world.addToCategoryList(this, WORLD_LIST.CHARACTERS);
        if ((this.owner as CPlayer).isPlayer()) {
            this.auxFlag = 1;
        }
        if (this.isOwnedByLocalPlayer()) {
            this.world.addToCategoryList(this, WORLD_LIST.LOCAL_CHARACTERS);
            this.auxFlag = 1;
        }
    }

    // Original: sub_42a8c0 at 0x42a8c0
    /**
     * Cancels the current command.
     *
     * The original calls CGameObject's version (sub_414f55) directly and so skips CMapObject.onRemovedFromWorld:
     * removing a selected unit sends no NOTIFY.SELECTION_REMOVED. Do not turn this into super.onRemovedFromWorld().
     */
    onRemovedFromWorld() {
        CGameObject.prototype.onRemovedFromWorld.call(this);
        const command = this.currentCommand;
        if (command !== 0) {
            command.cancelCommand();
        }
    }

    // Original: sub_42a535 at 0x42a535
    /**
     * Timer events (16-bit code): CHARACTER_EVENT.PAY_SALARY pays the daily salary and heals (paySalaryAndHeal),
     * MONTH_OF_SERVICE counts a month of service, MOBILE_EVENT.SCAN scans the surroundings, DEATH_ANIMATION advances
     * the death animation; others go to the base class.
     *
     * Always returns 1.
     */
    onTimerEvent(eventCode: number) {
        // (A jump table for codes 1..6 in the original; codes 3, 4 and the others go to the base class.)
        switch (int16(eventCode)) {
            case CHARACTER_EVENT.PAY_SALARY:
                this.paySalaryAndHeal();
                break;
            case CHARACTER_EVENT.MONTH_OF_SERVICE: {
                this.monthsServed = int16(this.monthsServed + 1);
                const now = this.world.getGameTimeValue();
                scheduleFrom(this.world, this, CHARACTER_EVENT.MONTH_OF_SERVICE, now,
                    SERVICE_MONTH_WEEKS * getMinutesPerWeek());
                break;
            }
            case CHARACTER_EVENT.DEATH_ANIMATION: {
                this.actionState = (this.actionState + 1) | 0;
                if (this.actionState >= ACTION_STATE.GONE) {
                    this.world.unregisterObject(this);
                    this.notifyChange(NOTIFY.UNIT_REMOVED);
                    break;
                }
                const now = this.world.getGameTimeValue();
                scheduleFrom(this.world, this, CHARACTER_EVENT.DEATH_ANIMATION, now, getMinutesPerHour());
                break;
            }
            case MOBILE_EVENT.SCAN: {
                if (this.actionState >= ACTION_STATE.GONE) {
                    break;
                }
                this.scanSurroundings();
                scheduleAfter(this.world, this, MOBILE_EVENT.SCAN, getMinutesPerHour());
                break;
            }
            default:
                super.onTimerEvent(eventCode);
                break;
        }
        return 1;
    }

    // Original: sub_42ece0 at 0x42ece0
    /**
     * Returns 1 if the unit may be deleted, 0 if it is inactive.
     *
     * An inactive unit (markForRemoval) is never deleted: its HP is set to 0 and the delete queue, which asks this
     * after removing the entry, drops it.
     */
    canBeDeleted(): 0 | 1 {
        if (this.isActive !== 0) {
            return 1;
        }
        this.hitPoints = 0;
        return 0;
    }

    // Original: sub_42fbc0 at 0x42fbc0
    /** Clears isActive (a retiring collector): the delete queue then drops the unit without deleting it. */
    markForRemoval() {
        this.isActive = 0;
    }

    // ---- Identity ----

    // Original: sub_42f9f0 at 0x42f9f0
    getKind(): number {
        return KIND.CHARACTER;
    }

    // Original: sub_42fac0 at 0x42fac0
    /** Returns the unit type index into the unit stats table. */
    getUnitType() {
        return this.unitType;
    }

    // Original: sub_42fa00 at 0x42fa00
    /** Returns the unit's own name. */
    getTypeName(): string | 0 {
        return this.unitName;
    }

    // Original: sub_42f9c0 at 0x42f9c0
    /** Sets the unit's name (up to 100 chars). */
    setUnitName(name: string | 0) {
        this.unitName = cString(name).slice(0, 100);         // strncpy into char[0x64]
    }

    // Original: sub_42fa20 at 0x42fa20
    getFootprintSize() {
        return 0;
    }

    // ---- Salary and carried money ----

    /** Schedules CHARACTER_EVENT.PAY_SALARY a day (a seventh of a week) from now. */
    private scheduleNextSalary() {
        const now = this.world.getGameTimeValue();
        const weekLen = getMinutesPerWeekIndirect();
        scheduleFrom(this.world, this, CHARACTER_EVENT.PAY_SALARY, now, ((weekLen >>> 0) / DAYS_PER_WEEK) >>> 0);
    }

    /**
     * Pays a day's salary (salary / DAYS_PER_WEEK) and reschedules PAY_SALARY a day later. A unit its owner cannot
     * pay leaves the owner (the local player hears its resign voice); a collector waits a day instead. Then heals 10%
     * of the maximum hit points once a day has passed since the last hit.
     *
     * Split from: CCharacter.onTimerEvent (sub_42a535), the CHARACTER_EVENT.PAY_SALARY case.
     */
    private paySalaryAndHeal() {
        if (this.owner === 0) {
            return;
        }
        if (!this.isAlive()) {
            return;
        }
        const canPay = this.owner.canAfford((this.salary / DAYS_PER_WEEK) | 0);
        if (!canPay) {
            if (this.unitType !== UNIT_TYPE.COLLECTOR) {
                const localPlayer = this.world.getLocalPlayer();
                if (localPlayer === this.owner) {
                    playGameSound(forType(RESIGN_SOUNDS, this.unitType), 0);
                }
                this.setOwner(0);
            } else {
                // a collector: try again later
                this.scheduleNextSalary();
            }
        } else {
            this.owner.spendMoney((this.salary / DAYS_PER_WEEK) | 0);
            this.scheduleNextSalary();
        }
        const maxHp = this.getMaxHitPoints();
        if (maxHp <= uint16(this.hitPoints)) {
            return;
        }
        // Heal 10% of max HP once a day has passed since the last hit.
        const healNow = this.world.getGameTimeValue();
        const dayLen = getMinutesPerDay();
        const healReady = addGameTime(this.lastHitTime.value, dayLen);
        const canHeal = isUnsignedLess(healReady >>> 0, healNow);
        if (!canHeal) {
            return;
        }
        const maxHpInt = this.getMaxHitPoints() | 0;
        const healAmount = crtFtoUint16(mul(fromInt32(maxHpInt), fromDouble(HEAL_FRACTION)));  // truncated to uint16
        // The heal goes to CMapObject's adjustHitPoints, skipping CCharacter's own, which would reset the attack
        // counters and set lastHitTime (which gates the next heal); its collector hurt voice needs the hit points to
        // drop, which a heal never does. Do not turn this into this.adjustHitPoints().
        super.adjustHitPoints(healAmount, 0);
    }

    // Original: sub_42fa80 at 0x42fa80
    /** Returns the unit's salary. */
    getSalary() {
        return this.salary;
    }

    // Original: sub_42faa0 at 0x42faa0
    /** Sets the unit's salary. */
    setSalary(salary: number) {
        this.salary = salary | 0;
    }

    // Original: sub_42fb60 at 0x42fb60
    /** Returns money the unit is carrying. */
    getCarriedMoney() {
        return this.carriedMoney;
    }

    // Original: sub_42fb80 at 0x42fb80
    /** Adds amount to the carried money. */
    addCarriedMoney(amount: number) {
        this.carriedMoney = (this.carriedMoney + amount) | 0;
    }

    // Original: sub_42fba0 at 0x42fba0
    /** Resets carried money to zero. */
    clearCarriedMoney() {
        this.carriedMoney = 0;
    }

    // ---- Movement ----

    // Original: sub_42a9d0 at 0x42a9d0
    /** Starts one step in a DIRECTION (16-bit); returns the step duration. */
    stepInDirection(direction: number, unused: number) {
        const dir = int16(direction);
        switch (dir) {
            case DIRECTION.X_MINUS:
                this.actionState = ACTION_STATE.WALK_X_MINUS;
                this.stepCountdown = int16(getAppTicksPerSecond());
                break;
            case DIRECTION.Y_PLUS:
                this.actionState = ACTION_STATE.WALK_Y_PLUS;
                this.stepCountdown = int16(getAppTicksPerSecond());
                break;
            case DIRECTION.X_PLUS:
                this.actionState = ACTION_STATE.WALK_X_PLUS;
                this.stepCountdown = int16(getAppTicksPerSecond());
                break;
            case DIRECTION.Y_MINUS:
                this.actionState = ACTION_STATE.WALK_Y_MINUS;
                this.stepCountdown = int16(getAppTicksPerSecond());
                break;
            default:
                this.actionState = ACTION_STATE.WALK_Y_PLUS;
                this.stepCountdown = 0;
                break;
        }
        super.stepInDirection(direction, unused);
        return this.getStepDuration();
    }

    // Original: sub_42aa68 at 0x42aa68
    /** Returns per-type movement step delay (UNIT_TYPES[type].stepDuration). */
    getStepDuration() {
        return UNIT_TYPES[this.unitType].stepDuration;
    }

    // ---- Vision and stealth ----

    /** Periodic vision and target scan (character/perception.ts). */
    scanSurroundings() { perception.scanSurroundings(this); }

    // Original: sub_42e385 at 0x42e385
    /**
     * Walking units (actionState 1..4) use one per-type radius, other living units another; a dying unit's
     * radius shrinks with the death animation (never below 1).
     *
     * What the radius drives: the world/vision.ts header.
     */
    getVisionRadius() {
        const state = this.actionState;
        if (state === ACTION_STATE.WALK_Y_MINUS || state === ACTION_STATE.WALK_Y_PLUS || state === ACTION_STATE.WALK_X_MINUS ||
            state === ACTION_STATE.WALK_X_PLUS) {
            return UNIT_TYPES[this.unitType].walkVisionRadius;
        }
        if (this.actionState < ACTION_STATE.DYING_FIRST) {
            return UNIT_TYPES[this.unitType].visionRadius;
        }
        let scaled = sub(fromDouble(DEATH_END_STATE), fromInt32(this.actionState));   // 27 - actionState
        scaled = div(scaled, fromDouble(DEATH_STATE_SPAN));
        const baseRadius = UNIT_TYPES[this.unitType].visionRadius;
        scaled = mul(scaled, fromInt32(baseRadius));
        const radius = crtFtoUint16(scaled);
        if (int16(radius) > 0) {
            return radius;
        }
        return 1;
    }

    // Original: sub_42e420 at 0x42e420
    /**
     * Returns the larger of the two per-type vision radii (visionRadius / walkVisionRadius).
     *
     * Callers use only the low 16 bits of the result.
     */
    getMaxVisionRadius() {
        const maxRadius = UNIT_TYPES[this.unitType].walkVisionRadius;
        if (maxRadius > UNIT_TYPES[this.unitType].visionRadius) {
            // Divergence: the upper 16 bits of the original's result are garbage here; the port returns only the 16-bit
            // value.
            return maxRadius & 0xffff;
        }
        return UNIT_TYPES[this.unitType].visionRadius;
    }

    // Original: sub_42b3c0 at 0x42b3c0
    /**
     * Returns 1 if the unit can be seen: not hidden by a disguise or, for a hit man, by not having fired recently.
     *
     * A disguised unit is visible only within RECENT_SHOT_HOURS of its last shot; a UNIT_TYPE.HITMAN is always
     * treated that way. (The original takes an observer argument that it never reads.)
     */
    isRevealed(): 0 | 1 {
        if (this.unitType === UNIT_TYPE.HITMAN) {
            // fired within the last RECENT_SHOT_HOURS
            const now = this.world.getGameTimeValue();
            const windowEnd = recentShotWindowEnd(this) >>> 0;
            if (!isUnsignedGreater(windowEnd, now)) {
                return 0;
            }
            return 1;
        }
        const now = this.world.getGameTimeValue();
        const disguiseEnd = disguiseEndTime(this);
        if ((now | 0) >= disguiseEnd) {
            return 1;                           // no disguise running
        }
        const windowEnd = recentShotWindowEnd(this);
        // fired within the last RECENT_SHOT_HOURS (the original reads the time again here)
        if (uge(windowEnd, this.world.getGameTimeValue())) {
            return 1;
        }
        return 0;
    }

    // Original: sub_42ec08 at 0x42ec08
    /** Returns 1 if disguised within the last DISGUISE_HOURS and not fired within the last RECENT_SHOT_HOURS. */
    isDisguised(): 0 | 1 {
        const now = this.world.getGameTimeValue();
        const disguiseEnd = disguiseEndTime(this);
        if ((now | 0) >= disguiseEnd) {          // a signed compare in the original
            return 0;
        }
        const readyTime = addGameTime(this.lastShotTime.value, Math.imul(getMinutesPerHour(), RECENT_SHOT_HOURS) >>> 0);
        return ult(readyTime, this.world.getGameTimeValue()) ? 1 : 0;
    }

    // Original: sub_42ec88 at 0x42ec88
    /** Returns 1 while now < exposure time + SEEN_VISIBLE_MINUTES (61), i.e. location revealed. */
    isExposed(): 0 | 1 {
        const now = this.world.getGameTimeValue();
        const deadline = (this.exposedTime + SEEN_VISIBLE_MINUTES) | 0;
        if (now < deadline) {
            return 1;
        }
        return 0;
    }

    // Original: sub_42ecc2 at 0x42ecc2
    /** Sets the exposure timestamp; INFORMANT_EXPOSED_TIME marks a permanent informant. */
    setExposedTime(time: number) {
        this.exposedTime = time | 0;
    }

    // Original: sub_42ced7 at 0x42ced7
    /** Returns 1 if the exposure time is the INFORMANT_EXPOSED_TIME sentinel. */
    isInformant(): 0 | 1 {
        if (this.exposedTime === INFORMANT_EXPOSED_TIME) return 1;
        return 0;
    }

    // ---- Combat ----

    /** Paces the attack, fires through CMapObject.attack when ready, faces the target (character/combat.ts). */
    attack(target: CMapObject): void { combat.attack(this, target); }

    // Original: sub_42bbb0 at 0x42bbb0
    /**
     * Ticks between shots: 1 if fire rate >= 1, else 1/fireRate.
     *
     * f = UNIT_TYPES[type].fireRate (float32): returns 1 if 1.0 <= f, else 1.0 / f truncated to uint16.
     */
    getFireInterval() {
        if (1 <= UNIT_TYPES[this.unitType].fireRate) {
            return 1;
        }
        return crtFtoUint16(div(fromInt32(1), fromDouble(UNIT_TYPES[this.unitType].fireRate)));
    }

    // Original: sub_42bcf7 at 0x42bcf7
    /** Returns per-type game-time delay between shots (UNIT_TYPES[type].reloadTime). */
    getReloadTime() {
        return UNIT_TYPES[this.unitType].reloadTime;
    }

    // Original: sub_42e4f3 at 0x42e4f3
    /** Per-type flag (UNIT_TYPES[type].canFireFromCar); gates attacking while riding in a car. */
    canFireFromCar() {
        return UNIT_TYPES[this.unitType].canFireFromCar;
    }

    /** Returns 1 if the target is in the vision mask, within the type's range and alive (character/combat.ts). */
    isTargetInRange(target: CMapObject | 0): 0 | 1 { return combat.isTargetInRange(this, target); }

    // Original: sub_42c868 at 0x42c868
    /** Returns UNIT_TYPES[type].fireRate (float32) truncated to uint16. */
    getShotsPerAttack() {
        return crtFtoUint16Of(UNIT_TYPES[this.unitType].fireRate);
    }

    /** Minimum damage against the target; a hit man's fixed value after a recent shot (character/combat.ts). */
    getMinDamage(target: CMapObject) { return combat.getMinDamage(this, target); }

    /** Maximum damage against the target; a hit man's fixed value after a recent shot (character/combat.ts). */
    getMaxDamage(target: CMapObject) { return combat.getMaxDamage(this, target); }

    // Original: sub_42ca30 at 0x42ca30
    /**
     * Returns the unit type's hitChance.
     *
     * distance is never read. Shooting from a car scales the value by 0.2.
     */
    getHitChance(distance: number) {
        const host = this.getHostObject();
        if (host.getKind() === KIND.CHARACTER) {
            const hitChance = UNIT_TYPES[this.unitType].hitChance;
            return crtFtoUint16(mul(fromInt32(hitChance), fromDouble(CAR_HIT_CHANCE_FACTOR)));
        }
        return UNIT_TYPES[this.unitType].hitChance;
    }

    // Original: sub_42cab0 at 0x42cab0
    getAttackRadius() {
        return UNIT_TYPES[this.unitType].attackRadius;
    }

    // Original: sub_42cad0 at 0x42cad0
    getScatterChance() {
        return UNIT_TYPES[this.unitType].scatterChance;
    }

    // Original: sub_42ca90 at 0x42ca90
    getMaxHitPoints() {
        return UNIT_TYPES[this.unitType].maxHitPoints;
    }

    // Original: sub_42fb20 at 0x42fb20
    /** Sets current hit points (16-bit). */
    setCurrentHp(hp: number) {
        const value = hp & 0xffff;
        this.hitPoints = value;
    }

    /** Takes damage or healing, resets the attack counters, records the hit time (character/combat.ts). */
    adjustHitPoints(delta: number, source: CMapObject | 0) { combat.adjustHitPoints(this, delta, source); }

    // Original: sub_42e454 at 0x42e454
    /**
     * Returns 1 while attacking (actionState 5..8) or when the last hit is no older than one game hour
     * (getMinutesPerHour()), else 0.
     */
    isInCombat(): 0 | 1 {
        const state = this.actionState;
        if (state === ACTION_STATE.ATTACK_Y_MINUS || state === ACTION_STATE.ATTACK_X_PLUS || state === ACTION_STATE.ATTACK_Y_PLUS ||
            state === ACTION_STATE.ATTACK_X_MINUS) {
            return 1;
        }
        const expireTime = addGameTime(this.lastHitTime.value, getMinutesPerHour());
        const now = this.world.getGameTimeValue();
        if (ult(expireTime, now)) {
            return 0;
        }
        return 1;
    }

    // Original: sub_42b6f0 at 0x42b6f0
    /** Returns 1 if another object in the cell is in combat (isInCombat). */
    isCombatInCell(cellObject: CStaticObject): 0 | 1 {
        const list = cellObject.getOccupantList();
        let unit = list.seek(LIST_OP.FIRST, 0);
        if (unit === 0) {
            return 0;
        }
        while (unit !== 0) {
            if (unit !== this && unit.isInCombat()) {
                return 1;
            }
            unit = list.seek(LIST_OP.NEXT, 0);
        }
        return 0;
    }

    /** Death: sound, carried money to the killer's owner, the death animation (character/combat.ts). */
    onDestroyed(killer: CMapObject | 0): void { combat.onDestroyed(this, killer); }

    /** Zeroes HP, cancels the command, posts NOTIFY.UNIT_REMOVED, leaves the world (character/combat.ts). */
    arrest() { combat.arrest(this); }

    /**
     * Arrests the unit (arrest): the vtable slot +0x1a0, which CCharacter fills with arrest.
     *
     * CCop.arrestTarget calls it through the slot with a stray argument, which arrest never reads. No cop is ever
     * created (see CPoliceStation), so this never runs.
     */
    arrestSlot(unusedArg: number) {
        this.arrest();
    }

    // ---- Orders and HUD commands ----

    // Original: sub_42a890 at 0x42a890
    /** Sets the current command and clears unusedB4; a non-zero command also clears orderTarget. */
    setCurrentCommand(command: CUnitOrderCommand | 0) {
        this.currentCommand = command;
        this.unusedB4 = 0;
        if (this.currentCommand !== 0) {
            this.orderTarget = 0;
        }
    }

    // Original: sub_42fa30 at 0x42fa30
    getCurrentCommand() {
        return this.currentCommand;
    }

    // Original: sub_42fae0 at 0x42fae0
    /** Sets the behaviour/order mode used by the vision/target scan. */
    setOrderMode(mode: number) {
        this.orderMode = mode | 0;
    }

    // Original: sub_42fb00 at 0x42fb00
    /** Sets the order/attack target object. */
    setOrderTarget(target: CMapObject | 0) {
        this.orderTarget = target;
    }

    // Original: sub_42fbe0 at 0x42fbe0
    /** Sets aiControlDisabled (scenario flag; nonzero makes AI skip ordering this unit). */
    setAiControlDisabled(disabled: number) {
        const value = disabled & 0xffff;
        this.aiControlDisabled = int16(value);
    }

    // Original: sub_42fc00 at 0x42fc00
    /** Returns aiControlDisabled; AI gives no orders to units with it set. */
    isAiControlDisabled() {
        // Divergence: the upper 16 bits of the original's result are garbage here; the port returns the int16 field
        // value.
        return this.aiControlDisabled;
    }

    /** Runs a HUD command that needs no target cell (character/commands.ts). */
    issueHudCommand(commandId: number) { commands.issueHudCommand(this, commandId); }

    /** Returns 1 if the cell holds an HQ, business or unit of another owner, allied or not (character/commands.ts). */
    isEnemyAt(pos: PackedPos): 0 | 1 { return commands.isEnemyAt(this, pos); }

    /** Runs an armed HUD command at a map cell (character/commands.ts). */
    issueHudCommandAtCell(commandId: number, cellPos: PackedPos) { commands.issueHudCommandAtCell(this, commandId, cellPos); }

    /** A UNIT_COMMAND a player sends this unit: stand ground, disguise, arrest, buy (character/commands.ts). */
    onObjectAction(commandId: number, sender: CPlayer | 0) { commands.onObjectAction(this, commandId, sender); }

    /**
     * The default order on a clicked object; the modifier picks the forced one (character/commands.ts, which also
     * says why a car ignores most of these orders).
     */
    issueOrderOnTarget(target: CMapObject, modifier: number) { commands.issueOrderOnTarget(this, target, modifier); }

    /** Returns 1 if the given command id may be executed by this unit now (character/commands.ts). */
    canExecuteCommand(commandId: number): 0 | 1 { return commands.canExecuteCommand(this, commandId); }

    /** Returns 1 if the command panel shows the button for this command id (character/commands.ts). */
    hasCommandButton(commandId: number): 0 | 1 { return commands.hasCommandButton(this, commandId); }

    /** Returns 1 if the HUD command needs a target cell (see CMapObject.needsTargetCell) (character/commands.ts). */
    needsTargetCell(commandId: number): 0 | 1 { return commands.needsTargetCell(this, commandId); }

    /** Plays the unit's voice for a SOUND_EVENT (character/commands.ts). */
    playEventSound(eventId: number) { commands.playEventSound(this, eventId); }

    // ---- Info panel ----

    /** Fills the HUD buttons and portrait of the info panel for this unit (character/commands.ts). */
    drawInfoPanel(surface: CTileSet, shiftHeld: number) { commands.drawInfoPanel(this, surface, shiftHeld); }

    /** Fills the HUD buttons of the group panel for this unit (character/commands.ts). */
    drawGroupPanel(surface: CTileSet, shiftHeld: number) { commands.drawGroupPanel(this, surface, shiftHeld); }

    // Original: sub_42eb70 at 0x42eb70
    /** Portrait sprite per unit type (a jump table in the original); types 6, 10 and unknown ones use getSpriteId(). */
    getPortraitSprite() {
        const portrait = forType(PORTRAIT_SPRITES, this.unitType);
        if (portrait === USE_SPRITE_ID) {
            return this.getSpriteId();
        }
        return portrait;
    }

    // ---- Drawing and animation ----

    /** Sprite index for the current state (character/sprites.ts). */
    getSpriteId() { return sprites.getSpriteId(this); }

    // Original: sub_42e610 at 0x42e610
    /**
     * Animation class of the current state (ANIMATION_KIND): WALKING (or any other state with a command),
     * ATTACKING, STANDING (or any other state without a command), DYING.
     */
    getAnimationKind() {
        // (A jump table for states 0..8 in the original.)
        const state = this.actionState;
        if (state === ACTION_STATE.STANDING) {
            return ANIMATION_KIND.STANDING;
        }
        if (state >= ACTION_STATE.WALK_Y_MINUS && state <= ACTION_STATE.WALK_X_MINUS) {
            return ANIMATION_KIND.WALKING;
        }
        if (state >= ACTION_STATE.ATTACK_Y_MINUS && state <= ACTION_STATE.ATTACK_X_MINUS) {
            return ANIMATION_KIND.ATTACKING;
        }
        if (state >= ACTION_STATE.DYING_FIRST && state < ACTION_STATE.GONE) {
            return ANIMATION_KIND.DYING;
        }
        return this.currentCommand !== 0 ? ANIMATION_KIND.WALKING : ANIMATION_KIND.STANDING;
    }

    /** Animation tick (character/animation.ts). */
    advanceAnimation(tileSet: CTileSet, force: number): void { animation.advanceAnimation(this, tileSet, force); }

    /** Draws the unit at (drawX, drawY) (character/animation.ts). */
    drawMobile(tileSet: CTileSet, drawX: number, drawY: number, animate: number) { animation.drawMobile(this, tileSet, drawX, drawY, animate); }

    // Original: sub_42e511 at 0x42e511
    /**
     * Draw offset for the walk direction.
     *
     * (The original stores the offsets through pointers.)
     */
    getDrawOffset(fromOwnCell: number): { dx: number; dy: number } {
        let dx = 0;
        let dy = 0;
        // The step offset shrinks as stepCountdown runs down: 20 px in x and 10 px in y per step.
        const offX = (Math.imul(this.stepCountdown, 20) / getAppTicksPerSecond()) | 0;
        const offY = (Math.imul(this.stepCountdown, 10) / getAppTicksPerSecond()) | 0;
        // Walking states 1..4 (a jump table in the original); other states have no offset.
        switch (this.actionState) {
            case ACTION_STATE.WALK_X_MINUS:
                dx = offX;
                dy = offY;
                if (fromOwnCell !== 0) break;
                if (offX <= 10) break;
                dx = (dx - 20) | 0;
                dy = (dy - 10) | 0;
                break;
            case ACTION_STATE.WALK_Y_PLUS:
                dx = offX;
                dy = (-offY) | 0;
                if (fromOwnCell !== 0) break;
                if (offX <= 10) break;
                dx = (dx - 20) | 0;
                dy = (dy + 10) | 0;
                break;
            case ACTION_STATE.WALK_X_PLUS:
                dx = (-offX) | 0;
                dy = (-offY) | 0;
                if (fromOwnCell !== 0) break;
                if (offX <= 10) break;
                dx = (dx + 20) | 0;
                dy = (dy + 10) | 0;
                break;
            case ACTION_STATE.WALK_Y_MINUS:
                dx = (-offX) | 0;
                dy = offY;
                if (fromOwnCell !== 0) break;
                if (offX <= 10) break;
                dx = (dx + 20) | 0;
                dy = (dy - 10) | 0;
                break;
            default:
                break;
        }
        return { dx, dy };
    }

    // Original: sub_42e600 at 0x42e600
    getPickHeight() {
        return UNIT_PICK_HEIGHT;
    }

}

