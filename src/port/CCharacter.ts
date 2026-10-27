// A gangster or other unit walking the city: movement, combat, orders, vision, animation and its HUD panel
// (base CMobileObject). Cell positions are packed: low 16 bits x, high 16 bits y. Per-type stats are read
// from UNIT_TYPES (gameData.ts); many switches dispatch on the original's jump-table targets (the *_JUMP_TABLE
// arrays below).
// Original: vtable 0x485320, size 0xfc.
// <imports>
import { G } from "../runtime/globals.ts";
import { highInt16, idiv32, int16, irem32, pack16, rd16s, setLo16, uge, ugt, uint16, ule, ult, wr32 } from "../runtime/mem.ts";
import { div, fromDouble, fromInt32, mul, sub, toFloat32, x87Le, x87Lt, x87LtOrUnordered } from "../runtime/x87.ts";
import { clearGameHudButton, playGameSound, postGameMessage, setGameHudButton } from "./app.ts";
import { CBoardCarCommand, CExtortCommand, CGameObject, CMobileObject, CObjectActionCommand, CPatrolCommand, CPoliceArrestCommand, CPtr, CStealCommand, CUnitOrderCommand, MOBILE_EVENT, ORDER_ACTION, randomBelow, setClass } from "./classes.ts";
import { cString, crtFtoUint16, format } from "./crt.ts";
import { COMMAND_BUTTON_SPRITES, COMMAND_HOTKEYS, UNIT_TYPES } from "./gameData.ts";
import { addGameTime, getAppTicksPerSecond, getBaseTimeInterval, getMinutesPerDay, getMinutesPerWeek, getMinutesPerWeekIndirect, readTickCount } from "./gameTime.ts";
import { HUD_PORTRAIT, HUD_SPRITE, UNIT_COMMAND } from "./hudIds.ts";
import { BUSINESS_CATEGORY, FACTORY_ID, FAVOUR, KIND, LIST_OP, MESSAGE_KIND, NOTIFY, RELATION, STRUCTURE_KIND, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { isUnsignedGreater, isUnsignedLess } from "./math.ts";
import { tickRandomCountdown } from "./random.ts";
import { SOUND } from "./soundIds.ts";
import { formatNumberWithSpaces } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
// </imports>
import type { CBusinessBuilding, CCityBlock, CLocalPlayer, CMapObject, CPlayer, CRoad, CStaticObject, CTileSet, CWorld } from "./classes.ts";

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
export const INFORMANT_EXPOSED_TIME = 0x1e8480;

// Source of truth: the actionState stores (stepInDirection, attack, onDestroyed, the DEATH_ANIMATION event) and its
// readers (getSpriteId, getVisionRadius, isUnderAttack, getAnimationKind). Directions are map axes: stepInDirection's
// directions 0..3 move by x - 1, y + 1, x + 1, y - 1. An attack state is the walk state of the same facing + 4.
// States 9..0xb are never set.
/** Values of CCharacter.actionState: standing, walking or attacking (with the facing), dying or gone. */
export const ACTION_STATE = {
    /** Standing: set by the constructor and when a scan finds nothing to do. */
    STANDING: 0,
    /** Walking towards y - 1 (direction 3). */
    WALK_Y_MINUS: 1,
    /** Walking towards x + 1 (direction 2). */
    WALK_X_PLUS: 2,
    /** Walking towards y + 1 (direction 1, and any direction outside 0..3). */
    WALK_Y_PLUS: 3,
    /** Walking towards x - 1 (direction 0). */
    WALK_X_MINUS: 4,
    /** Attacking a target at smaller y (also a target in the same cell). */
    ATTACK_Y_MINUS: 5,
    /** Attacking a target at larger x. */
    ATTACK_X_PLUS: 6,
    /** Attacking a target at larger y. */
    ATTACK_Y_PLUS: 7,
    /** Attacking a target at smaller x. */
    ATTACK_X_MINUS: 8,
    /** First state of the death animation (onDestroyed); it advances one state per base time interval. */
    DYING_FIRST: 0xc,
    /** The death animation is over and the unit has been unregistered. */
    GONE: 0x1b,
} as const;

// Source of truth: the orderMode stores (getDefaultOrderMode, CUnitOrderCommand's execute, scanSurroundings) and its
// readers in scanSurroundings.
/** Values of CCharacter.orderMode: how the unit picks fights on its own when it has no order to follow. */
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

// Game hours (getBaseTimeInterval() each) after its last shot during which a unit counts as having fired recently: a
// disguised unit (and a hit man, always) can be seen, and a hit man deals fixed damage to units on foot.
const RECENT_SHOT_HOURS = 0x1e;
// Game hours a disguise lasts.
const DISGUISE_HOURS = 0x3c;
// What a rival pays to buy an informant (UNIT_COMMAND.PAY_SNITCH).
const SNITCH_PRICE = 0x30d40;
// Fraction of the maximum hit points healed per heal tick (float32 0.1).
const HEAL_FRACTION = 0.10000000149011612;
// Initial "nearest so far" distance of the target searches (float32).
const FAR_DISTANCE = 10000;
// Distance up to which a unit in ORDER_MODE.DEFAULT (and a terrorist against a cadillac) attacks (float32).
const CLOSE_ATTACK_DISTANCE = 5;
// Hit chance factor when shooting from a car (float32 0.2).
const CAR_HIT_CHANCE_FACTOR = 0.20000000298023224;
// Dying units: the vision radius shrinks by (DEATH_END_STATE - actionState) / DEATH_STATE_SPAN (float32).
const DEATH_END_STATE = 27;
const DEATH_STATE_SPAN = 15;
// Direction table copied onto the stack (4 dwords; as int16: dy = 0, 1, 0, -1, then dx = -1, 0, 1, 0).
const DIR_TABLE_DWORDS = [0x10000, 0xffff0000, 0xffff, 0x1];
// Shot sound per unit type 0..12.
const UNIT_SHOT_SOUNDS = [
    SOUND.HIT, SOUND.GUN, SOUND.MACHGUN, SOUND.BANG, SOUND.RIFLE, SOUND.CAR_GO, SOUND.MACHGUN, SOUND.HIT,
    SOUND.SHOTGUN, SOUND.HITMAN, SOUND.HITMAN, SOUND.HIT, SOUND.HIT
];

// Attack animation frames per unit-type group, indexed [ticksPerSecond][animFrame]; ticksPerSecond is always 3..10
// (CApp clamps it), animFrame 0..9.
const ATTACK_FRAMES_TYPE0 = [
    [], [], [],   // 0..2 never occur
    [1, 3, 4, 0, 0, 0, 0, 0, 0, 0],   // 3
    [0, 2, 3, 4, 0, 0, 0, 0, 0, 0],   // 4
    [0, 1, 2, 3, 4, 0, 0, 0, 0, 0],   // 5
    [0, 1, 2, 3, 4, 5, 0, 0, 0, 0],   // 6
    [0, 0, 1, 2, 3, 4, 5, 0, 0, 0],   // 7
    [0, 0, 1, 2, 3, 3, 4, 5, 0, 0],   // 8
    [0, 0, 1, 2, 3, 3, 4, 5, 5, 0],   // 9
    [0, 0, 1, 2, 2, 3, 3, 4, 5, 5],   // 10
];
const ATTACK_FRAMES_TYPE1 = [
    [], [], [],   // 0..2 never occur
    [0, 2, 3, 0, 0, 0, 0, 0, 0, 0],   // 3
    [0, 1, 2, 3, 0, 0, 0, 0, 0, 0],   // 4
    [0, 1, 1, 2, 3, 0, 0, 0, 0, 0],   // 5
    [0, 0, 1, 1, 2, 3, 0, 0, 0, 0],   // 6
    [0, 0, 1, 1, 1, 2, 3, 0, 0, 0],   // 7
    [0, 0, 1, 1, 1, 2, 2, 3, 0, 0],   // 8
    [0, 0, 0, 1, 1, 1, 2, 2, 3, 0],   // 9
    [0, 0, 0, 1, 1, 1, 2, 2, 3, 3],   // 10
];
const ATTACK_FRAMES_TYPE2 = [
    [], [], [],   // 0..2 never occur
    [0, 4, 9, 0, 0, 0, 0, 0, 0, 0],   // 3
    [0, 4, 7, 9, 0, 0, 0, 0, 0, 0],   // 4
    [0, 3, 4, 7, 9, 0, 0, 0, 0, 0],   // 5
    [0, 2, 4, 6, 7, 9, 0, 0, 0, 0],   // 6
    [0, 2, 3, 4, 6, 7, 9, 0, 0, 0],   // 7
    [0, 2, 3, 4, 5, 6, 7, 9, 0, 0],   // 8
    [0, 1, 2, 3, 4, 5, 6, 7, 9, 0],   // 9
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],   // 10
];
const ATTACK_FRAMES_TYPE9 = [
    [], [], [],   // 0..2 never occur
    [0, 2, 3, 0, 0, 0, 0, 0, 0, 0],   // 3
    [0, 1, 2, 3, 0, 0, 0, 0, 0, 0],   // 4
    [0, 1, 2, 3, 4, 0, 0, 0, 0, 0],   // 5
    [0, 0, 1, 2, 3, 4, 0, 0, 0, 0],   // 6
    [0, 0, 1, 1, 2, 3, 4, 0, 0, 0],   // 7
    [0, 0, 1, 1, 2, 2, 3, 4, 0, 0],   // 8
    [0, 0, 1, 1, 2, 2, 3, 3, 4, 0],   // 9
    [0, 0, 1, 1, 2, 2, 3, 3, 4, 4],   // 10
];
// Death animation frames, indexed [ticksPerSecond][animFrame]; animFrame is reset to 0 at death and stays <= 4.
const DEATH_FRAMES = [
    [], [], [],   // 0..2 never occur
    [0, 1, 1, 1, 1],   // 3
    [0, 1, 1, 1, 1],   // 4
    [0, 0, 1, 1, 1],   // 5
    [0, 0, 1, 1, 1],   // 6
    [0, 0, 1, 1, 1],   // 7
    [0, 0, 0, 1, 1],   // 8
    [0, 0, 0, 1, 1],   // 9
    [0, 0, 0, 1, 1],   // 10
];

// Jump tables of the original's switches (code addresses of the case blocks). Each is indexed as noted; out-of-range
// indexes are caught by the range check before the lookup.
// Indexed by unit type 0..12.
const DEATH_SOUND_JUMP_TABLE = [
    0x42b94d, 0x42baca, 0x42bb25, 0x42bb14, 0x42badb, 0x42b94d, 0x42b94d, 0x42b94d, 0x42baef, 0x42bb03, 0x42b94d,
    0x42bb4a, 0x42bb39,
];
// Indexed by command 0..12.
const ISSUE_COMMAND_JUMP_TABLE = [
    0x42c16b, 0x42c16b, 0x42c16b, 0x42c0f2, 0x42c16b, 0x42c16b, 0x42c16b, 0x42c16b, 0x42c16b, 0x42c16b, 0x42c11b,
    0x42c144, 0x42c144,
];
// Indexed by command 0..8.
const ISSUE_COMMAND_AT_CELL_JUMP_TABLE = [
    0x42c258, 0x42c357, 0x42c445, 0x42c4a4, 0x42c41a, 0x42c3be, 0x42c3ec, 0x42c4a4, 0x42c470,
];
// Indexed by unit type - 1 (unit types 1..12).
const SELECT_VOICE_OWN_JUMP_TABLE = [
    0x42d1b5, 0x42d1f3, 0x42d1a7, 0x42d1d4, 0x42d204, 0x42d23a, 0x42d23a, 0x42d1c3, 0x42d1e5, 0x42d23a, 0x42d226,
    0x42d215,
];
// Indexed by unit type 0..12.
const SELECT_VOICE_JUMP_TABLE = [
    0x42cfdf, 0x42cf5c, 0x42cf95, 0x42cfa9, 0x42cf81, 0x42cfdf, 0x42cfdf, 0x42cfdf, 0x42cf6d, 0x42cfa9, 0x42cfdf,
    0x42cfcb, 0x42cfba,
];
// Indexed by unit type 0..11.
const ORDER_VOICE_QUICK_JUMP_TABLE = [
    0x42d0a8, 0x42d06c, 0x42d058, 0x42d047, 0x42d022, 0x42d0a8, 0x42d0a8, 0x42d0a8, 0x42d080, 0x42d036, 0x42d0a8,
    0x42d094,
];
// Indexed by unit type 0..12.
const ORDER_VOICE_JUMP_TABLE = [
    0x42d162, 0x42d0e3, 0x42d124, 0x42d0d2, 0x42d105, 0x42d135, 0x42d162, 0x42d162, 0x42d0f4, 0x42d116, 0x42d162,
    0x42d151, 0x42d143,
];
// Indexed by command 0..8.
const COMMAND_ENABLED_JUMP_TABLE = [
    0x42d8c3, 0x42d8c3, 0x42d8c3, 0x42d8ba, 0x42d8c3, 0x42d8c3, 0x42d8c3, 0x42d8ba, 0x42d8c3,
];
// getSpriteId's sprite tables, one per jump table of the original (its address noted), indexed by unit type. A type
// past the end of `byType` (or negative) uses `other`. An entry is a sprite id, a [withMoney, withoutMoney] pair
// picked by carriedMoney, CADILLAC (the facing sprite from cadillacSpriteId) or, in IDLE_SPRITES only,
// USE_WALK_SPRITE.
type SpriteEntry = number | readonly [withMoney: number, withoutMoney: number];
interface SpriteTable {
    readonly byType: readonly SpriteEntry[];
    readonly other: number;
}
/** How the local player sees a unit: its own (or a disguised unit), an ally's or an enemy's. */
type SpriteView = "own" | "ally" | "enemy";
const CADILLAC = -1;
const USE_WALK_SPRITE = -2;   // the collector without an order is drawn with its walking sprite
// First of the cadillac's four facing sprites, per view.
const CADILLAC_SPRITES: Record<SpriteView, number> = { own: 0xaeb, ally: 0xaf3, enemy: 0xaef };
// Dying units (actionState 0xc..0x1a).
const DEATH_SPRITES: Record<SpriteView, SpriteTable> = {
    own: {   // 0x42e280
        byType: [0x9fe, 0x9ff, 0xa6f, 0xa70, 0xa71, CADILLAC, 0xaeb, [0x9fc, 0x9fd], 0xaac, 0xaaf, 0x9fd, [0x9fc, 0x9fd], 0xdce],
        other: 0x9fd,
    },
    ally: {   // 0x42dd5a
        byType: [0xa26, 0xa27, 0xa75, 0xa76, 0xa77, CADILLAC, 0xaf3, [0xa24, 0xa25], 0xaae, 0xab1, 0xa25, [0xa24, 0xa25]],
        other: 0xa25,
    },
    enemy: {   // 0x42dfcd
        byType: [0xa02, 0xa03, 0xa72, 0xa73, 0xa74, CADILLAC, 0xaef, [0xa00, 0xa01], 0xaad, 0xab0, 0xa01, [0xa00, 0xa01], 0xdcd],
        other: 0xa01,
    },
};
// Living units without an order that are not attacking. The sprite does not depend on the direction.
const IDLE_SPRITES: Record<SpriteView, SpriteTable> = {
    own: {   // 0x42d93e
        byType: [0xa2e, 0xa28, 0xa49, 0xa2b, 0xa58, CADILLAC, 0xaeb, USE_WALK_SPRITE, 0xa9a, 0xa9d, 0xa2e, 0xd8e, 0xdcf],
        other: 0xa2e,
    },
    ally: {   // 0x42da11
        byType: [0xa30, 0xa2a, 0xa4b, 0xa2d, 0xa5a, CADILLAC, 0xaf3, USE_WALK_SPRITE, 0xa9c, 0xa9f, 0xa30, 0xd90, 0xdc7],
        other: 0xa30,
    },
    enemy: {   // 0x42da4a
        byType: [0xa2f, 0xa29, 0xa4a, 0xa2c, 0xa59, CADILLAC, 0xaef, USE_WALK_SPRITE, 0xa9b, 0xa9e, 0xa2f, 0xd8f, 0xdd0],
        other: 0xa2f,
    },
};
// Units with an order (or idle collectors): first of the four walking sprites, the direction (0..3) is added.
const WALK_SPRITES: Record<SpriteView, SpriteTable> = {
    own: {   // 0x42da86; 0x23 and 0x27 are what the original adds (byte-checked)
        byType: [0x23, 0x9dc, 0x27, 0x9e4, 0x9b8, 0xaeb, 0xaeb, [0x9d4, 0x9f4], 0xa82, 0xa8e, 0x23, [0x9d4, 0x9f4], 0xdbe],
        other: 0x23,
    },
    ally: {   // 0x42e332 (ally side)
        byType: [0xa04, 0xa14, 0xa08, 0xa18, 0xa0c, 0xaf3, 0xaf3, [0xa10, 0xa20], 0xa8a, 0xa96, 0xa04, [0xa10, 0xa20], 0xdc2],
        other: 0xa04,
    },
    enemy: {   // 0x42e332 (enemy side)
        byType: [0x9bc, 0x9e0, 0x9c0, 0x9e8, 0x9c4, 0xaef, 0xaef, [0x9d8, 0x9f8], 0xa86, 0xa92, 0x9bc, [0x9d8, 0x9f8], 0xdc2],
        other: 0x9bc,
    },
};
// Attacking units (actionState 5..8): first of the four attack sprites, the direction (0..3) is added.
const ATTACK_SPRITES: Record<SpriteView, SpriteTable> = {
    own: {   // 0x42df0d
        byType: [0xa31, 0x9ec, 0xa3d, 0x9e4, 0xa4c, 0xaeb, 0xaeb, 0x23, 0xaa0, 0xab4, 0x23, 0xab4],
        other: 0x23,
    },
    ally: {   // 0x42db66
        byType: [0xa39, 0xa1c, 0xa45, 0xa18, 0xa54, 0xaf3, 0xaf3, 0xa04, 0xaa8, 0xabc, 0xa04, 0xabc],
        other: 0xa04,
    },
    enemy: {   // 0x42dbc5
        byType: [0xa35, 0x9f0, 0xa41, 0x9e8, 0xa50, 0xaef, 0xaef, 0x9bc, 0xaa4, 0xab8, 0x9bc, 0xab8],
        other: 0x9bc,
    },
};
const DRAW_OFFSET_JUMP_TABLE = [0x42e5d1, 0x42e5af, 0x42e590, 0x42e573];   // actionState - 1 (0..3)
// Indexed by actionState 0..8.
const ANIMATION_KIND_JUMP_TABLE = [
    0x42e654, 0x42e626, 0x42e626, 0x42e626, 0x42e626, 0x42e62b, 0x42e62b, 0x42e62b, 0x42e62b,
];
// advanceAnimation's idle voices: first of five sounds per unit type 0..11 (a jump table in the original); other
// types use the thug's.
const IDLE_VOICE_SOUNDS = [
    SOUND.THUG_IDLE1, SOUND.PISTOL_IDLE1, SOUND.THOMPSON_IDLE1, SOUND.BOMBMAN_IDLE1, SOUND.SNIPER_IDLE1,
    SOUND.THUG_IDLE1, SOUND.THUG_IDLE1, SOUND.THUG_IDLE1, SOUND.SHOTGUN_IDLE1, SOUND.HITMAN_IDLE1, SOUND.THUG_IDLE1,
    SOUND.THIEF_IDLE1,
];
// Indexed by unit type 0..12.
const PORTRAIT_JUMP_TABLE = [
    0x42eb8d, 0x42ebbf, 0x42ebc9, 0x42eb97, 0x42ebd3, 0x42ebab, 0x42ebfb, 0x42ebe7, 0x42ebb5, 0x42ebdd, 0x42ebfb,
    0x42eba1, 0x42ebf1,
];

export class CCharacter extends CMobileObject {
    declare unitName: string;
    declare salary: number;
    declare carriedMoney: number;
    declare currentCommand: CUnitOrderCommand | 0;
    declare monthsServed: number;
    declare unitType: number;           // index into UNIT_TYPES
    declare commandFlagB4: number;      // only ever set to 0, never read
    declare orderTarget: CMapObject | 0;
    declare actionState: number;
    declare orderMode: number;
    declare isAutoTargeting: number;
    declare attackTickCount: number;
    declare fireAnimCounter: number;
    declare lastHitTime: CPtr;
    declare lastShotTime: CPtr;
    declare disguiseStartTime: number;
    declare exposedTime: number;
    declare idleFidgetCount: number;
    declare lastVoiceTick: number;
    declare visionMask: Uint8Array;     // allocated by the constructor: (2R+1)^2 bytes for the maximum vision radius R
    declare visionCenterX: number;
    declare visionCenterY: number;
    declare visionMaskRadius: number;
    declare isActive: number;
    declare shotEffectFrame: number;
    declare aiControlDisabled: number;

    // Original: sub_42a438 at 0x42a438
    /** Returns default order mode: ORDER_MODE.PASSIVE for a UNIT_TYPE.TERRORIST, else ORDER_MODE.DEFAULT. */
    getDefaultOrderMode() {
      const matchType = 3;                    // UNIT_TYPE.TERRORIST, and also the returned ORDER_MODE.PASSIVE
      let mode: number = ORDER_MODE.DEFAULT;
      if (this.unitType === matchType) {
        mode = matchType;
      }
      return mode;
    }

    // Original: sub_42a477 at 0x42a477
    // Schedules the first PAY_SALARY and MONTH_OF_SERVICE events and joins WORLD_LIST.CHARACTERS (and the local
    // player's WORLD_LIST.LOCAL_CHARACTERS).
    onAddedToWorld() {
      super.onAddedToWorld();
      const tickTime = (this.world.getGameTimeValue() + 1) >>> 0;
      this.world.scheduleEvent(this, CHARACTER_EVENT.PAY_SALARY, tickTime);
      const now = this.world.getGameTimeValue();
      const monthTime = ((now + 4 * getMinutesPerWeek()) | 0) >>> 0;
      this.world.scheduleEvent(this, CHARACTER_EVENT.MONTH_OF_SERVICE, monthTime);
      this.world.addToCategoryList(this, WORLD_LIST.CHARACTERS);
      if ((this.owner as CPlayer).isPlayer()) {
        this.auxFlag = 1;
      }
      let result: any = this.world.getLocalPlayer();
      if (result === this.owner) {
        result = this.world.addToCategoryList(this, WORLD_LIST.LOCAL_CHARACTERS);
        this.auxFlag = 1;
      }
      return result;
    }

    // Original: sub_42a535
    // Timer events (16-bit code, CHARACTER_EVENT): PAY_SALARY pays the daily salary (an unpaid unit leaves its
    // owner, except a collector) and heals, MONTH_OF_SERVICE counts a month of service, MOBILE_EVENT.SCAN scans the
    // surroundings, DEATH_ANIMATION advances the death animation; others go to the base class. Always returns 1.
    onTimerEvent(eventCode: number) {
      const eventIdx = int16(eventCode) - 1;
      let caseIdx = -1;                     // -1: default
      if (ule(eventIdx, 5)) {
        caseIdx = eventIdx;
      }
      switch (caseIdx) {
        case 0: {                   // PAY_SALARY: pay the daily salary, then heal
          if (this.owner === 0) {
            break;
          }
          if (!this.isAlive()) {
            break;
          }
          const canPay = this.owner.canAfford((this.salary / 7) | 0);
          if (canPay === 0) {
            if (this.unitType !== UNIT_TYPE.COLLECTOR) {
              const localPlayer = this.world.getLocalPlayer();
              if (localPlayer === this.owner) {
                const typeId = this.unitType;
                let typeIdx = -1;           // -1: default
                if (ule(typeId, 0xb)) {
                  typeIdx = typeId;
                }
                // Voice line of the unit type leaving (the *Resign.wav files).
                switch (typeIdx) {
                  case UNIT_TYPE.PISTOL_MAN:
                    playGameSound(SOUND.PISTOL_RESIGN, 0);
                    break;
                  case UNIT_TYPE.THOMPSON_MAN:
                    playGameSound(SOUND.THOMPSON_RESIGN, 0);
                    break;
                  case UNIT_TYPE.TERRORIST:
                    playGameSound(SOUND.BOMBMAN_RESIGN, 0);
                    break;
                  case UNIT_TYPE.SNIPER:
                    playGameSound(SOUND.SNIPER_RESIGN, 0);
                    break;
                  case UNIT_TYPE.SHOTGUN_MAN:
                    playGameSound(SOUND.SHOTGUN_RESIGN, 0);
                    break;
                  case UNIT_TYPE.HITMAN:
                    playGameSound(SOUND.HITMAN_RESIGN, 0);
                    break;
                  case UNIT_TYPE.THIEF:
                    playGameSound(SOUND.THIEF_RESIGN, 0);
                    break;
                  default:
                    // types 0, 5, 6, 7, 10 and out of range: ThugResign.wav
                    playGameSound(SOUND.THUG_RESIGN, 0);
                    break;
                }
              }
              this.setOwner(0);
            } else {
              // a collector: try again later
              const now = this.world.getGameTimeValue();
              const weekLen = getMinutesPerWeekIndirect();
              const unpaidNext = ((now + (((weekLen >>> 0) / 7) >>> 0)) | 0) >>> 0;
              this.world.scheduleEvent(this, CHARACTER_EVENT.PAY_SALARY, unpaidNext);
            }
          } else {
            this.owner.spendMoney((this.salary / 7) | 0);
            const now = this.world.getGameTimeValue();
            const weekLen = getMinutesPerWeekIndirect();
            const payNext = ((now + (((weekLen >>> 0) / 7) >>> 0)) | 0) >>> 0;
            this.world.scheduleEvent(this, CHARACTER_EVENT.PAY_SALARY, payNext);
          }
          const maxHp = this.getMaxHitPoints();
          if (ule(maxHp, uint16(this.hitPoints))) {
            break;
          }
          // Heal 10% of max HP once a day has passed since the last hit.
          const healNow = this.world.getGameTimeValue();
          const dayLen = getMinutesPerDay();
          const healDelay = dayLen >>> 0;
          const healReady = addGameTime(this.lastHitTime.value, healDelay);
          const healReadyVal = healReady >>> 0;
          const canHeal = isUnsignedLess(healReadyVal, healNow);
          if (canHeal === 0) {
            break;
          }
          const maxHpInt = this.getMaxHitPoints() | 0;
          const healAmount = crtFtoUint16(mul(fromInt32(maxHpInt), fromDouble(HEAL_FRACTION)));  // truncated to uint16
          super.adjustHitPoints(healAmount, 0);
          break;
        }
        case 1: {                   // MONTH_OF_SERVICE
          this.monthsServed = ((this.monthsServed + 1) << 16) >> 16;
          const now = this.world.getGameTimeValue();
          const monthNext = ((now + 4 * getMinutesPerWeek()) | 0) >>> 0;
          this.world.scheduleEvent(this, CHARACTER_EVENT.MONTH_OF_SERVICE, monthNext);
          break;
        }
        case 5: {                   // DEATH_ANIMATION: advance the death animation
          this.actionState = (this.actionState + 1) | 0;
          if (this.actionState >= ACTION_STATE.GONE) {
            this.world.unregisterObject(this);
            this.notifyChange(NOTIFY.UNIT_REMOVED);
            break;
          }
          const now = this.world.getGameTimeValue();
          const dieNext = ((now + getBaseTimeInterval()) | 0) >>> 0;
          this.world.scheduleEvent(this, CHARACTER_EVENT.DEATH_ANIMATION, dieNext);
          break;
        }
        case 4: {                   // MOBILE_EVENT.SCAN: scan the surroundings
          if (this.actionState >= ACTION_STATE.GONE) {
            break;
          }
          this.scanSurroundings();
          const scanInterval = getBaseTimeInterval();
          const scanDelay = scanInterval >>> 0;
          const scanNow = this.world.getGameTimeValue();
          const scanNext = addGameTime(scanNow, scanDelay);
          const scanNextVal = scanNext >>> 0;
          this.world.scheduleEvent(this, MOBILE_EVENT.SCAN, scanNextVal);
          break;
        }
        default: {
          // events 3, 4 and out of range
          super.onTimerEvent(eventCode);
          break;
        }
      }
      return 1;
    }

    // Original: sub_42a890 at 0x42a890
    // Returns command.
    setCurrentCommand(command: CUnitOrderCommand | 0) {
      this.currentCommand = command;
      this.commandFlagB4 = 0;
      if (this.currentCommand !== 0) {
        this.orderTarget = 0;
      }
      return command;
    }

    // Original: sub_42a8c0 at 0x42a8c0
    onRemovedFromWorld() {
      CGameObject.prototype.onRemovedFromWorld.call(this);
      let result = this.currentCommand;
      if (result) {
        result = result.cancelCommand();
      }
      return result;
    }

    // Original: sub_42a8e1 at 0x42a8e1
    /** If target in range, schedules a CUnitOrderCommand ORDER_ACTION.ATTACK order on it. */
    issueAttackOrder(target: CMapObject) {
      const hostKind = this.getHostObject().getKind();
      if (hostKind === KIND.CHARACTER) {
        return hostKind;
      }
      const hostKind2 = this.getHostObject().getKind();
      if (hostKind2 === KIND.COP) {
        return hostKind2;
      }
      const maxDamage = this.getMaxDamage(target);
      if (uint16(maxDamage) === 0) {
        return maxDamage;
      }
      let command;
      if (target.isMobileObject()) {
        command = new CUnitOrderCommand();
        command = command.initUnitOrderCommand(this.world, (target as CMobileObject).getHostObject(), this, ORDER_ACTION.ATTACK);
      } else {
        command = new CUnitOrderCommand().initUnitOrderCommand(this.world, target, this, ORDER_ACTION.ATTACK);
      }
      const when = this.world.getGameTimeValue() >>> 0;
      return this.world.scheduleEvent(command, 1, when);
    }

    // Original: sub_42a9d0 at 0x42a9d0
    // Starts one step in a direction (0..3, 16-bit); returns the step duration.
    stepInDirection(direction: number, unused: number) {
      const dir = int16(direction);
      switch (ugt(dir, 3) ? -1 : dir) {
        case 0:
          this.actionState = ACTION_STATE.WALK_X_MINUS;
          this.stepCountdown = int16(getAppTicksPerSecond());
          break;
        case 1:
          this.actionState = ACTION_STATE.WALK_Y_PLUS;
          this.stepCountdown = int16(getAppTicksPerSecond());
          break;
        case 2:
          this.actionState = ACTION_STATE.WALK_X_PLUS;
          this.stepCountdown = int16(getAppTicksPerSecond());
          break;
        case 3:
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
      const row = Math.imul(this.unitType, 0x34);
      // The original writes only the low 16 bits of the result; the upper 16 bits stay those of type * 0x34.
      return (row & 0xffff0000) | UNIT_TYPES[this.unitType].stepDuration;
    }

    // Original: sub_42aa86 at 0x42aa86..0x42b3bd
    // Periodic vision and target scan: rebuilds the vision mask when the unit moved, reveals what it sees, and
    // picks the nearest enemy to act on. The return value differs per exit path, as in the original.
    scanSurroundings() {
      let nearestEnemy: CCharacter | 0 = 0;       // nearest enemy unit not under attack
      let nearestFighter: CCharacter | 0 = 0;     // nearest enemy unit under attack
      let nearestCellObj: CStaticObject | 0 = 0;  // nearest cell object of an enemy owner
      let host = this.getHostObject();
      if (host.getKind() === KIND.CHARACTER) {
        // riding in a car: take the car's position
        host = this.getHostObject();
        this.mobileCellPos = host.getPosition() | 0;
      } else {
        host = this.getHostObject();
        const kind = host.getKind();
        if (kind === KIND.COP) {
          return kind;
        }
      }
      if (this.isExposed()) {
        this.markSeen();
        if (this.getHostObject()) {
          host = this.getHostObject();
          host.markSeen();
        }
      }
      // vision rebuild when position or radius changed
      let rebuild = this.visionCenterX !== int16(this.mobileCellPos);
      if (!rebuild) {
        rebuild = this.visionCenterY !== highInt16(this.mobileCellPos);
      }
      if (!rebuild) {
        rebuild = int16(this.getVisionRadius()) !== this.visionMaskRadius;
      }
      if (rebuild) {
        const visRadius = this.getVisionRadius();
        this.world.computeVisibilityArea(this.visionMask, this.mobileCellPos, visRadius);
        this.visionCenterX = int16(this.mobileCellPos);
        this.visionCenterY = highInt16(this.mobileCellPos);
        this.visionMaskRadius = int16(this.getVisionRadius());
      }
      let enemyDist = FAR_DISTANCE;
      let fighterDist = FAR_DISTANCE;
      let cellObjDist = FAR_DISTANCE;
      // The original keeps the radius in a dword with garbage upper bits; every use keeps only the low 16 bits.
      const radius = int16(this.getVisionRadius());
      const centerX = int16(this.mobileCellPos);
      const maxX = centerX + radius;
      let cellX = ((centerX - radius) << 16) >> 16;
      if (!(maxX < cellX)) {
        do {
          // outer loop (column x)
          const centerY = highInt16(this.mobileCellPos);
          const maxY = centerY + radius;
          let cellY = ((centerY - radius) << 16) >> 16;
          if (!(maxY < cellY)) {
            const maskStride = 2 * radius + 1;
            do {
              // inner loop (row y)
              scanCell: {
                // only the low 16 bits are used
                const maskX = ((cellX - this.mobileCellPos + radius) << 16) >> 16;
                const maskY = ((cellY - highInt16(this.mobileCellPos) + radius) << 16) >> 16;
                // In bounds: the mask holds (2R+1)^2 bytes for the maximum vision radius R, and the current
                // radius never exceeds R.
                if (this.visionMask[((maskY * maskStride) + maskX)] === 0) {
                  break scanCell;
                }
                if (!this.world.isCellInMapBounds(pack16(cellX, cellY))) {
                  break scanCell;
                }
                const objId = this.world.getCellObjectId(pack16(cellX, cellY));
                // the cell grid holds static objects
                const cellObj = this.world.getObjectById(objId) as CStaticObject;
                let reveal = this.world.getLocalPlayer() === this.owner;
                if (!reveal) {
                  reveal = !!this.isInformant();
                }
                if (reveal) {
                  cellObj.markSeen();
                  cellObj.updateRelation();
                }
                if (this.owner !== 0) {
                  const objOwner = cellObj.getOwner();
                  if (this.owner.getRelation(objOwner) === RELATION.ENEMY) {
                    const distance = this.getDistanceTo(cellObj);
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
                  let reveal2 = this.world.getLocalPlayer() === this.owner;
                  if (!reveal2) {
                    reveal2 = !!this.isInformant();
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
                if (!unit.isVisibleTo(this)) {
                  break scanCell;
                }
                // A unit counts as a target if it is an enemy or ownerless, or, for an ownerless scanner, if it
                // has an owner.
                isTarget: {
                  if (this.owner !== 0) {
                    const unitOwner = unit.getOwner();
                    if (this.owner.getRelation(unitOwner) === RELATION.ENEMY) {
                      break isTarget;
                    }
                    if (!unit.getOwner()) {
                      break isTarget;
                    }
                  }
                  if (this.owner !== 0) {
                    break scanCell;
                  }
                  if (!unit.getOwner()) {
                    break scanCell;
                  }
                }
                const unitDist = this.getDistanceTo(unit);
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
            } while ((highInt16(this.mobileCellPos) + radius) >= cellY);
          }
          cellX = ((cellX + 1) << 16) >> 16;
        } while ((int16(this.mobileCellPos) + radius) >= cellX);
      }
      let nearestUnit: CCharacter | 0;
      if (x87Lt(fromDouble(enemyDist), fromDouble(fighterDist))) {
        nearestUnit = nearestEnemy;
      } else {
        nearestUnit = nearestFighter;
      }
      if (!this.isAlive()) {
        return 0;
      }
      const orderTgt = this.orderTarget;
      if (orderTgt) {
        if (!orderTgt.isAlive()) {
          this.orderTarget = 0;
        }
      }
      const command = this.currentCommand;
      commandSteering: {
        if (!command) {
          break commandSteering;
        }
        // Only unit order, extort, patrol and steal commands (factory ids compared as bytes) steer the attack.
        let match = (command.getFactoryId() & 0xff) === FACTORY_ID.UNIT_ORDER;
        if (!match) {
          match = ((this.currentCommand as CUnitOrderCommand).getFactoryId() & 0xff) === FACTORY_ID.EXTORT;
        }
        if (!match) {
          match = ((this.currentCommand as CUnitOrderCommand).getFactoryId() & 0xff) === FACTORY_ID.PATROL;
        }
        if (!match) {
          match = ((this.currentCommand as CUnitOrderCommand).getFactoryId() & 0xff) === FACTORY_ID.STEAL;
        }
        if (!match) {
          break commandSteering;
        }
        this.attackTickCount = 0;
        const actionMode = (this.currentCommand as CUnitOrderCommand).getActionMode();
        if (ugt(actionMode, 4)) {
          break commandSteering;
        }
        switch (actionMode) {
          case ORDER_ACTION.MOVE: {
            const defaultMode = this.getDefaultOrderMode();
            this.orderMode = defaultMode | 0;
            return defaultMode;
          }
          case ORDER_ACTION.ATTACK_TARGET: {
            // (isTargetInRange is 0 for a 0 target, so orderTarget is set wherever it is attacked below.)
            if (!this.isTargetInRange(this.orderTarget)) {
              return 0;
            }
            this.isAutoTargeting = 0;
            this.orderMode = this.getDefaultOrderMode() | 0;
            (this.currentCommand as CUnitOrderCommand).cancelCommand();
            return this.attack(this.orderTarget as CMapObject);
          }
          case ORDER_ACTION.MOVE_ENGAGE: {
            if (!nearestUnit) {
              return actionMode;                 // MOVE_ENGAGE, the getActionMode result
            }
            if (!this.isTargetInRange(nearestUnit)) {
              return 0;
            }
            this.isAutoTargeting = 1;
            this.orderMode = this.getDefaultOrderMode() | 0;
            (this.currentCommand as CUnitOrderCommand).cancelCommand();
            return this.attack(nearestUnit);
          }
          case ORDER_ACTION.ATTACK: {
            attackOrderTarget: {
              const orderTgt1 = this.orderTarget;
              if (orderTgt1) {
                if (orderTgt1.isMobileObject()) {
                  if (this.isTargetInRange(this.orderTarget)) {
                    break attackOrderTarget;
                  }
                }
              }
              if (nearestUnit) {
                if (this.isTargetInRange(nearestUnit)) {
                  this.isAutoTargeting = 1;
                  this.orderMode = ORDER_MODE.PURSUE;
                  (this.currentCommand as CUnitOrderCommand).cancelCommand();
                  return this.attack(nearestUnit);
                }
              }
              const orderTgt2 = this.orderTarget;
              if (!orderTgt2) {
                return 0;
              }
              if (!orderTgt2.getOwner()) {
                return 0;
              }
              if (!this.isTargetInRange(this.orderTarget)) {
                return 0;
              }
            }
            this.isAutoTargeting = 1;
            this.orderMode = ORDER_MODE.PURSUE;
            (this.currentCommand as CUnitOrderCommand).cancelCommand();
            return this.attack(this.orderTarget as CMapObject);
          }
          case ORDER_ACTION.FRENZY: {
            if (nearestUnit) {
              if (this.isTargetInRange(nearestUnit)) {
                this.isAutoTargeting = 1;
                this.orderMode = ORDER_MODE.FRENZY;
                (this.currentCommand as CUnitOrderCommand).cancelCommand();
                return this.attack(nearestUnit);
              }
              this.isAutoTargeting = 1;
              this.orderMode = ORDER_MODE.FRENZY;
              (this.currentCommand as CUnitOrderCommand).cancelCommand();
              return this.issueAttackOrder(nearestUnit);
            }
            if (nearestCellObj === 0) {
              return actionMode;                 // FRENZY, the getActionMode result
            }
            if (this.isTargetInRange(nearestCellObj)) {
              this.isAutoTargeting = 1;
              this.orderMode = ORDER_MODE.FRENZY;
              (this.currentCommand as CUnitOrderCommand).cancelCommand();
              return this.attack(nearestCellObj);
            }
            this.isAutoTargeting = 1;
            this.orderMode = ORDER_MODE.FRENZY;
            (this.currentCommand as CUnitOrderCommand).cancelCommand();
            return this.issueAttackOrder(nearestCellObj);
          }
        }
      }
      const orderTgt3 = this.orderTarget;
      if (orderTgt3) {
        if (this.isTargetInRange(orderTgt3)) {
          if (this.isAutoTargeting === 0 || (this.orderTarget as CMapObject).isMobileObject()) {
            return this.attack(this.orderTarget as CMapObject);
          }
        }
        if (this.getUnitType() === UNIT_TYPE.SNIPER) {
          this.orderTarget = 0;
          this.attackTickCount = 0;
        }
      }
      if (nearestUnit) {
        if (this.isTargetInRange(nearestUnit)) {
          if (this.orderMode !== ORDER_MODE.PASSIVE) {
            return this.attack(nearestUnit);
          }
        }
      }
      const orderTgt4 = this.orderTarget;
      if (orderTgt4) {
        if (orderTgt4.getOwner()) {
          if (this.isTargetInRange(this.orderTarget)) {
            return this.attack(this.orderTarget as CMapObject);
          }
        }
      }
      this.attackTickCount = 0;
      orderAttackOnNearest: {
        if (!nearestUnit) {
          break orderAttackOnNearest;
        }
        const mode = this.orderMode;
        let shouldAttack = mode === ORDER_MODE.PURSUE;
        if (!shouldAttack) {
          shouldAttack = mode === ORDER_MODE.FRENZY;
        }
        if (!shouldAttack && mode === ORDER_MODE.DEFAULT) {
          const distance = this.getDistanceTo(nearestUnit);
          if (x87Le(fromDouble(distance), fromDouble(CLOSE_ATTACK_DISTANCE))) {
            shouldAttack = true;
          }
        }
        if (!shouldAttack) {
          if (this.unitType !== UNIT_TYPE.TERRORIST) {
            break orderAttackOnNearest;
          }
          if (nearestUnit.getKind() !== KIND.CHARACTER) {
            break orderAttackOnNearest;
          }
          if (nearestUnit.getUnitType() !== UNIT_TYPE.CADILLAC) {
            break orderAttackOnNearest;
          }
          const distance = this.getDistanceTo(nearestUnit);
          if (!x87Le(fromDouble(distance), fromDouble(CLOSE_ATTACK_DISTANCE))) {
            break orderAttackOnNearest;
          }
        }
        return this.issueAttackOrder(nearestUnit);
      }
      if (nearestFighter !== 0 && this.orderMode === ORDER_MODE.DEFAULT) {
        return this.issueAttackOrder(nearestFighter);
      }
      const result = this.moveOffCrowdedCell();
      this.actionState = ACTION_STATE.STANDING;
      return result;
    }

    // Original: sub_42b3c0 at 0x42b3c0
    // A disguised unit is visible only within RECENT_SHOT_HOURS of its last shot; a UNIT_TYPE.HITMAN is always
    // treated that way. observer is unused.
    /** Returns 1 if the unit can be seen. */
    isVisibleTo(observer: CCharacter) {
      if (this.unitType === UNIT_TYPE.HITMAN) {
        const now1 = this.world.getGameTimeValue();
        const interval1 = getBaseTimeInterval();
        const delay1 = (Math.imul(interval1, RECENT_SHOT_HOURS)) >>> 0;
        const ready1 = addGameTime(this.lastShotTime.value, delay1);
        const readyVal1 = ready1 >>> 0;
        const pending = isUnsignedGreater(readyVal1, now1);
        if (pending === 0) {
          return 0;
        }
        return 1;
      }
      const now = this.world.getGameTimeValue();
      const interval = getBaseTimeInterval();
      const disguiseEnd = (Math.imul(interval, DISGUISE_HOURS) + this.disguiseStartTime) | 0;
      if ((now | 0) >= disguiseEnd) {
        return 1;
      }
      const interval2 = getBaseTimeInterval();
      const delay = (Math.imul(interval2, RECENT_SHOT_HOURS)) >>> 0;
      const ready = addGameTime(this.lastShotTime.value, delay);
      const later = this.world.getGameTimeValue();
      if (uge(ready, later)) {
        return 1;
      }
      return 0;
    }

    // Original: sub_42b490 at 0x42b490
    /** Returns 1 unless another live idle unit (no current command) stands in the cell. */
    isCellFreeOfIdleUnits(cell: CStaticObject) {
      let isFree = 1;
      const list = cell.getOccupantList();
      let unit = list.seek(LIST_OP.FIRST, 0);
      if (unit === 0) {
        return isFree;
      }
      do {
        if (unit !== this) {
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

    // Original: sub_42b500 at 0x42b500
    // Tries the 4 neighbouring cells starting at a random direction: first a road cell free of idle units,
    // then any road cell. The return value differs per path, as in the original.
    /** If idle in a cell shared with idle units, step to a free adjacent cell. */
    moveOffCrowdedCell() {
      let result: any = this;
      if (this.currentCommand !== 0) {
        return result;
      }
      const host = this.hostObject as CMapObject | 0;
      if (host === 0) {
        return result;
      }
      result = host.getKind();
      if (result === KIND.CHARACTER) {
        return result;
      }
      result = this.isCellFreeOfIdleUnits(this.hostObject as CStaticObject);   // not KIND.CHARACTER: a static object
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
        const cellX = int16(this.mobileCellPos);
        dir = ((i + startDir) % 4) | 0;
        const k = (dir << 16) >> 16;
        // k is always 0..3: both i and startDir are 0..3.
        const newX = ((cellX + rd16s(dirTable, 8 + 2 * k)) << 16) >> 16;
        const cellY = highInt16(this.mobileCellPos);
        const newY = ((cellY + rd16s(dirTable, 2 * k)) << 16) >> 16;
        const newPos = pack16(newX, newY);
        result = this.world.isCellInMapBounds(newPos);
        if (result !== 0) {
          const objId = this.world.getCellObjectId(newPos);
          const neighbor = this.world.getObjectById(objId) as CStaticObject;
          result = neighbor.getStructureKind();
          if (result === STRUCTURE_KIND.ROAD) {
            result = this.isCellFreeOfIdleUnits(neighbor);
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
          const cellX = int16(this.mobileCellPos);
          dir = ((i + startDir) % 4) | 0;
          const k = (dir << 16) >> 16;
          const newX = ((cellX + rd16s(dirTable, 8 + 2 * k)) << 16) >> 16;
          const cellY = highInt16(this.mobileCellPos);
          const newY = ((cellY + rd16s(dirTable, 2 * k)) << 16) >> 16;
          const newPos = pack16(newX, newY);
          result = this.world.isCellInMapBounds(newPos);
          if (result !== 0) {
            const objId = this.world.getCellObjectId(newPos);
            const neighbor = this.world.getObjectById(objId) as CStaticObject;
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
      return this.stepInDirection(dir, 0);
    }

    // Original: sub_42b6f0 at 0x42b6f0
    /** Returns 1 if another object in the cell is in combat (isUnderAttack). */
    isCombatInCell(cell: CStaticObject) {
      const list = cell.getOccupantList();
      let unit = list.seek(LIST_OP.FIRST, 0);
      if (unit === 0) {
        return 0;
      }
      do {
        if (unit !== this) {
          if (unit.isUnderAttack() !== 0) {
            return 1;
          }
        }
        unit = list.seek(LIST_OP.NEXT, 0);
      } while (unit !== 0);
      return 0;
    }

    // Original: sub_42b750 at 0x42b750
    // Returns 1 if the target lies inside the vision mask, is within the unit type's range (float32 at
    // UNIT_TYPES[type].range) and is alive; else 0. A unit on foot in a cell with combat never qualifies.
    isTargetInRange(target: CMapObject | 0) {
      const host = this.hostObject;
      if (host.getKind() !== KIND.CHARACTER) {
        if (this.isCombatInCell(this.hostObject as CStaticObject) !== 0) {   // not KIND.CHARACTER: a static object
          return 0;
        }
      }
      if (target === 0) {
        return 0;
      }
      const targetPos = target.getPosition();
      this.getVisionRadius();
      const maskX = ((int16(targetPos) - this.visionCenterX + this.visionMaskRadius) << 16) >> 16;
      const maskY = ((highInt16(targetPos) - this.visionCenterY + this.visionMaskRadius) << 16) >> 16;
      if (maskX < 0) {
        return 0;
      }
      if (maskY < 0) {
        return 0;
      }
      const maskSize = 2 * int16(this.getMaxVisionRadius()) + 1;
      if (maskSize < maskX) {
        return 0;
      }
      const maskSize2 = 2 * int16(this.getMaxVisionRadius()) + 1;
      if (maskSize2 < maskY) {
        return 0;
      }
      // UNVERIFIED: the original can read past the end of the vision mask here: the bound checks accept up to
      // 2R+1 inclusive for the maximum radius R, while the row stride uses the current radius. Ported
      // literally: the JS read yields undefined (nonzero).
      const idx = (Math.imul((2 * this.visionMaskRadius + 1) | 0, maskY) + maskX) | 0;
      if (this.visionMask[idx] === 0) {
        return 0;
      }
      const distance = this.getDistanceTo(target);
      const range = fromDouble(UNIT_TYPES[this.unitType].range);
      if (x87LtOrUnordered(range, fromDouble(distance))) {
        return 0;
      }
      if (target.isAlive() === 0) {
        return 0;
      }
      return 1;
    }

    // Original: sub_42b8a3 at 0x42b8a3
    // killer is the attacker or 0. Plays the death sound, transfers the carried money to the killer's owner
    // with a message, schedules CHARACTER_EVENT.DEATH_ANIMATION and detaches from the host. A terrorist
    // instead attacks its host when killed by someone.
    onDestroyed(killer: CMapObject | 0): any {
      if (this.unitType === UNIT_TYPE.TERRORIST) {
        if (killer !== 0) {
          const hostA = this.getHostObject();
          return this.attack(hostA);
        }
      }
      if (killer !== 0) {
        const hostB = this.getHostObject();
        let visible = false;
        if (hostB.isVisible() !== 0) {
          visible = true;
        } else if (killer.isVisible() !== 0) {
          visible = true;
        } else if (killer.getKind() === KIND.CHARACTER) {
          const killerHost = (killer as CCharacter).getHostObject();
          if (killerHost.isVisible() !== 0) {
            visible = true;
          }
        }
        if (visible) {
          if (this.world.getLocalPlayer() === this.owner) {
            const typeId = this.unitType;
            let tgt = 0x42b94d;
            if (ule(typeId, 0xc)) {
              tgt = DEATH_SOUND_JUMP_TABLE[typeId];
            }
            switch (tgt) {
              case 0x42b94d: playGameSound(SOUND.THUG_DIE, 0); break;
              case 0x42baca: playGameSound(SOUND.PISTOL_DIE, 0); break;
              case 0x42badb: playGameSound(SOUND.SNIPER_DIE, 0); break;
              case 0x42baef: playGameSound(SOUND.SHOTGUN_DIE, 0); break;
              case 0x42bb03: playGameSound(SOUND.HITMAN_DIE, 0); break;
              case 0x42bb14: playGameSound(SOUND.BOMBMAN_DIE, 0); break;
              case 0x42bb25: playGameSound(SOUND.THOMPSON_DIE, 0); break;
              case 0x42bb39: playGameSound(SOUND.GODFATHER_DIE, 0); break;
              case 0x42bb4a: playGameSound(SOUND.THIEF_DIE, 0); break;
              default: throw new Error('sub_42b8a3: unexpected jump-table target 0x' + tgt.toString(16));
            }
          }
        }
      }
      if (this.carriedMoney !== 0 && killer !== 0) {
        if (killer.getOwner() !== 0) {
          const money = this.carriedMoney;
          const payee = killer.getOwner() as CPlayer;
          payee.addIncome(money);
          const killerOwner = killer.getOwner();
          const localPlayer = this.world.getLocalPlayer();
          let killedByLocalPlayer = false;
          if (killerOwner === localPlayer) {
            if (this.owner !== 0) {
              killedByLocalPlayer = true;
            }
          }
          if (killedByLocalPlayer) {
            let message = "";
            const moneyStr = formatNumberWithSpaces(this.carriedMoney);
            const victimOwner = this.owner as CPlayer;
            const nameStr = victimOwner.getName();
            const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x10);   // "$%s stolen from %s."
            message = format(fmt, nameStr, moneyStr);
            const pos = killer.getPosition();
            postGameMessage(MESSAGE_KIND.INFO, pos, message);
          } else {
            const localPl = this.world.getLocalPlayer();
            const myOwner = this.owner;
            if (localPl === myOwner && myOwner !== 0) {
              let message2 = "";
              if (killer.getOwner() === 0) {
                const moneyStr = formatNumberWithSpaces(this.carriedMoney);
                const nameStr = killer.getTypeName();
                const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x11);   // "%s stole $%s."
                message2 = format(fmt, nameStr, moneyStr);
              } else {
                const moneyStr = formatNumberWithSpaces(this.carriedMoney);
                const rival = killer.getOwner() as CPlayer;
                const nameStr = rival.getName();
                const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x12);   // "%s stole $%s."
                message2 = format(fmt, nameStr, moneyStr);
              }
              const pos = this.getPosition();
              postGameMessage(MESSAGE_KIND.WARNING, pos, message2);
            }
          }
        }
      }
      const now = this.world.getGameTimeValue();
      const tickTime = (now + 1) >>> 0;
      this.world.scheduleEvent(this, CHARACTER_EVENT.DEATH_ANIMATION, tickTime);
      this.actionState = ACTION_STATE.DYING_FIRST;
      this.animFrame = 0;
      const host = this.hostObject;
      let result = host.getKind();
      if (result !== KIND.CHARACTER) {
        const staticHost = this.hostObject as CStaticObject;   // not KIND.CHARACTER: a static object
        result = staticHost.moveOccupantToBack(this);
      }
      return result;
    }

    // Original: sub_42bbb0 at 0x42bbb0
    // f = UNIT_TYPES[type].fireRate (float32): returns 1 if 1.0 <= f (ordered), else 1.0 / f truncated to uint16.
    /** Ticks between shots: 1 if fire rate >= 1, else 1/fireRate. */
    getFireInterval() {
      const fireRate = fromDouble(UNIT_TYPES[this.unitType].fireRate);
      if (x87Le(fromInt32(1), fireRate)) {
        return 1;
      }
      return crtFtoUint16(div(fromInt32(1), fromDouble(UNIT_TYPES[this.unitType].fireRate)));
    }

    // Original: sub_42bc00 at 0x42bc00
    // Applies the base-class damage, resets the attack counters, plays a "hurt" voice (CollectorHit*.wav) for
    // the local player's collector when HP drops through half of max HP, and records the time of the hit in lastHitTime.
    adjustHitPoints(delta: number, source: CCharacter | 0) {
      const oldHp = this.hitPoints;              // u16
      super.adjustHitPoints(delta, source);
      this.attackTickCount = 0;
      if (int16(this.getFireInterval()) > this.fireAnimCounter) {
        if (int16(this.getFireInterval()) > 1) {
          this.fireAnimCounter = 0;
        }
      }
      if (this.unitType === UNIT_TYPE.COLLECTOR) {
        if (this.world.getLocalPlayer() === this.owner) {
          if ((this.getMaxHitPoints() >>> 1) < uint16(oldHp)) {
            if ((this.getMaxHitPoints() >>> 1) >= uint16(this.hitPoints)) {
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
          }
        }
      }
      // (The original returns a pointer to a temporary copy of the time; no caller reads it.)
      this.lastHitTime.setValue(this.world.getGameTimeValue());
    }

    // Original: sub_42bcf7 at 0x42bcf7
    // The original writes only the low 16 bits of the result; the upper 16 bits stay those of type * 0x34.
    /** Returns per-type game-time delay between shots (UNIT_TYPES[type].reloadTime). */
    getReloadTime() {
      const row = Math.imul(this.unitType, 0x34);
      return setLo16(row, UNIT_TYPES[this.unitType].reloadTime);
    }

    // Original: sub_42bd15 at 0x42bd15
    // Counts attack ticks (attackTickCount, fireAnimCounter), fires through the base class when the fire
    // interval and reload time have passed, then faces the target (actionState 5..8).
    attack(target: CMapObject): any {
      let result;
      let host = this.getHostObject();
      if (host.getKind() === KIND.CHARACTER) {
        result = this.canFireFromCar();
        if (uint16(result) === 0) {
          return result;
        }
      }
      const myHost = this.getHostObject();
      result = myHost.getKind();
      if (result === KIND.COP) {
        return result;
      }
      result = this.getMaxDamage(target);
      if (uint16(result) === 0) {
        return result;
      }
      if (this.getUnitType() === UNIT_TYPE.SNIPER) {
        const prevTarget = this.orderTarget;
        if (prevTarget === 0 || prevTarget !== target) {
          this.orderTarget = target;
          this.isAutoTargeting = 0;
          this.attackTickCount = 0;
        }
      }
      if (this.attackTickCount === 0) {
        this.animFrame = 0;
      }
      this.attackTickCount = ((this.attackTickCount + 1) << 16) >> 16;
      let advanceFireCounter = true;          // false: a shotgun man still reloading
      if (this.getUnitType() === UNIT_TYPE.SHOTGUN_MAN) {
        const reload = (int16(this.getReloadTime())) >>> 0;
        const readyTime = addGameTime(this.lastShotTime.value, reload);
        const now = this.world.getGameTimeValue();
        if (ugt(readyTime, now)) {
          advanceFireCounter = false;
        }
      }
      if (advanceFireCounter) {
        this.fireAnimCounter = ((this.fireAnimCounter + 1) << 16) >> 16;
      }
      if (this.getUnitType() === UNIT_TYPE.SNIPER) {
        // signed /2, toward zero
        const fireInterval = int16(this.getFireInterval());
        const half = (fireInterval - (fireInterval >> 31)) >> 1;
        if (half < this.attackTickCount) {
          if ((this.world as CWorld | 0) !== 0) {
            const targetOwner = target.getOwner();
            if (targetOwner === this.world.getLocalPlayer()) {
              host = this.getHostObject();
              host.markSeen();
              this.markSeen();
            }
          }
        }
      }
      if (!(int16(this.getFireInterval()) > this.attackTickCount)) {
        const reload = (int16(this.getReloadTime())) >>> 0;
        const readyTime = addGameTime(this.lastShotTime.value, reload);
        const now = this.world.getGameTimeValue();
        if (!ugt(readyTime, now)) {
          super.attack(target);
          host = this.getHostObject();
          let visible = false;
          if (host.isVisible() !== 0) {
            visible = true;
          } else if (target.isVisible() !== 0) {
            visible = true;
          } else if (target.getKind() === KIND.CHARACTER) {
            const targetHost = (target as CCharacter).getHostObject();
            if (targetHost.isVisible() !== 0) {
              visible = true;
            }
          }
          if (visible) {
            playGameSound(UNIT_SHOT_SOUNDS[this.unitType], 0);
          }
          const shotTime = this.world.getGameTimeValue();
          this.lastShotTime.setValue(shotTime);
          this.attackTickCount = 0;
          const shooterType = this.getUnitType();
          if (shooterType === UNIT_TYPE.SNIPER) {
            this.shotEffectFrame = 0xa;
          } else if (shooterType === UNIT_TYPE.SHOTGUN_MAN) {
            this.shotEffectFrame = 1;
          } else {
            this.shotEffectFrame = -1;
          }
        }
      }
      const myX = int16(this.mobileCellPos);
      const targetPos = target.getPosition();
      const deltaX = ((myX - int16(targetPos)) << 16) >> 16;
      const myY = highInt16(this.mobileCellPos);
      const targetPos2 = target.getPosition();
      result = targetPos2;
      const deltaY = ((myY - highInt16(targetPos2)) << 16) >> 16;
      // face the target: actionState 5..8
      let facingState;
      if (deltaX === 0) {
        facingState = (deltaY < 0) ? ACTION_STATE.ATTACK_Y_PLUS : ACTION_STATE.ATTACK_Y_MINUS;
      } else if (deltaY === 0) {
        facingState = (deltaX < 0) ? ACTION_STATE.ATTACK_X_PLUS : ACTION_STATE.ATTACK_X_MINUS;
      } else if (deltaX > 0) {
        if (deltaY >= deltaX) {
          facingState = ACTION_STATE.ATTACK_Y_MINUS;
        } else {
          result = (-deltaY) | 0;
          facingState = (result >= deltaX) ? ACTION_STATE.ATTACK_Y_PLUS : ACTION_STATE.ATTACK_X_MINUS;
        }
      } else {
        result = setLo16(result, deltaX);
        if (deltaY > deltaX) {
          facingState = (((-deltaY) | 0) > deltaX) ? ACTION_STATE.ATTACK_X_PLUS : ACTION_STATE.ATTACK_Y_MINUS;
        } else {
          facingState = ACTION_STATE.ATTACK_Y_PLUS;
        }
      }
      this.actionState = facingState;
      if (this.unitType === UNIT_TYPE.TERRORIST) {
        this.hitPoints = 0;
        result = this.onDestroyed(0);
      }
      return result;
    }

    // Original: sub_42c0c0 at 0x42c0c0..0x42c16f
    // Command request; commandId is a 16-bit value.
    issueCommand(commandId: number) {
      const cmd = int16(commandId);
      const result = this.canExecuteCommand(cmd);
      if (result === 0) {
        return result;
      }
      if (ugt(cmd, 0xc)) {
        return result;
      }
      const tgt = ISSUE_COMMAND_JUMP_TABLE[cmd];
      switch (tgt) {
        case 0x42c0f2:                        // UNIT_COMMAND.STAND_GROUND
        case 0x42c11b:                        // DISGUISE
        case 0x42c144: {                      // ASK_COPS_TO_ARREST, PAY_SNITCH
          // The three case bodies are identical in the original.
          const command = new CObjectActionCommand().initObjectActionCommand(this.world, this, cmd);
          return this.world.issueCommand(command);
        }
        case 0x42c16b:                        // commands 0-2, 4-9
          return result;
        default:
          throw new Error('sub_42c0c0: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // Original: sub_42c172 at 0x42c172
    // pos is a packed cell position. Returns 1 if the cell is an HQ or business (STRUCTURE_KIND) owned by
    // someone else, or its first occupant is a KIND.CHARACTER of another owner; else 0.
    /** 1 if the cell holds a hostile-owned building (HQ or business) or enemy unit. */
    isEnemyAt(pos: number) {
      const objId = this.world.getCellObjectId(pos);
      const cellObj = this.world.getObjectById(objId) as CStaticObject;
      let check = false;
      if (cellObj.getStructureKind() === STRUCTURE_KIND.BUSINESS) {
        check = true;
      } else if (cellObj.getStructureKind() === STRUCTURE_KIND.HQ) {
        check = true;
      }
      if (check) {
        if (cellObj.getOwner() !== this.owner) {
          return 1;
        }
      }
      const occupant = cellObj.getFirstOccupant();
      if (occupant === 0) {
        return 0;
      }
      if (occupant.getKind() !== KIND.CHARACTER) {
        return 0;
      }
      if (occupant.getOwner() === this.owner) {
        return 0;
      }
      return 1;
    }

    // Original: sub_42c1f6 at 0x42c1f6..0x42c501
    // Command on a target cell (commandId 16-bit, cellPos packed). The target is the cell's first occupant,
    // or the cell object itself.
    issueCommandAtCell(commandId: number, cellPos: number) {
      const objId = this.world.getCellObjectId(cellPos);
      const cellObj = this.world.getObjectById(objId) as CStaticObject;
      const occupant = cellObj.getFirstOccupant();
      let targetObj;
      if (occupant === 0) {
        targetObj = cellObj;
      } else {
        targetObj = occupant;
      }
      const result = this.canExecuteCommand(commandId);
      if (result === 0) {
        return result;
      }
      const cmd = int16(commandId);
      if (ugt(cmd, 8)) {
        return result;
      }
      const tgt = ISSUE_COMMAND_AT_CELL_JUMP_TABLE[cmd];
      switch (tgt) {
        case 0x42c258: {                      // UNIT_COMMAND.GO_TO
          let boardCar = false;
          if (targetObj.getKind() === KIND.CHARACTER) {
            if (targetObj.getUnitType() === UNIT_TYPE.CADILLAC) {
              if (this.getUnitType() !== UNIT_TYPE.CADILLAC) {
                boardCar = true;
              }
            }
          }
          if (boardCar) {
            const command = new CBoardCarCommand().initBoardCarCommand(this.world, targetObj, this, ORDER_ACTION.MOVE_ENGAGE);
            return this.world.issueCommand(command);
          }
          if (this.getUnitType() === UNIT_TYPE.THIEF) {
            const command = new CStealCommand().initStealCommand(this.world, targetObj, this, 0);
            return this.world.issueCommand(command);
          }
          if (cellObj.getKind() === KIND.BUSINESS) {
            const cellOwner = cellObj.getOwner();
            const myOwner = this.owner;
            if (cellOwner !== myOwner && myOwner !== 0) {
              if (uint16(myOwner.isBribePanelEnabled()) !== 0) {
                const command = new CExtortCommand().initExtortCommand(this.world, cellObj as CBusinessBuilding, this);
                return this.world.issueCommand(command);
              }
            }
          }
          let orderCommand;
          if (this.unitType !== UNIT_TYPE.TERRORIST) {
            orderCommand = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, ORDER_ACTION.MOVE_ENGAGE);
          } else {
            orderCommand = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, ORDER_ACTION.MOVE);
          }
          return this.world.issueCommand(orderCommand);
        }
        case 0x42c357: {                      // ATTACK
          let command;
          if (this.unitType !== UNIT_TYPE.TERRORIST) {
            command = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, ORDER_ACTION.ATTACK);
          } else {
            command = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, ORDER_ACTION.ATTACK_TARGET);
          }
          return this.world.issueCommand(command);
        }
        case 0x42c3be: {                      // FORCE_GO_TO
          const command = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, ORDER_ACTION.MOVE);
          return this.world.issueCommand(command);
        }
        case 0x42c3ec: {                      // FORCE_ATTACK
          const command = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, ORDER_ACTION.ATTACK_TARGET);
          return this.world.issueCommand(command);
        }
        case 0x42c41a: {                      // FRENZY
          const command = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, ORDER_ACTION.FRENZY);
          return this.world.issueCommand(command);
        }
        case 0x42c445: {                      // EXTORT
          // the original passes the cell object without a kind test
          const command = new CExtortCommand().initExtortCommand(this.world, cellObj as CBusinessBuilding, this);
          return this.world.issueCommand(command);
        }
        case 0x42c470: {                      // PATROL
          let command = new CPatrolCommand();
          const host = this.getHostObject();
          command = command.initPatrolCommand(this.world, this, host, cellObj);
          return this.world.issueCommand(command);
        }
        case 0x42c4a4:                        // STAND_GROUND, 7
          return result;
        default:
          throw new Error('sub_42c1f6: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // Original: sub_42c503 at 0x42c503
    // Notifications (16-bit UNIT_COMMAND ids): STAND_GROUND cancels the current command, DISGUISE starts a disguise
    // (costs favours), ASK_COPS_TO_ARREST has the police arrest the unit (sender spends favours), PAY_SNITCH lets
    // sender buy the unit for SNITCH_PRICE.
    handleNotification(eventCode: number, sender: CPlayer | 0): any {
      let message = "";
      const code = eventCode & 0xffff;
      if (code === UNIT_COMMAND.STAND_GROUND) {
        let result = this.currentCommand;
        if (result) {
          result = result.cancelCommand();
        }
        this.commandFlagB4 = 0;
        return result;
      }
      if (code === UNIT_COMMAND.DISGUISE) {
        const owner = this.owner;
        if (!owner) return owner;
        const paid = owner.spendFavoursFor(FAVOUR.DISGUISE);
        if (paid === 0) return paid;
        const now = this.world.getGameTimeValue();
        this.disguiseStartTime = now | 0;
        return now;
      }
      if (code === UNIT_COMMAND.ASK_COPS_TO_ARREST) {
        if (!sender) {
          // UNVERIFIED: the original sets only the low 16 bits of the result (0xb); the upper bits are stale.
          return code;
        }
        let ok = 0;
        let typeId = this.unitType;
        if (typeId === UNIT_TYPE.THUG || typeId === UNIT_TYPE.PISTOL_MAN) {
          if (sender.spendFavoursFor(FAVOUR.ARREST_LOW) !== 0) ok = 1;
        }
        if (!ok) {
          typeId = this.unitType;
          if (typeId === UNIT_TYPE.SHOTGUN_MAN || typeId === UNIT_TYPE.TERRORIST || typeId === UNIT_TYPE.THOMPSON_MAN) {
            if (sender.spendFavoursFor(FAVOUR.ARREST_MID) !== 0) ok = 1;
          }
        }
        if (!ok) {
          const canPay = sender.hasFavoursFor(FAVOUR.ARREST_HIGH);
          if (canPay === 0) return canPay;
        }
        const arrestCommand = new CPoliceArrestCommand().initPoliceArrestCommand(this.world, this, 1);
        const now = this.world.getGameTimeValue();
        return this.world.scheduleEvent(arrestCommand, 1, now);
      }
      if (code !== UNIT_COMMAND.PAY_SNITCH) {
        // UNVERIFIED: the original sets only the low 16 bits of the result (the code); the upper bits are stale.
        return code;
      }
      if (!sender) {
        // UNVERIFIED: the original sets only the low 16 bits of the result (0xc); the upper bits are stale.
        return code;
      }
      const canAfford = sender.canAfford(SNITCH_PRICE);
      if (canAfford === 0) return canAfford;
      if (this.owner === sender) return canAfford;
      let show = 0;
      if (this.world.getLocalPlayer() === sender) {
        show = 1;
      } else {
        const owner = this.getOwner();
        const localPlayer = this.world.getLocalPlayer();
        if (owner === localPlayer) show = 1;
      }
      if (show) {
        const name = this.getTypeName();
        const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x13);   // "%s switches sides."
        message = format(fmt, name);
        const pos = this.getPosition();
        // The original never pops sprintf's arguments, so they are passed on as extra arguments here.
        postGameMessage(MESSAGE_KIND.INFO, pos, message, message, fmt, name);
      }
      this.setOwner(sender);
      return sender.spendMoney(SNITCH_PRICE);
    }

    // Original: sub_42c760 at 0x42c760
    // Default order on a clicked object: attack an enemy, extort a rival's business, or go there; modifier
    // selects the alternative commands (FORCE_ATTACK / FORCE_GO_TO).
    issueOrderOnTarget(target: CStaticObject, modifier: number) {
      if (this.getUnitType() === UNIT_TYPE.THIEF) {
        const pos = target.getPosition();
        return this.issueCommandAtCell(UNIT_COMMAND.GO_TO, pos);
      }
      let order = 1;                          // 1 = move/attack, 0 = extort (UNIT_COMMAND.EXTORT)
      if (target.getKind() === KIND.BUSINESS && target.getOwner() !== this.owner &&
          (target as CBusinessBuilding).getBusinessCategory() !== BUSINESS_CATEGORY.FORTIFICATION) {   // KIND.BUSINESS is a CBusinessBuilding
        const player = this.owner;
        if (!player) {
          order = 0;
        } else if ((player.isBribePanelEnabled() & 0xffff) !== 0) {
          order = 0;
        }
      }
      if (order) {
        if (this.isEnemyAt(target.getPosition()) !== 0) {
          if (modifier !== 0) {
            return this.issueCommandAtCell(UNIT_COMMAND.FORCE_ATTACK, target.getPosition());
          }
          return this.issueCommandAtCell(UNIT_COMMAND.ATTACK, target.getPosition());
        }
        if (modifier !== 0) {
          return this.issueCommandAtCell(UNIT_COMMAND.FORCE_GO_TO, target.getPosition());
        }
        return this.issueCommandAtCell(UNIT_COMMAND.GO_TO, target.getPosition());
      }
      return this.issueCommandAtCell(UNIT_COMMAND.EXTORT, target.getPosition());
    }

    // Original: sub_42c868 at 0x42c868
    // Returns UNIT_TYPES[type].fireRate (float32) truncated to uint16.
    getShotsPerAttack() {
      return crtFtoUint16(fromDouble(UNIT_TYPES[this.unitType].fireRate));
    }

    // Original: sub_42c890 at 0x42c890
    // A recently-fired UNIT_TYPE.HITMAN uses a fixed value against units on foot.
    getMinDamage(target: CMapObject) {
      if (target && target.getKind() === KIND.CHARACTER && (target as CCharacter).getUnitType() !== UNIT_TYPE.CADILLAC) {
        if (this.getUnitType() === UNIT_TYPE.HITMAN) {
          // fired within the last RECENT_SHOT_HOURS
          const now = this.world.getGameTimeValue();
          const shotWindow = (Math.imul(getBaseTimeInterval(), RECENT_SHOT_HOURS)) >>> 0;
          const windowEnd = addGameTime(this.lastShotTime.value, shotWindow) >>> 0;
          if (isUnsignedGreater(windowEnd, now) !== 0) {
            return 0x14;
          }
        }
        // the original keeps the upper 16 bits of type * 0x34
        const row = Math.imul(this.unitType, 0x34);
        return (row & 0xffff0000) | UNIT_TYPES[this.unitType].minDamageVsPerson;
      }
      const row2 = Math.imul(this.unitType, 0x34);
      return (row2 & 0xffff0000) | UNIT_TYPES[this.unitType].minDamage;
    }

    // Original: sub_42c960 at 0x42c960
    // A recently-fired UNIT_TYPE.HITMAN uses a fixed value against units on foot.
    getMaxDamage(target: CMapObject) {
      if (target && target.getKind() === KIND.CHARACTER && (target as CCharacter).getUnitType() !== UNIT_TYPE.CADILLAC) {
        if (this.getUnitType() === UNIT_TYPE.HITMAN) {
          // fired within the last RECENT_SHOT_HOURS
          const now = this.world.getGameTimeValue();
          const shotWindow = (Math.imul(getBaseTimeInterval(), RECENT_SHOT_HOURS)) >>> 0;
          const windowEnd = addGameTime(this.lastShotTime.value, shotWindow) >>> 0;
          if (isUnsignedGreater(windowEnd, now) !== 0) {
            return 0x1e;
          }
        }
        // the original keeps the upper 16 bits of type * 0x34
        const row = Math.imul(this.unitType, 0x34);
        return (row & 0xffff0000) | UNIT_TYPES[this.unitType].maxDamageVsPerson;
      }
      const row2 = Math.imul(this.unitType, 0x34);
      return (row2 & 0xffff0000) | UNIT_TYPES[this.unitType].maxDamage;
    }

    // Original: sub_42ca30 at 0x42ca30
    // distance is never read. Shooting from a car scales the value by 0.2.
    getHitChance(distance: number) {
      const host = this.getHostObject();
      if (host.getKind() === KIND.CHARACTER) {
        const hitChance = UNIT_TYPES[this.unitType].hitChance;
        return crtFtoUint16(mul(fromInt32(hitChance), fromDouble(CAR_HIT_CHANCE_FACTOR)));
      }
      // the original keeps the upper 16 bits of type * 0x34
      const row = Math.imul(this.unitType, 0x34);
      return (row & 0xffff0000) | UNIT_TYPES[this.unitType].hitChance;
    }

    // Original: sub_42ca90 at 0x42ca90
    getMaxHitPoints() {
      return UNIT_TYPES[this.unitType].maxHitPoints;
    }

    // Original: sub_42cab0 at 0x42cab0
    getAttackRadius() {
      const row = Math.imul(this.unitType, 0x34);
      // the original keeps the upper 16 bits of type * 0x34
      return (row & 0xffff0000) | UNIT_TYPES[this.unitType].attackRadius;
    }

    // Original: sub_42cad0 at 0x42cad0
    getScatterChance() {
      const row = Math.imul(this.unitType, 0x34);
      // the original keeps the upper 16 bits of type * 0x34
      return (row & 0xffff0000) | UNIT_TYPES[this.unitType].scatterChance;
    }

    // Original: sub_42caf0 at 0x42caf0
    /** Returns 1 if the given command id may be executed by this unit now. */
    canExecuteCommand(commandId: number) {
      const cmd = int16(commandId);
      if (this.unitType === UNIT_TYPE.COLLECTOR) return 0;
      if (this.isAlive() === 0) return 0;
      if ((this.getHostObject() as CMapObject | 0) === 0) return 0;
      if (this.getHostObject().getKind() === KIND.CHARACTER) return 0;
      if (this.getHostObject().getKind() === KIND.COP) return 0;
      if (this.world.getLocalPlayer() === this.owner) {
        if ((this.getMaxDamage(this) & 0xffff) === 0) {
          if (cmd === UNIT_COMMAND.ATTACK || cmd === UNIT_COMMAND.EXTORT || cmd === UNIT_COMMAND.PATROL) return 0;
        }
        if (cmd === UNIT_COMMAND.GO_TO || cmd === UNIT_COMMAND.ATTACK || cmd === UNIT_COMMAND.FORCE_GO_TO ||
            cmd === UNIT_COMMAND.STAND_GROUND || cmd === UNIT_COMMAND.FORCE_ATTACK || cmd === UNIT_COMMAND.FRENZY ||
            cmd === UNIT_COMMAND.EXTORT || cmd === UNIT_COMMAND.PATROL) {
          return 1;
        }
        if (cmd !== UNIT_COMMAND.DISGUISE) return 0;
        if ((this.owner as CPlayer).hasFavoursFor(FAVOUR.DISGUISE) === 0) return 0;
        // the previous disguise has run out
        const now = this.world.getGameTimeValue();
        const disguiseEnd = (Math.imul(getBaseTimeInterval(), DISGUISE_HOURS) + this.disguiseStartTime) | 0;
        if ((now | 0) > disguiseEnd) return 1;
        return 0;
      }
      if (cmd === UNIT_COMMAND.ASK_COPS_TO_ARREST) {
        // Ask the cops to arrest a rival unit: the favour cost depends on the unit type.
        let type = this.unitType;
        if (type === UNIT_TYPE.THUG || type === UNIT_TYPE.PISTOL_MAN) {
          if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.ARREST_LOW) !== 0) return 1;
        }
        type = this.unitType;
        if (type === UNIT_TYPE.SHOTGUN_MAN || type === UNIT_TYPE.TERRORIST || type === UNIT_TYPE.THOMPSON_MAN) {
          if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.ARREST_MID) !== 0) return 1;
        }
        if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.ARREST_HIGH) === 0) return 0;
        return 1;
      }
      if (cmd !== UNIT_COMMAND.PAY_SNITCH) return 0;
      if (this.isInformant() === 0) return 0;
      return 1;
    }

    // Original: sub_42cce5 at 0x42cce5
    /** Returns 1 if the command panel shows the button for this command id. */
    hasCommandButton(commandId: number) {
      const cmd = int16(commandId);
      if (this.unitType === UNIT_TYPE.COLLECTOR) return 0;
      if (this.isAlive() === 0) return 0;
      if ((this.getHostObject() as CMapObject | 0) === 0) return 0;
      if (this.getHostObject().getKind() === KIND.CHARACTER) return 0;
      if (this.getHostObject().getKind() === KIND.COP) return 0;
      if (this.world.getLocalPlayer() === this.owner) {
        if ((this.getMaxDamage(this) & 0xffff) === 0) {
          if (cmd === UNIT_COMMAND.ATTACK || cmd === UNIT_COMMAND.EXTORT || cmd === UNIT_COMMAND.PATROL) return 0;
        }
        if (cmd === UNIT_COMMAND.EXTORT) {
          if (((this.owner as CPlayer).isBribePanelEnabled() & 0xffff) === 0) return 0;
        }
        if (cmd === UNIT_COMMAND.GO_TO || cmd === UNIT_COMMAND.ATTACK || cmd === UNIT_COMMAND.EXTORT ||
            cmd === UNIT_COMMAND.PATROL) return 1;
        if (cmd !== UNIT_COMMAND.DISGUISE) return 0;
        if ((this.owner as CPlayer).hasFavoursFor(FAVOUR.DISGUISE) === 0) return 0;
        // the previous disguise has run out
        const now = this.world.getGameTimeValue();
        const disguiseEnd = (Math.imul(getBaseTimeInterval(), DISGUISE_HOURS) + this.disguiseStartTime) | 0;
        if ((now | 0) > disguiseEnd) return 1;
        return 0;
      }
      if (cmd === UNIT_COMMAND.ASK_COPS_TO_ARREST) {
        // Ask the cops to arrest a rival unit: the favour cost depends on the unit type.
        let type = this.unitType;
        if (type === UNIT_TYPE.THUG || type === UNIT_TYPE.PISTOL_MAN) {
          if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.ARREST_LOW) !== 0) return 1;
        }
        type = this.unitType;
        if (type === UNIT_TYPE.SHOTGUN_MAN || type === UNIT_TYPE.TERRORIST || type === UNIT_TYPE.THOMPSON_MAN) {
          if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.ARREST_MID) !== 0) return 1;
        }
        if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.ARREST_HIGH) === 0) return 0;
        return 1;
      }
      if (cmd !== UNIT_COMMAND.PAY_SNITCH) return 0;
      if (this.isInformant() === 0) return 0;
      return 1;
    }

    // Original: sub_42ced7 at 0x42ced7
    /** Returns 1 if the exposure time is the INFORMANT_EXPOSED_TIME sentinel. */
    isInformant() {
      if (this.exposedTime === INFORMANT_EXPOSED_TIME) return 1;
      return 0;
    }

    // Original: sub_42cef8 at 0x42cef8..0x42d24d
    // Selection / order acknowledgement voice for 16-bit events 1 and 2; other events go to the base class.
    // The per-type sounds are dispatched on the original's jump-table targets.
    playEventSound(eventId: number) {
      const evt = int16(eventId);
      let typeIdx;
      if (evt === 1) {
        if (this.world.getLocalPlayer() === this.owner && this.unitType !== UNIT_TYPE.COLLECTOR && this.isAlive() !== 0) {
          typeIdx = (this.unitType - 1) | 0;
          const tgt = ugt(typeIdx, 0xb) ? 0x42d23a : SELECT_VOICE_OWN_JUMP_TABLE[typeIdx];
          switch (tgt) {
            case 0x42d1a7: playGameSound(SOUND.BOMBMAN_CLICK, 0); break;
            case 0x42d1b5: playGameSound(SOUND.PISTOL_CLICK, 0); break;
            case 0x42d1c3: playGameSound(SOUND.SHOTGUN_CLICK, 0); break;
            case 0x42d1d4: playGameSound(SOUND.SNIPER_CLICK, 0); break;
            case 0x42d1e5: playGameSound(SOUND.HITMAN_CLICK, 0); break;
            case 0x42d1f3: playGameSound(SOUND.THOMPSON_CLICK, 0); break;
            case 0x42d204: playGameSound(SOUND.CAR_CLICK, 0); break;
            case 0x42d215: playGameSound(SOUND.GODFATHER_CLICK, 0); break;
            case 0x42d226: playGameSound(SOUND.THIEF_CLICK, 0); break;
            case 0x42d23a: playGameSound(SOUND.THUG_CLICK, 0); break;    // default
            default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable
          }
          // UNVERIFIED: the original returns a stale value here (left over from playGameSound).
          return;
        }
        const type = this.unitType;
        if (type === UNIT_TYPE.COLLECTOR) return type;
        typeIdx = type;
        const tgt = ugt(typeIdx, 0xc) ? 0x42cfdf : SELECT_VOICE_JUMP_TABLE[typeIdx];
        switch (tgt) {
          case 0x42cf5c: playGameSound(SOUND.PISTOL_CLICK_ENEMY, 0); break;
          case 0x42cf6d: playGameSound(SOUND.SHOTGUN_CLICK_ENEMY, 0); break;
          case 0x42cf81: playGameSound(SOUND.SNIPER_CLICK_ENEMY, 0); break;
          case 0x42cf95: playGameSound(SOUND.THOMPSON_CLICK_ENEMY, 0); break;
          case 0x42cfa9: playGameSound(SOUND.BOMBMAN_CLICK_ENEMY, 0); break;
          case 0x42cfba: playGameSound(SOUND.GODFATHER_CLICK_ENEMY, 0); break;
          case 0x42cfcb: playGameSound(SOUND.THIEF_CLICK_ENEMY, 0); break;
          case 0x42cfdf: playGameSound(SOUND.THUG_CLICK_ENEMY, 0); break;    // default
          default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable
        }
        // the original returns a stale value here (left over from playGameSound)
        return;
      }
      if (evt === 2) {
        const t = readTickCount();
        if ((t | 0) < ((this.lastVoiceTick + 0x3e8) | 0)) {
          typeIdx = this.unitType;
          const tgt = ugt(typeIdx, 0xb) ? 0x42d0a8 : ORDER_VOICE_QUICK_JUMP_TABLE[typeIdx];
          switch (tgt) {
            case 0x42d022: playGameSound(SOUND.SNIPER_ORDER_HURRY, 0); break;
            case 0x42d036: playGameSound(SOUND.HITMAN_ORDER_HURRY, 0); break;
            case 0x42d047: playGameSound(SOUND.BOMBMAN_ORDER_HURRY, 0); break;
            case 0x42d058: playGameSound(SOUND.THOMPSON_ORDER_HURRY, 0); break;
            case 0x42d06c: playGameSound(SOUND.PISTOL_ORDER_HURRY, 0); break;
            case 0x42d080: playGameSound(SOUND.SHOTGUN_ORDER_HURRY, 0); break;
            case 0x42d094: playGameSound(SOUND.THIEF_ORDER_HURRY, 0); break;
            case 0x42d0a8: playGameSound(SOUND.THUG_ORDER_HURRY, 0); break;    // default
            default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable
          }
        } else {
          typeIdx = this.unitType;
          const tgt = ugt(typeIdx, 0xc) ? 0x42d162 : ORDER_VOICE_JUMP_TABLE[typeIdx];
          switch (tgt) {
            case 0x42d0d2: playGameSound(SOUND.BOMBMAN_ORDER, 0); break;
            case 0x42d0e3: playGameSound(SOUND.PISTOL_ORDER, 0); break;
            case 0x42d0f4: playGameSound(SOUND.SHOTGUN_ORDER, 0); break;
            case 0x42d105: playGameSound(SOUND.SNIPER_ORDER, 0); break;
            case 0x42d116: playGameSound(SOUND.HITMAN_ORDER, 0); break;
            case 0x42d124: playGameSound(SOUND.THOMPSON_ORDER, 0); break;
            case 0x42d135: playGameSound(SOUND.CAR_GO, 0); break;
            case 0x42d143: playGameSound(SOUND.GODFATHER_ORDER, 0); break;
            case 0x42d151: playGameSound(SOUND.THIEF_ORDER, 0); break;
            case 0x42d162: playGameSound(SOUND.THUG_ORDER, 0); break;    // default
            default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable
          }
        }
        const tick = readTickCount();
        this.lastVoiceTick = tick | 0;
        return tick;
      }
      return super.playEventSound(eventId);
    }

    // Original: sub_42d2c1 at 0x42d2c1..0x42d5e3
    // Command panel plus portrait (a dying unit shows its death sprite). shiftHeld selects the alternate
    // buttons.
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
      // Button sprites come from COMMAND_BUTTON_SPRITES[command][unit type].
      if (this.world.getLocalPlayer() === this.owner) {
        if (this.hasCommandButton(UNIT_COMMAND.GO_TO) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(UNIT_COMMAND.FORCE_GO_TO, 0, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.FORCE_GO_TO][this.unitType], G.commandLabelForceGoTo, COMMAND_HOTKEYS[UNIT_COMMAND.FORCE_GO_TO]);
          } else {
            setGameHudButton(UNIT_COMMAND.GO_TO, 0, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.GO_TO][this.unitType], G.commandLabelGoTo, COMMAND_HOTKEYS[UNIT_COMMAND.GO_TO]);
          }
        } else {
          clearGameHudButton(0);
        }
        if (this.hasCommandButton(UNIT_COMMAND.ATTACK) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(UNIT_COMMAND.FORCE_ATTACK, 1, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.FORCE_ATTACK][this.unitType], G.commandLabelForceAttack, COMMAND_HOTKEYS[UNIT_COMMAND.FORCE_ATTACK]);
          } else {
            setGameHudButton(UNIT_COMMAND.ATTACK, 1, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.ATTACK][this.unitType], G.commandLabelAttack, COMMAND_HOTKEYS[UNIT_COMMAND.ATTACK]);
          }
        } else {
          clearGameHudButton(1);
        }
        if (this.hasCommandButton(UNIT_COMMAND.EXTORT) !== 0) {
          setGameHudButton(UNIT_COMMAND.EXTORT, 2, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.EXTORT][this.unitType], G.commandLabelExtort, COMMAND_HOTKEYS[UNIT_COMMAND.EXTORT]);
        } else {
          clearGameHudButton(2);
        }
        if (this.hasCommandButton(UNIT_COMMAND.STAND_GROUND) !== 0) {
          setGameHudButton(UNIT_COMMAND.STAND_GROUND, 3, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.STAND_GROUND][this.unitType], G.commandLabelStandGround, COMMAND_HOTKEYS[UNIT_COMMAND.STAND_GROUND]);
        } else {
          clearGameHudButton(3);
        }
        if (this.hasCommandButton(UNIT_COMMAND.DISGUISE) !== 0) {
          setGameHudButton(UNIT_COMMAND.DISGUISE, 4, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.DISGUISE][this.unitType], G.commandLabelDisguise, COMMAND_HOTKEYS[UNIT_COMMAND.DISGUISE]);
        } else {
          clearGameHudButton(4);
        }
        if (this.hasCommandButton(UNIT_COMMAND.PATROL) !== 0) {
          setGameHudButton(UNIT_COMMAND.PATROL, 5, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.PATROL][this.unitType], G.commandLabelPatrol, COMMAND_HOTKEYS[UNIT_COMMAND.PATROL]);
        } else {
          clearGameHudButton(5);
        }
      } else {
        if (this.hasCommandButton(UNIT_COMMAND.ASK_COPS_TO_ARREST) !== 0) {
          setGameHudButton(UNIT_COMMAND.ASK_COPS_TO_ARREST, 0, HUD_SPRITE.POLICE, G.commandLabelAskCopsToArrest, COMMAND_HOTKEYS[UNIT_COMMAND.FORCE_GO_TO]);
        } else {
          clearGameHudButton(0);
        }
        if (this.hasCommandButton(UNIT_COMMAND.PAY_SNITCH) !== 0) {
          setGameHudButton(UNIT_COMMAND.PAY_SNITCH, 1, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.DISGUISE][this.unitType], G.commandLabelPaySnitch, COMMAND_HOTKEYS[UNIT_COMMAND.FORCE_GO_TO]);
        } else {
          clearGameHudButton(1);
        }
        clearGameHudButton(2);
        clearGameHudButton(3);
        clearGameHudButton(4);
        clearGameHudButton(5);
      }
      const state = this.actionState;
      if (state >= ACTION_STATE.DYING_FIRST && state <= ACTION_STATE.GONE) {
        const sprite = this.getSpriteId();
        return surface.drawSprite(int16(sprite), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, 0);
      }
      const portrait = this.getPortraitSprite();
      return surface.drawSprite(int16(portrait), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_42d5e8 at 0x42d5e8..0x42d886
    // Command panel without portrait. shiftHeld selects the alternate buttons.
    drawGroupPanel(surface: CTileSet, shiftHeld: number) {
      // Button sprites come from COMMAND_BUTTON_SPRITES[command][unit type].
      if (this.world.getLocalPlayer() === this.owner) {
        if (this.hasCommandButton(UNIT_COMMAND.GO_TO) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(UNIT_COMMAND.FORCE_GO_TO, 0, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.FORCE_GO_TO][this.unitType], G.commandLabelForceGoTo, COMMAND_HOTKEYS[UNIT_COMMAND.FORCE_GO_TO]);
          } else {
            setGameHudButton(UNIT_COMMAND.GO_TO, 0, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.GO_TO][this.unitType], G.commandLabelGoTo, COMMAND_HOTKEYS[UNIT_COMMAND.GO_TO]);
          }
        } else {
          clearGameHudButton(0);
        }
        if (this.hasCommandButton(UNIT_COMMAND.ATTACK) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(UNIT_COMMAND.FORCE_ATTACK, 1, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.FORCE_ATTACK][this.unitType], G.commandLabelForceAttack, COMMAND_HOTKEYS[UNIT_COMMAND.FORCE_ATTACK]);
          } else {
            setGameHudButton(UNIT_COMMAND.ATTACK, 1, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.ATTACK][this.unitType], G.commandLabelAttack, COMMAND_HOTKEYS[UNIT_COMMAND.ATTACK]);
          }
        } else {
          clearGameHudButton(1);
        }
        if (this.hasCommandButton(UNIT_COMMAND.EXTORT) !== 0) {
          setGameHudButton(UNIT_COMMAND.EXTORT, 2, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.EXTORT][this.unitType], G.commandLabelExtort, COMMAND_HOTKEYS[UNIT_COMMAND.EXTORT]);
        } else {
          clearGameHudButton(2);
        }
        if (this.hasCommandButton(UNIT_COMMAND.STAND_GROUND) !== 0) {
          setGameHudButton(UNIT_COMMAND.STAND_GROUND, 3, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.STAND_GROUND][this.unitType], G.commandLabelStandGround, COMMAND_HOTKEYS[UNIT_COMMAND.STAND_GROUND]);
        } else {
          clearGameHudButton(3);
        }
        if (this.hasCommandButton(UNIT_COMMAND.DISGUISE) !== 0) {
          setGameHudButton(UNIT_COMMAND.DISGUISE, 4, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.DISGUISE][this.unitType], G.commandLabelDisguise, COMMAND_HOTKEYS[UNIT_COMMAND.DISGUISE]);
        } else {
          clearGameHudButton(4);
        }
        if (this.hasCommandButton(UNIT_COMMAND.PATROL) !== 0) {
          setGameHudButton(UNIT_COMMAND.PATROL, 5, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.PATROL][this.unitType], G.commandLabelPatrol, COMMAND_HOTKEYS[UNIT_COMMAND.PATROL]);
        } else {
          clearGameHudButton(5);
        }
      } else {
        if (this.hasCommandButton(UNIT_COMMAND.ASK_COPS_TO_ARREST) !== 0) {
          // (the force-go-to sprite, label and hotkey, as in the original)
          setGameHudButton(UNIT_COMMAND.ASK_COPS_TO_ARREST, 0, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.FORCE_GO_TO][this.unitType], G.commandLabelForceGoTo, COMMAND_HOTKEYS[UNIT_COMMAND.FORCE_GO_TO]);
        } else {
          clearGameHudButton(0);
        }
        clearGameHudButton(1);
        clearGameHudButton(2);
        clearGameHudButton(3);
        clearGameHudButton(4);
        clearGameHudButton(5);
      }
      // the original returns a stale value here
    }

    // Original: sub_42d890 at 0x42d890
    // Commands 3 and 7 are never enabled.
    isCommandEnabled(commandId: number) {
      if (this.canExecuteCommand(commandId) === 0) return 0;
      const cmd = int16(commandId);
      if (ugt(cmd, 8)) return 0;
      switch (COMMAND_ENABLED_JUMP_TABLE[cmd]) {
        case 0x42d8c3: return 1;
        case 0x42d8ba: return 0;
        default: throw new Error('sub_42d890: unexpected jump target');   // unreachable
      }
    }

    // Original: sub_42d8d0 at 0x42d8d0..0x42e380
    // Sprite index for the current state: picks one of the sprite tables above by the state (dying, idle, walking,
    // attacking) and by how the local player sees the unit, then looks up the unit type.
    getSpriteId() {
      // Direction offset of the walking and attacking sprites (0x42d8d0: jump table by actionState - 1).
      let direction = 0;
      let attacking = 0;
      switch ((this.actionState - 1) | 0) {
        case 0: direction = 1; break;                       // actionState 1
        case 2: direction = 3; break;                       // 3
        case 3: direction = 2; break;                       // 4
        case 4: direction = 1; attacking = 1; break;        // 5
        case 5: attacking = 1; break;                       // 6
        case 6: direction = 3; attacking = 1; break;        // 7
        case 7: direction = 2; attacking = 1; break;        // 8
        default:                                            // actionState 2 and states outside 1..8 (0x42e249)
          if (this.actionState >= ACTION_STATE.DYING_FIRST && this.actionState < ACTION_STATE.GONE) {
            return this.spriteFromTable(DEATH_SPRITES, this.getSpriteView());
          }
      }
      if (this.currentCommand === 0 && attacking === 0) {   // 0x42d907
        const sprite = this.spriteFromTable(IDLE_SPRITES, this.getSpriteView());
        if (sprite !== USE_WALK_SPRITE) {
          return sprite;
        }
      }
      // 0x42da67
      const view = this.getSpriteView();
      const first = this.spriteFromTable(attacking !== 0 ? ATTACK_SPRITES : WALK_SPRITES, view);
      // UNVERIFIED: the original sets only the low 16 bits of the result; the upper bits are stale. The
      // 16-bit value is returned (callers sign-extend it).
      return int16(first + direction) & 0xffff;
    }

    /** How the local player sees this unit (getSpriteId): a disguised enemy looks like one of its own. */
    getSpriteView(): SpriteView {
      if (this.world.getLocalPlayer() === this.owner || this.isDisguised() !== 0) {
        return "own";
      }
      return (this.world.getLocalPlayer() as CLocalPlayer).getRelation(this.owner) === RELATION.ALLY ? "ally" : "enemy";
    }

    /** Looks up this unit's type in one of getSpriteId's tables for the given view. */
    spriteFromTable(tables: Record<SpriteView, SpriteTable>, view: SpriteView): number {
      const table = tables[view];
      const type = this.unitType;
      const entry = type >= 0 && type < table.byType.length ? table.byType[type] : table.other;
      if (entry === CADILLAC) {
        return this.cadillacSpriteId(CADILLAC_SPRITES[view]);
      }
      if (typeof entry === "number") {
        return entry;
      }
      return this.carriedMoney !== 0 ? entry[0] : entry[1];
    }

    /**
     * The cadillac's sprite: one of four facings, first..first + 3, chosen by comparing the cell's distances to the
     * right and bottom edges of its city block with the block's width.
     */
    cadillacSpriteId(first: number): number {
      const block = this.hostObject.getParentBlock() as CCityBlock;
      // block is always a CCityBlock (the parent block is only ever set to one). A null parent crashes the
      // original and throws here.
      const [rectLo, rectHi] = block.getBlockRect();   // packed x0 | x1 << 16, y0 | y1 << 16
      const x1 = highInt16(rectLo);
      const toRight = (x1 - int16(this.mobileCellPos)) | 0;
      const toBottom = highInt16(rectHi) - highInt16(this.mobileCellPos);
      const sum = (toRight + toBottom) | 0;
      const widthMinusOne = (x1 - int16(rectLo)) | 0;
      if (toRight <= toBottom) {
        return sum < ((widthMinusOne + 1) | 0) ? first + 1 : first + 2;
      }
      return sum < widthMinusOne ? first : first + 3;
    }

    // Original: sub_42e385 at 0x42e385
    // Walking units (actionState 1..4) use one per-type radius, other living units another; a dying unit's
    // radius shrinks with the death animation (never below 1).
    getVisionRadius() {
      const state = this.actionState;
      if (state === ACTION_STATE.WALK_Y_MINUS || state === ACTION_STATE.WALK_Y_PLUS || state === ACTION_STATE.WALK_X_MINUS ||
          state === ACTION_STATE.WALK_X_PLUS) {
        const row = Math.imul(this.unitType, 0x34);
        // the original keeps the upper 16 bits of type * 0x34
        return (row & 0xffff0000) | UNIT_TYPES[this.unitType].walkVisionRadius;
      }
      if (this.actionState < ACTION_STATE.DYING_FIRST) {
        const row = Math.imul(this.unitType, 0x34);
        // the original keeps the upper 16 bits of type * 0x34
        return (row & 0xffff0000) | UNIT_TYPES[this.unitType].visionRadius;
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
    // Callers use only the low 16 bits of the result.
    /** Returns the larger of the two per-type vision radii (visionRadius / walkVisionRadius). */
    getMaxVisionRadius() {
      const maxRadius = UNIT_TYPES[this.unitType].walkVisionRadius;
      if (maxRadius > UNIT_TYPES[this.unitType].visionRadius) {
        // UNVERIFIED: the original's upper 16 bits are garbage here; only the 16-bit value is returned.
        return maxRadius & 0xffff;
      }
      const row = Math.imul(this.unitType, 0x34);
      // the original keeps the upper 16 bits of type * 0x34
      return (row & 0xffff0000) | UNIT_TYPES[this.unitType].visionRadius;
    }

    // Original: sub_42e454 at 0x42e454
    // 1 while attacking (actionState 5..8) or when the last hit is no older than one base time interval,
    // else 0.
    isUnderAttack() {
      const state = this.actionState;
      if (state === ACTION_STATE.ATTACK_Y_MINUS || state === ACTION_STATE.ATTACK_X_PLUS || state === ACTION_STATE.ATTACK_Y_PLUS ||
          state === ACTION_STATE.ATTACK_X_MINUS) {
        return 1;
      }
      const expireTime = addGameTime(this.lastHitTime.value, getBaseTimeInterval() >>> 0);
      const now = this.world.getGameTimeValue();
      if (ult(expireTime, now)) {
        return 0;
      }
      return 1;
    }

    // Original: sub_42e4c1 at 0x42e4c1
    /** Zeroes HP, notifies current command, posts NOTIFY.UNIT_REMOVED, removes unit from world. */
    arrest() {
      this.hitPoints = 0;
      const command = this.currentCommand;
      if (command) {
        command.cancelCommand();
      }
      this.notifyChange(NOTIFY.UNIT_REMOVED);
      return this.world.unregisterObject(this);
    }

    // Original: sub_42e4f3 at 0x42e4f3
    /** Per-type flag (UNIT_TYPES[type].canFireFromCar); gates attacking while riding in a car. */
    canFireFromCar() {
      const row = Math.imul(this.unitType, 0x34);
      // the original keeps the upper 16 bits of type * 0x34
      return (row & 0xffff0000) | UNIT_TYPES[this.unitType].canFireFromCar;
    }

    // Original: sub_42e511 at 0x42e511
    // Draw offset for the walk direction. (The original stores the offsets through pointers.)
    getDrawOffset(flag: number): { dx: number; dy: number } {
      let dx = 0;
      let dy = 0;
      // The step offset shrinks as stepCountdown runs down: 20 px in x and 10 px in y per step.
      const offX = idiv32(Math.imul(this.stepCountdown, 0x14), getAppTicksPerSecond(), 0x42e537);
      const offY = idiv32(Math.imul(this.stepCountdown, 0xa), getAppTicksPerSecond(), 0x42e552);
      const stateIdx = (this.actionState - 1) | 0;
      const tgt = ugt(stateIdx, 3) ? 0x42e5ee : DRAW_OFFSET_JUMP_TABLE[stateIdx];
      switch (tgt) {
        case 0x42e573:
          dx = offX;
          dy = offY;
          if (flag !== 0) break;
          if (offX <= 0xa) break;
          dx = (dx + -0x14) | 0;
          dy = (dy + -0xa) | 0;
          break;
        case 0x42e590:
          dx = offX;
          dy = (-offY) | 0;
          if (flag !== 0) break;
          if (offX <= 0xa) break;
          dx = (dx + -0x14) | 0;
          dy = (dy + 0xa) | 0;
          break;
        case 0x42e5af:
          dx = (-offX) | 0;
          dy = (-offY) | 0;
          if (flag !== 0) break;
          if (offX <= 0xa) break;
          dx = (dx + 0x14) | 0;
          dy = (dy + 0xa) | 0;
          break;
        case 0x42e5d1:
          dx = (-offX) | 0;
          dy = offY;
          if (flag !== 0) break;
          if (offX <= 0xa) break;
          dx = (dx + 0x14) | 0;
          dy = (dy + -0xa) | 0;
          break;
        case 0x42e5ee:
          dx = 0;
          dy = 0;
          break;
        default:
          throw new Error('sub_42e511: no block at 0x' + (tgt >>> 0).toString(16));
      }
      return { dx, dy };
    }

    // Original: sub_42e600 at 0x42e600
    getPickHeight() {
      return 0x1e;
    }

    // Original: sub_42e610 at 0x42e610
    // Animation class of the current state: 0 walking/ordered, 1 attacking, 2 idle, 3 dying.
    getAnimationKind() {
      const state = this.actionState;
      let tgt = ugt(state, 8) ? 0x42e633 : ANIMATION_KIND_JUMP_TABLE[state];
      if (tgt === 0x42e633) {
        const stateVal = this.actionState;
        if (stateVal >= ACTION_STATE.DYING_FIRST && stateVal < ACTION_STATE.GONE) {
          return 3;
        }
        if (this.currentCommand !== 0) {
          tgt = 0x42e626;
        } else {
          tgt = 0x42e654;
        }
      }
      switch (tgt) {
        case 0x42e626:
          return 0;
        case 0x42e62b:
          return 1;
        case 0x42e654:
          return 2;
        default:
          throw new Error('sub_42e610: no block at 0x' + (tgt >>> 0).toString(16));
      }
    }

    // Original: sub_42e660 at 0x42e660..0x42e8c5
    // Animation tick: advances animFrame per animation class; idle units occasionally fidget and the local
    // player's idle units sometimes say a random line. Returns nothing (the original returns a stale value).
    advanceAnimation(tileSet: CTileSet, force: number): any {
      if (this.stepCountdown > 0) {
        this.stepCountdown = ((this.stepCountdown - 1) << 16) >> 16;
      }
      const spriteId = int16(this.getSpriteId());
      switch (int16(this.getAnimationKind())) {
        case 0:                               // walking (0x42e6a1): loop through the sprite's frames
          this.idleFidgetCount = 0;
          if (tileSet.getTileFrameCount(spriteId) > this.animFrame) {
            this.advanceTileFrame(tileSet, spriteId);
          } else {
            this.animFrame = 0;
          }
          return;
        case 1: {                             // attacking (0x42e6be): steps once fireAnimCounter reaches the interval
          this.idleFidgetCount = 0;
          if (getAppTicksPerSecond() <= this.animFrame || int16(this.getFireInterval()) > this.fireAnimCounter) {
            this.animFrame = 0;
            return;
          }
          const ticksPerSecond = getAppTicksPerSecond();
          if (ticksPerSecond === ((this.animFrame + 1) | 0)) {
            this.fireAnimCounter = 0;
          }
          const nextFrame = (this.animFrame + 1) | 0;
          this.animFrame = irem32(nextFrame, getAppTicksPerSecond(), 0x42e708);
          return;
        }
        case 2: {                             // idle (0x42e712)
          const frameCount = tileSet.getTileFrameCount(spriteId);
          const frame = this.animFrame;
          if (!(frameCount > frame)) {
            this.animFrame = 0;
          } else if (frame <= 0) {
            this.startIdleFidget();
          } else if (force !== 0) {
            this.advanceTileFrame(tileSet, spriteId);
          }
          return;
        }
        case 3:                               // dying (0x42e8a7): run up to frame 4 and stay there
          this.idleFidgetCount = 0;
          if (this.animFrame >= 4) {
            this.animFrame = 4;
          } else {
            this.animFrame = (this.animFrame + 1) | 0;
          }
          return;
        default:
          return;
      }
    }

    /** Steps animFrame to the next frame of the sprite, wrapping at its frame count (advanceAnimation, 0x42e73c). */
    advanceTileFrame(tileSet: CTileSet, spriteId: number) {
      const nextFrame = (this.animFrame + 1) | 0;
      this.animFrame = irem32(nextFrame, tileSet.getTileFrameCount(spriteId), 0x42e74e);
    }

    /**
     * Idle unit on frame 0 (advanceAnimation, 0x42e755): now and then starts a fidget. The fidget counter (reset by
     * the walking, attacking and dying animations) makes every 16th fidget in a row of a local player's unit play
     * one of its five idle voices.
     */
    startIdleFidget() {
      if ((tickRandomCountdown() & 0xffff) === 0) {
        return;
      }
      this.idleFidgetCount = ((this.idleFidgetCount + 1) << 16) >> 16;
      this.animFrame = 1;
      if (this.world.getLocalPlayer() !== this.owner) {
        return;
      }
      if (this.idleFidgetCount <= 0xf) {
        return;
      }
      this.idleFidgetCount = 0;
      const type = this.unitType;
      const firstSound = type >= 0 && type < IDLE_VOICE_SOUNDS.length ? IDLE_VOICE_SOUNDS[type] : SOUND.THUG_IDLE1;
      // (The original passes a register that is 0 here as the second argument.)
      playGameSound((((readTickCount() | 0) % 5) + firstSound) | 0, 0);
    }

    // Original: sub_42e8d0 at 0x42e8d0..0x42eb6b
    // Draws the unit at (drawX, drawY) with its walk offset; attacking units pick their frame from the
    // per-type attack tables or the shot effect counter. animate is never read.
    drawMobile(tileSet: CTileSet, drawX: number, drawY: number, animate: number) {
      let baseY = drawY;
      if ((this.getAnimationKind() & 0xffff) === 3) {
        baseY = (baseY + -4) | 0;
      } else {
        baseY = (baseY + -8) | 0;
      }
      const offset = this.getDrawOffset(0);
      const visible = this.isVisible();
      if (visible === 0) {
        return visible;
      }
      let frame: number;
      let showsShotEffect = false;            // the sniper's and shotgun man's muzzle flash: frame = shotEffectFrame
      if (int16(this.getAnimationKind()) === 1) {
        switch (this.unitType) {              // attacking: a jump table for types 0..9
          case UNIT_TYPE.THUG:                // 0x42e947
            frame = this.attackFrame(ATTACK_FRAMES_TYPE0);
            break;
          case UNIT_TYPE.PISTOL_MAN:          // 0x42e98b
            frame = this.attackFrame(ATTACK_FRAMES_TYPE1);
            break;
          case UNIT_TYPE.THOMPSON_MAN:        // 0x42e9cf
            frame = this.attackFrame(ATTACK_FRAMES_TYPE2);
            break;
          case UNIT_TYPE.HITMAN:              // 0x42ea65
            frame = this.attackFrame(ATTACK_FRAMES_TYPE9);
            break;
          case UNIT_TYPE.SNIPER:              // 0x42ea13
            if (this.animFrame > 9) {
              this.animFrame = 0;
            }
            if (this.shotEffectFrame > 0xb) {
              this.shotEffectFrame = -1;
            }
            showsShotEffect = this.shotEffectFrame > 0;
            frame = showsShotEffect ? this.shotEffectFrame : 0;
            break;
          case UNIT_TYPE.SHOTGUN_MAN:         // 0x42eb14
            if (this.animFrame > 9) {
              this.animFrame = 0;
            }
            if (this.shotEffectFrame > 2) {
              this.shotEffectFrame = -1;
            }
            showsShotEffect = this.shotEffectFrame > 0;
            frame = showsShotEffect ? this.shotEffectFrame : 0;
            break;
          default:                            // 0x42eaea: the other types (and types past 9)
            frame = this.animFrame;
            break;
        }
      } else {
        // 0x42eaa6: dying units use the death table (the original's test includes state 0x1b here).
        const state = this.actionState;
        if (state < ACTION_STATE.DYING_FIRST || state > ACTION_STATE.GONE) {
          frame = this.animFrame;
        } else {
          frame = DEATH_FRAMES[getAppTicksPerSecond()][this.animFrame];
        }
      }
      // 0x42eb06 (0x42eb41 with the muzzle flash)
      const y = (baseY + offset.dy) | 0;
      const x = (drawX + offset.dx) | 0;
      const spriteId = this.getSpriteId();
      const result = tileSet.drawSprite(int16(spriteId), x, y, frame);
      if (showsShotEffect) {
        this.shotEffectFrame = (this.shotEffectFrame + 1) | 0;
      }
      return result;
    }

    /** drawMobile's attack frame from a per-type table, indexed [ticksPerSecond][animFrame]; animFrame wraps past 9. */
    attackFrame(frames: number[][]): number {
      if (this.animFrame > 9) {
        this.animFrame = 0;
      }
      return frames[getAppTicksPerSecond()][this.animFrame];
    }

    // Original: sub_42eb70 at 0x42eb70
    // Portrait sprite per unit type; unknown types fall back to getSpriteId().
    getPortraitSprite() {
      const typeId = this.unitType;
      const tgt = ugt(typeId, 0xc) ? 0x42ebfb : PORTRAIT_JUMP_TABLE[typeId];
      switch (tgt) {
        case 0x42eb8d: return 0xdaf;
        case 0x42eb97: return 0xdb0;
        case 0x42eba1: return 0xdb1;
        case 0x42ebab: return 0xdb2;
        case 0x42ebb5: return 0xae6;
        case 0x42ebbf: return 0xdae;
        case 0x42ebc9: return 0xdad;
        case 0x42ebd3: return 0xd93;
        case 0x42ebdd: return 0xd94;
        case 0x42ebe7: return 0xdb9;
        case 0x42ebf1: return 0xdbb;
        case 0x42ebfb:
          return this.getSpriteId();
        default:
          throw new Error('sub_42eb70: no block at 0x' + (tgt >>> 0).toString(16));
      }
    }

    // Original: sub_42ec08 at 0x42ec08
    /** 1 if disguised within the last DISGUISE_HOURS and not fired within the last RECENT_SHOT_HOURS. */
    isDisguised() {
      const now = this.world.getGameTimeValue();
      const disguiseEnd = (Math.imul(getBaseTimeInterval(), DISGUISE_HOURS) + this.disguiseStartTime) | 0;
      if (now >= disguiseEnd) {
        return 0;
      }
      const readyTime = addGameTime(this.lastShotTime.value, Math.imul(getBaseTimeInterval(), RECENT_SHOT_HOURS) >>> 0);
      return ult(readyTime, this.world.getGameTimeValue()) ? 1 : 0;
    }

    // Original: sub_42ec88 at 0x42ec88
    /** 1 while now < exposure time + 61, i.e. location revealed. */
    isExposed() {
      const now = this.world.getGameTimeValue();
      const deadline = (this.exposedTime + 0x3d) | 0;
      if (now < deadline) {
        return 1;
      }
      return 0;
    }

    // Original: sub_42ecc2 at 0x42ecc2
    // Returns time.
    /** Sets the exposure timestamp; INFORMANT_EXPOSED_TIME marks a permanent informant. */
    setExposedTime(time: number) {
      this.exposedTime = time | 0;
      return time;
    }

    // Original: sub_42ece0 at 0x42ece0
    // An inactive unit is not deleted yet; its HP is set to 0 instead.
    canBeDeleted() {
      if (this.isActive !== 0) {
        return 1;
      }
      this.hitPoints = 0;
      return 0;
    }

    // Original: sub_42f9c0 at 0x42f9c0
    /** Sets the unit's name (up to 100 chars); returns it. */
    setUnitName(name: string | 0) {
      this.unitName = cString(name).slice(0, 0x64);         // strncpy into char[0x64]
      return this.unitName;
    }

    // Original: sub_42f9f0 at 0x42f9f0
    getKind(): number {
      return KIND.CHARACTER;
    }

    // Original: sub_42fa00 at 0x42fa00
    // Returns the unit's own name.
    getTypeName(): string | 0 {
      return this.unitName;
    }

    // Original: sub_42fa20 at 0x42fa20
    getFootprintSize() {
      return 0;
    }

    // Original: sub_42fa30 at 0x42fa30
    getCurrentCommand() {
      return this.currentCommand;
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
      return salary;
    }

    // Original: sub_42fac0 at 0x42fac0
    /** Returns the unit type index into the unit stats table. */
    getUnitType() {
      return this.unitType;
    }

    // Original: sub_42fae0 at 0x42fae0
    /** Sets the behaviour/order mode used by the vision/target scan. */
    setOrderMode(mode: number) {
      this.orderMode = mode | 0;
      return mode;
    }

    // Original: sub_42fb00 at 0x42fb00
    /** Sets the order/attack target object. */
    setOrderTarget(target: CMapObject | 0) {
      this.orderTarget = target;
      return target;
    }

    // Original: sub_42fb20 at 0x42fb20
    // UNVERIFIED: the original returns only the 16-bit value (the upper bits are stale).
    /** Sets current hit points (16-bit). */
    setCurrentHp(hp: number) {
      const value = hp & 0xffff;
      this.hitPoints = value;
      return value;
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
      return amount;
    }

    // Original: sub_42fba0 at 0x42fba0
    /** Resets carried money to zero. */
    clearCarriedMoney() {
      this.carriedMoney = 0;
      return this;
    }

    // Original: sub_42fbc0 at 0x42fbc0
    /** Clears the alive/valid flag so the unit gets removed. */
    markForRemoval() {
      this.isActive = 0;
      return this;
    }

    // Original: sub_42fbe0 at 0x42fbe0
    // UNVERIFIED: the original returns only the 16-bit value (the upper bits are stale).
    /** Sets aiControlDisabled (scenario flag; nonzero makes AI skip ordering this unit). */
    setAiControlDisabled(flag: number) {
      const value = flag & 0xffff;
      this.aiControlDisabled = (value << 16) >> 16;
      return value;
    }

    // Original: sub_42fc00 at 0x42fc00
    /** Returns aiControlDisabled; AI gives no orders to units with it set. */
    isAiControlDisabled() {
      // UNVERIFIED: the original's upper 16 bits are garbage here; the int16 field value is returned.
      return this.aiControlDisabled;
    }

    // Original: sub_42a150 at 0x42a150
    // Returns this.
    /** Constructor (CCharacter). */
    initCharacter(world: CWorld, host: CRoad, type: number, player: CPlayer): this {
      this.initMobileObject(world, host);
      this.lastHitTime.clearValue();           // CPtr init
      this.lastShotTime.clearValue();           // CPtr init
      setClass(this, CCharacter);
      // command button labels from the string table
      G.commandLabelGoTo = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0);
      G.commandLabelAttack = G.stringTable.getString(TEXT_GROUP.CHARACTER, 1);
      G.commandLabelExtort = G.stringTable.getString(TEXT_GROUP.CHARACTER, 3);
      G.commandLabelStandGround = G.stringTable.getString(TEXT_GROUP.CHARACTER, 4);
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
        const name = world.pickUniqueRandomName(1, player);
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
      this.commandFlagB4 = 0;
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
      this.lastVoiceTick = -1000;
      const hitInit = (-0xa) >>> 0;
      this.lastHitTime.setValue(hitInit);
      const shotInit = 0;
      this.lastShotTime.setValue(shotInit);
      this.disguiseStartTime = (-Math.imul(getBaseTimeInterval(), DISGUISE_HOURS) - 1) | 0;
      this.exposedTime = -62;
      this.isActive = 1;
      this.shotEffectFrame = -1;
      this.aiControlDisabled = 0;
      return this;
    }

    // Vtable slot 0x1a0 (arrest). CCop.arrestTarget calls it through the slot with a stray argument, which arrest
    // never reads.
    vt1a0(unusedArg: number) {
      return this.arrest();
    }

}

