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
import { CBoardCarCommand, CExtortCommand, CGameObject, CMobileObject, CObjectActionCommand, CPatrolCommand, CPoliceArrestCommand, CPtr, CStealCommand, CUnitOrderCommand, MOBILE_EVENT, randomBelow, setClass } from "./classes.ts";
import { cString, crtFtoUint16, format } from "./crt.ts";
import { COMMAND_BUTTON_SPRITES, COMMAND_HOTKEYS, UNIT_TYPES } from "./gameData.ts";
import { addGameTime, getAppTicksPerSecond, getBaseTimeInterval, getMinutesPerDay, getMinutesPerWeek, getMinutesPerWeekIndirect, readTickCount } from "./gameTime.ts";
import { BUSINESS_CATEGORY, FACTORY_ID, FAVOUR, KIND, STRUCTURE_KIND, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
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

// Fraction of the maximum hit points healed per heal tick (float32 0.1).
const HEAL_FRACTION = 0.10000000149011612;
// Initial "nearest so far" distance of the target searches (float32).
const FAR_DISTANCE = 10000;
// Distance up to which a unit in order mode 1 (and a terrorist against a cadillac) attacks (float32).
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
// getSpriteId: byActionState is indexed by actionState - 1 (0..7), the others by unit type (named after the
// dispatching block).
const SPRITE_JUMP_TABLES = {
    byActionState: [0x42e1ff, 0x42e249, 0x42e1f4, 0x42d901, 0x42e22c, 0x42e23a, 0x42e21b, 0x42e20a],
    at42e280: [
        0x42e296, 0x42e2a1, 0x42e2ac, 0x42e2b7, 0x42e2c2, 0x42e2d8, 0x42d9da, 0x42dafb, 0x42dae5, 0x42daf0, 0x42dd4f,
        0x42dd42, 0x42e2cd,
    ],
    at42dd5a: [
        0x42dd90, 0x42dd9b, 0x42dda6, 0x42ddb1, 0x42ddbc, 0x42ddc7, 0x42de1d, 0x42e1d0, 0x42df98, 0x42dfa3, 0x42dfc2,
        0x42dfae,
    ],
    at42dfcd: [
        0x42dfe3, 0x42dfee, 0x42dff9, 0x42e004, 0x42e00f, 0x42e025, 0x42ded6, 0x42e1e2, 0x42e0a8, 0x42e0b3, 0x42e0d2,
        0x42e0be, 0x42e01a,
    ],
    at42d93e: [
        0x42da06, 0x42d954, 0x42d95f, 0x42d96a, 0x42d975, 0x42d98b, 0x42d9da, 0x42da4a, 0x42d9e5, 0x42d9f0, 0x42da06,
        0x42d9fb, 0x42d980,
    ],
    at42da11: [
        0x42da3f, 0x42e0dd, 0x42e0e8, 0x42e0f3, 0x42e0fe, 0x42e109, 0x42de1d, 0x42da4a, 0x42de28, 0x42de33, 0x42da3f,
        0x42de3e, 0x42de49,
    ],
    at42da4a: [
        0x42da5c, 0x42de54, 0x42de5f, 0x42de6a, 0x42de75, 0x42de80, 0x42ded6, 0x42da67, 0x42dee1, 0x42deec, 0x42da5c,
        0x42def7, 0x42df02,
    ],
    at42da86: [
        0x42daa3, 0x42db13, 0x42db1b, 0x42db22, 0x42db2d, 0x42db38, 0x42db38, 0x42db43, 0x42e15d, 0x42e168, 0x42daa3,
        0x42e173, 0x42db5b,
    ],
    at42df0d: [
        0x42df23, 0x42df2e, 0x42df39, 0x42db22, 0x42df44, 0x42db38, 0x42db38, 0x42daa3, 0x42df4f, 0x42df5a, 0x42daa3,
        0x42df5a,
    ],
    at42e332: [
        0x42e375, 0x42dc24, 0x42dc41, 0x42dc5e, 0x42dc7b, 0x42dc98, 0x42e18b, 0x42e1b1, 0x42dce7, 0x42dd04, 0x42dd2c,
        0x42dcae, 0x42dd21,
    ],
    at42db66: [
        0x42db83, 0x42db8e, 0x42db99, 0x42dc65, 0x42dba4, 0x42e196, 0x42e196, 0x42dd37, 0x42dbaf, 0x42dbba, 0x42dd37,
        0x42dbba,
    ],
    at42dbc5: [
        0x42dbd7, 0x42dbe2, 0x42dbed, 0x42dc70, 0x42dbf8, 0x42dca3, 0x42dca3, 0x42dc19, 0x42dc03, 0x42dc0e, 0x42dc19,
        0x42dc0e,
    ],
};
const DRAW_OFFSET_JUMP_TABLE = [0x42e5d1, 0x42e5af, 0x42e590, 0x42e573];   // actionState - 1 (0..3)
// Indexed by actionState 0..8.
const ANIMATION_KIND_JUMP_TABLE = [
    0x42e654, 0x42e626, 0x42e626, 0x42e626, 0x42e626, 0x42e62b, 0x42e62b, 0x42e62b, 0x42e62b,
];
const ADVANCE_ANIMATION_JUMP_TABLE = [0x42e6a1, 0x42e6be, 0x42e712, 0x42e8a7];   // animation kind 0..3
// Indexed by unit type 0..11.
const IDLE_VOICE_JUMP_TABLE = [
    0x42e7a2, 0x42e7c8, 0x42e863, 0x42e825, 0x42e806, 0x42e7a2, 0x42e7a2, 0x42e7a2, 0x42e7e7, 0x42e844, 0x42e7a2,
    0x42e885,
];
// Indexed by unit type 0..9.
const ATTACK_DRAW_JUMP_TABLE = [
    0x42e947, 0x42e98b, 0x42e9cf, 0x42eaea, 0x42ea13, 0x42eaea, 0x42eaea, 0x42eaea, 0x42eb14, 0x42ea65,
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
    /** Returns default order mode: 3 for a UNIT_TYPE.TERRORIST, else 1. */
    getDefaultOrderMode() {
      const matchType = 3;
      let mode = 1;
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
          if (this.actionState >= 0x1b) {
            this.world.unregisterObject(this);
            this.notifyChange(8);
            break;
          }
          const now = this.world.getGameTimeValue();
          const dieNext = ((now + getBaseTimeInterval()) | 0) >>> 0;
          this.world.scheduleEvent(this, CHARACTER_EVENT.DEATH_ANIMATION, dieNext);
          break;
        }
        case 4: {                   // MOBILE_EVENT.SCAN: scan the surroundings
          if (this.actionState >= 0x1b) {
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
    /** If target in range, schedules a CUnitOrderCommand attack (mode 3) order on it. */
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
        command = command.initUnitOrderCommand(this.world, (target as CMobileObject).getHostObject(), this, 3);
      } else {
        command = new CUnitOrderCommand().initUnitOrderCommand(this.world, target, this, 3);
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
          this.actionState = 4;
          this.stepCountdown = int16(getAppTicksPerSecond());
          break;
        case 1:
          this.actionState = 3;
          this.stepCountdown = int16(getAppTicksPerSecond());
          break;
        case 2:
          this.actionState = 2;
          this.stepCountdown = int16(getAppTicksPerSecond());
          break;
        case 3:
          this.actionState = 1;
          this.stepCountdown = int16(getAppTicksPerSecond());
          break;
        default:
          this.actionState = 3;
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
                  if (this.owner.getRelation(objOwner) === 1) {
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
                    if (this.owner.getRelation(unitOwner) === 1) {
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
          case 0: {
            const defaultMode = this.getDefaultOrderMode();
            this.orderMode = defaultMode | 0;
            return defaultMode;
          }
          case 1: {
            // (isTargetInRange is 0 for a 0 target, so orderTarget is set wherever it is attacked below.)
            if (!this.isTargetInRange(this.orderTarget)) {
              return 0;
            }
            this.isAutoTargeting = 0;
            this.orderMode = this.getDefaultOrderMode() | 0;
            (this.currentCommand as CUnitOrderCommand).cancelCommand();
            return this.attack(this.orderTarget as CMapObject);
          }
          case 2: {
            if (!nearestUnit) {
              return actionMode;                 // 2, the getActionMode result
            }
            if (!this.isTargetInRange(nearestUnit)) {
              return 0;
            }
            this.isAutoTargeting = 1;
            this.orderMode = this.getDefaultOrderMode() | 0;
            (this.currentCommand as CUnitOrderCommand).cancelCommand();
            return this.attack(nearestUnit);
          }
          case 3: {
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
                  this.orderMode = 2;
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
            this.orderMode = 2;
            (this.currentCommand as CUnitOrderCommand).cancelCommand();
            return this.attack(this.orderTarget as CMapObject);
          }
          case 4: {
            if (nearestUnit) {
              if (this.isTargetInRange(nearestUnit)) {
                this.isAutoTargeting = 1;
                this.orderMode = 4;
                (this.currentCommand as CUnitOrderCommand).cancelCommand();
                return this.attack(nearestUnit);
              }
              this.isAutoTargeting = 1;
              this.orderMode = 4;
              (this.currentCommand as CUnitOrderCommand).cancelCommand();
              return this.issueAttackOrder(nearestUnit);
            }
            if (nearestCellObj === 0) {
              return actionMode;                 // 4, the getActionMode result
            }
            if (this.isTargetInRange(nearestCellObj)) {
              this.isAutoTargeting = 1;
              this.orderMode = 4;
              (this.currentCommand as CUnitOrderCommand).cancelCommand();
              return this.attack(nearestCellObj);
            }
            this.isAutoTargeting = 1;
            this.orderMode = 4;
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
          if (this.orderMode !== 3) {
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
        let shouldAttack = mode === 2;
        if (!shouldAttack) {
          shouldAttack = mode === 4;
        }
        if (!shouldAttack && mode === 1) {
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
      if (nearestFighter !== 0 && this.orderMode === 1) {
        return this.issueAttackOrder(nearestFighter);
      }
      const result = this.moveOffCrowdedCell();
      this.actionState = 0;
      return result;
    }

    // Original: sub_42b3c0 at 0x42b3c0
    // A disguised unit is visible only within 30 base intervals of its last shot; a UNIT_TYPE.HITMAN is always
    // treated that way. observer is unused.
    /** Returns 1 if the unit can be seen. */
    isVisibleTo(observer: CCharacter) {
      if (this.unitType === UNIT_TYPE.HITMAN) {
        const now1 = this.world.getGameTimeValue();
        const interval1 = getBaseTimeInterval();
        const delay1 = (Math.imul(interval1, 0x1e)) >>> 0;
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
      const disguiseEnd = (Math.imul(interval, 0x3c) + this.disguiseStartTime) | 0;
      if ((now | 0) >= disguiseEnd) {
        return 1;
      }
      const interval2 = getBaseTimeInterval();
      const delay = (Math.imul(interval2, 0x1e)) >>> 0;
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
      let unit = list.seek(4, 0);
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
        unit = list.seek(5, 0);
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
      let unit = list.seek(4, 0);
      if (unit === 0) {
        return 0;
      }
      do {
        if (unit !== this) {
          if (unit.isUnderAttack() !== 0) {
            return 1;
          }
        }
        unit = list.seek(5, 0);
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
            postGameMessage(0, pos, message);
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
              postGameMessage(1, pos, message2);
            }
          }
        }
      }
      const now = this.world.getGameTimeValue();
      const tickTime = (now + 1) >>> 0;
      this.world.scheduleEvent(this, CHARACTER_EVENT.DEATH_ANIMATION, tickTime);
      this.actionState = 0xc;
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
        facingState = (deltaY < 0) ? 7 : 5;
      } else if (deltaY === 0) {
        facingState = (deltaX < 0) ? 6 : 8;
      } else if (deltaX > 0) {
        if (deltaY >= deltaX) {
          facingState = 5;
        } else {
          result = (-deltaY) | 0;
          facingState = (result >= deltaX) ? 7 : 8;
        }
      } else {
        result = setLo16(result, deltaX);
        if (deltaY > deltaX) {
          facingState = (((-deltaY) | 0) > deltaX) ? 6 : 5;
        } else {
          facingState = 7;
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
        case 0x42c0f2:                        // command 3
        case 0x42c11b:                        // command 10
        case 0x42c144: {                      // commands 11, 12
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
        case 0x42c258: {                      // command 0
          let boardCar = false;
          if (targetObj.getKind() === KIND.CHARACTER) {
            if (targetObj.getUnitType() === UNIT_TYPE.CADILLAC) {
              if (this.getUnitType() !== UNIT_TYPE.CADILLAC) {
                boardCar = true;
              }
            }
          }
          if (boardCar) {
            const command = new CBoardCarCommand().initBoardCarCommand(this.world, targetObj, this, 2);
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
            orderCommand = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 2);
          } else {
            orderCommand = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 0);
          }
          return this.world.issueCommand(orderCommand);
        }
        case 0x42c357: {                      // command 1
          let command;
          if (this.unitType !== UNIT_TYPE.TERRORIST) {
            command = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 3);
          } else {
            command = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 1);
          }
          return this.world.issueCommand(command);
        }
        case 0x42c3be: {                      // command 5
          const command = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 0);
          return this.world.issueCommand(command);
        }
        case 0x42c3ec: {                      // command 6
          const command = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 1);
          return this.world.issueCommand(command);
        }
        case 0x42c41a: {                      // command 4
          const command = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 4);
          return this.world.issueCommand(command);
        }
        case 0x42c445: {                      // command 2
          // the original passes the cell object without a kind test
          const command = new CExtortCommand().initExtortCommand(this.world, cellObj as CBusinessBuilding, this);
          return this.world.issueCommand(command);
        }
        case 0x42c470: {                      // command 8
          let command = new CPatrolCommand();
          const host = this.getHostObject();
          command = command.initPatrolCommand(this.world, this, host, cellObj);
          return this.world.issueCommand(command);
        }
        case 0x42c4a4:                        // commands 3, 7
          return result;
        default:
          throw new Error('sub_42c1f6: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // Original: sub_42c503 at 0x42c503
    // Notifications (16-bit code): 3 cancels the current command, 0xa starts a disguise (costs favours),
    // 0xb has the police arrest the unit (sender spends favours), 0xc lets sender buy the unit for 200000.
    handleNotification(eventCode: number, sender: CPlayer | 0): any {
      let message = "";
      const code = eventCode & 0xffff;
      if (code === 3) {
        let result = this.currentCommand;
        if (result) {
          result = result.cancelCommand();
        }
        this.commandFlagB4 = 0;
        return result;
      }
      if (code === 0xa) {
        const owner = this.owner;
        if (!owner) return owner;
        const paid = owner.spendFavoursFor(FAVOUR.DISGUISE);
        if (paid === 0) return paid;
        const now = this.world.getGameTimeValue();
        this.disguiseStartTime = now | 0;
        return now;
      }
      if (code === 0xb) {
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
      if (code !== 0xc) {
        // UNVERIFIED: the original sets only the low 16 bits of the result (the code); the upper bits are stale.
        return code;
      }
      if (!sender) {
        // UNVERIFIED: the original sets only the low 16 bits of the result (0xc); the upper bits are stale.
        return code;
      }
      const canAfford = sender.canAfford(0x30d40);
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
        postGameMessage(0, pos, message, message, fmt, name);
      }
      this.setOwner(sender);
      return sender.spendMoney(0x30d40);
    }

    // Original: sub_42c760 at 0x42c760
    // Default order on a clicked object: attack an enemy, extort a rival's business, or go there; modifier
    // selects the alternative commands (6 / 5).
    issueOrderOnTarget(target: CStaticObject, modifier: number) {
      if (this.getUnitType() === UNIT_TYPE.THIEF) {
        const pos = target.getPosition();
        return this.issueCommandAtCell(0, pos);
      }
      let order = 1;                          // 1 = move/attack, 0 = extort (command 2)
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
            return this.issueCommandAtCell(6, target.getPosition());
          }
          return this.issueCommandAtCell(1, target.getPosition());
        }
        if (modifier !== 0) {
          return this.issueCommandAtCell(5, target.getPosition());
        }
        return this.issueCommandAtCell(0, target.getPosition());
      }
      return this.issueCommandAtCell(2, target.getPosition());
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
          // fired within the last 30 base intervals
          const now = this.world.getGameTimeValue();
          const shotWindow = (Math.imul(getBaseTimeInterval(), 0x1e)) >>> 0;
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
          // fired within the last 30 base intervals
          const now = this.world.getGameTimeValue();
          const shotWindow = (Math.imul(getBaseTimeInterval(), 0x1e)) >>> 0;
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
          if (cmd === 1 || cmd === 2 || cmd === 8) return 0;
        }
        if (cmd === 0 || cmd === 1 || cmd === 5 || cmd === 3 || cmd === 6 || cmd === 4 || cmd === 2 || cmd === 8) {
          return 1;
        }
        if (cmd !== 0xa) return 0;
        if ((this.owner as CPlayer).hasFavoursFor(FAVOUR.DISGUISE) === 0) return 0;
        // the previous disguise has run out
        const now = this.world.getGameTimeValue();
        const disguiseEnd = (Math.imul(getBaseTimeInterval(), 0x3c) + this.disguiseStartTime) | 0;
        if ((now | 0) > disguiseEnd) return 1;
        return 0;
      }
      if (cmd === 0xb) {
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
      if (cmd !== 0xc) return 0;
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
          if (cmd === 1 || cmd === 2 || cmd === 8) return 0;
        }
        if (cmd === 2) {
          if (((this.owner as CPlayer).isBribePanelEnabled() & 0xffff) === 0) return 0;
        }
        if (cmd === 0 || cmd === 1 || cmd === 2 || cmd === 8) return 1;
        if (cmd !== 0xa) return 0;
        if ((this.owner as CPlayer).hasFavoursFor(FAVOUR.DISGUISE) === 0) return 0;
        // the previous disguise has run out
        const now = this.world.getGameTimeValue();
        const disguiseEnd = (Math.imul(getBaseTimeInterval(), 0x3c) + this.disguiseStartTime) | 0;
        if ((now | 0) > disguiseEnd) return 1;
        return 0;
      }
      if (cmd === 0xb) {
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
      if (cmd !== 0xc) return 0;
      if (this.isInformant() === 0) return 0;
      return 1;
    }

    // Original: sub_42ced7 at 0x42ced7
    /** Returns 1 if the exposure time is the 2000000 informant sentinel. */
    isInformant() {
      if (this.exposedTime === 0x1e8480) return 1;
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
        if (this.hasCommandButton(0) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(5, 0, COMMAND_BUTTON_SPRITES[5][this.unitType], G.commandLabelForceGoTo, COMMAND_HOTKEYS[5]);
          } else {
            setGameHudButton(0, 0, COMMAND_BUTTON_SPRITES[0][this.unitType], G.commandLabelGoTo, COMMAND_HOTKEYS[0]);
          }
        } else {
          clearGameHudButton(0);
        }
        if (this.hasCommandButton(1) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(6, 1, COMMAND_BUTTON_SPRITES[6][this.unitType], G.commandLabelForceAttack, COMMAND_HOTKEYS[6]);
          } else {
            setGameHudButton(1, 1, COMMAND_BUTTON_SPRITES[1][this.unitType], G.commandLabelAttack, COMMAND_HOTKEYS[1]);
          }
        } else {
          clearGameHudButton(1);
        }
        if (this.hasCommandButton(2) !== 0) {
          setGameHudButton(2, 2, COMMAND_BUTTON_SPRITES[2][this.unitType], G.commandLabelExtort, COMMAND_HOTKEYS[2]);
        } else {
          clearGameHudButton(2);
        }
        if (this.hasCommandButton(3) !== 0) {
          setGameHudButton(3, 3, COMMAND_BUTTON_SPRITES[3][this.unitType], G.commandLabelStandGround, COMMAND_HOTKEYS[3]);
        } else {
          clearGameHudButton(3);
        }
        if (this.hasCommandButton(0xa) !== 0) {
          setGameHudButton(0xa, 4, COMMAND_BUTTON_SPRITES[10][this.unitType], G.commandLabelDisguise, COMMAND_HOTKEYS[10]);
        } else {
          clearGameHudButton(4);
        }
        if (this.hasCommandButton(8) !== 0) {
          setGameHudButton(8, 5, COMMAND_BUTTON_SPRITES[8][this.unitType], G.commandLabelPatrol, COMMAND_HOTKEYS[8]);
        } else {
          clearGameHudButton(5);
        }
      } else {
        if (this.hasCommandButton(0xb) !== 0) {
          setGameHudButton(0xb, 0, 0xad8, G.commandLabelAskCopsToArrest, COMMAND_HOTKEYS[5]);
        } else {
          clearGameHudButton(0);
        }
        if (this.hasCommandButton(0xc) !== 0) {
          setGameHudButton(0xc, 1, COMMAND_BUTTON_SPRITES[10][this.unitType], G.commandLabelPaySnitch, COMMAND_HOTKEYS[5]);
        } else {
          clearGameHudButton(1);
        }
        clearGameHudButton(2);
        clearGameHudButton(3);
        clearGameHudButton(4);
        clearGameHudButton(5);
      }
      const state = this.actionState;
      if (state >= 0xc && state <= 0x1b) {
        const sprite = this.getSpriteId();
        return surface.drawSprite(int16(sprite), 0x113, 0x1e8, 0);
      }
      const portrait = this.getPortraitSprite();
      return surface.drawSprite(int16(portrait), 0x113, 0x1e8, -1);
    }

    // Original: sub_42d5e8 at 0x42d5e8..0x42d886
    // Command panel without portrait. shiftHeld selects the alternate buttons.
    drawGroupPanel(surface: CTileSet, shiftHeld: number) {
      // Button sprites come from COMMAND_BUTTON_SPRITES[command][unit type].
      if (this.world.getLocalPlayer() === this.owner) {
        if (this.hasCommandButton(0) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(5, 0, COMMAND_BUTTON_SPRITES[5][this.unitType], G.commandLabelForceGoTo, COMMAND_HOTKEYS[5]);
          } else {
            setGameHudButton(0, 0, COMMAND_BUTTON_SPRITES[0][this.unitType], G.commandLabelGoTo, COMMAND_HOTKEYS[0]);
          }
        } else {
          clearGameHudButton(0);
        }
        if (this.hasCommandButton(1) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(6, 1, COMMAND_BUTTON_SPRITES[6][this.unitType], G.commandLabelForceAttack, COMMAND_HOTKEYS[6]);
          } else {
            setGameHudButton(1, 1, COMMAND_BUTTON_SPRITES[1][this.unitType], G.commandLabelAttack, COMMAND_HOTKEYS[1]);
          }
        } else {
          clearGameHudButton(1);
        }
        if (this.hasCommandButton(2) !== 0) {
          setGameHudButton(2, 2, COMMAND_BUTTON_SPRITES[2][this.unitType], G.commandLabelExtort, COMMAND_HOTKEYS[2]);
        } else {
          clearGameHudButton(2);
        }
        if (this.hasCommandButton(3) !== 0) {
          setGameHudButton(3, 3, COMMAND_BUTTON_SPRITES[3][this.unitType], G.commandLabelStandGround, COMMAND_HOTKEYS[3]);
        } else {
          clearGameHudButton(3);
        }
        if (this.hasCommandButton(0xa) !== 0) {
          setGameHudButton(0xa, 4, COMMAND_BUTTON_SPRITES[10][this.unitType], G.commandLabelDisguise, COMMAND_HOTKEYS[10]);
        } else {
          clearGameHudButton(4);
        }
        if (this.hasCommandButton(8) !== 0) {
          setGameHudButton(8, 5, COMMAND_BUTTON_SPRITES[8][this.unitType], G.commandLabelPatrol, COMMAND_HOTKEYS[8]);
        } else {
          clearGameHudButton(5);
        }
      } else {
        if (this.hasCommandButton(0xb) !== 0) {
          setGameHudButton(0xb, 0, COMMAND_BUTTON_SPRITES[5][this.unitType], G.commandLabelForceGoTo, COMMAND_HOTKEYS[5]);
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
    // Sprite index for the current state. The original is a web of jump tables and shared tails; it is
    // mirrored as a block dispatcher: `L` holds the address of the next basic block (jump-table targets are
    // looked up in SPRITE_JUMP_TABLES), each `case` is one block.
    getSpriteId() {
      let sprite = 0;
      let altSet = 0;
      let isAlly = 0;
      let rectLo = 0;                         // packed x0 | x1 << 16; written before every read
      let rectHi = 0;                         // packed y0 | y1 << 16; written before every read
      let idx;
      let L;
      idx = (this.actionState - 1) | 0;
      L = ugt(idx, 7) ? 0x42e249 : SPRITE_JUMP_TABLES.byActionState[idx];
      for (;;) {
        switch (L) {
          // entry jump table targets (by actionState)
          case 0x42e1ff:
            sprite = 1;
            L = 0x42d907; continue;
          case 0x42e1f4:
            sprite = 3;
            L = 0x42d907; continue;
          case 0x42d901:
            sprite = 2;
            L = 0x42d907; continue;
          // The original computes the next two from a register that is still 0 on these paths.
          case 0x42e22c:
            sprite = 1;
            altSet = 1;
            L = 0x42d907; continue;
          case 0x42e23a:
            sprite = 0;
            altSet = 1;
            L = 0x42d907; continue;
          case 0x42e21b:
            sprite = 3;
            altSet = 1;
            L = 0x42d907; continue;
          case 0x42e20a:
            sprite = 2;
            altSet = 1;
            L = 0x42d907; continue;
          case 0x42e249:
            if (this.actionState < 0xc) { L = 0x42d907; continue; }
            if (this.actionState >= 0x1b) { L = 0x42d907; continue; }
            if (this.world.getLocalPlayer() === this.owner) { L = 0x42e280; continue; }
            if (this.isDisguised() === 0) { L = 0x42dd5a; continue; }
            L = 0x42e280; continue;
          case 0x42e280:
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42dd4f : SPRITE_JUMP_TABLES.at42e280[idx];
            continue;
          case 0x42e296: return 0x9fe;
          case 0x42e2a1: return 0x9ff;
          case 0x42e2ac: return 0xa6f;
          case 0x42e2b7: return 0xa70;
          case 0x42e2c2: return 0xa71;
          case 0x42e2cd: return 0xdce;
          case 0x42e2d8: {
            const block = this.hostObject.getParentBlock() as CCityBlock;
            [rectLo, rectHi] = block.getBlockRect();
            // block is always a CCityBlock (the parent block is only ever set to one). A null parent crashes the
            // original and throws here.
            const x1 = highInt16(rectLo);
            const toRight = (x1 - int16(this.mobileCellPos)) | 0;
            const toBottom = highInt16(rectHi) - highInt16(this.mobileCellPos);
            if (toRight <= toBottom) { L = 0x42dab2; continue; }
            if (((toRight + toBottom) | 0) < ((x1 - int16(rectLo)) | 0)) { L = 0x42d9da; continue; }
            L = 0x42e327; continue;
          }
          case 0x42e327: return 0xaee;
          case 0x42dafb:
            if (this.carriedMoney === 0) { L = 0x42dd4f; continue; }
            L = 0x42db08; continue;
          case 0x42db08: return 0x9fc;
          case 0x42dd42:
            if (this.carriedMoney !== 0) { L = 0x42db08; continue; }
            L = 0x42dd4f; continue;
          case 0x42dd4f: return 0x9fd;
          case 0x42dd5a: {
            const relation = (this.world.getLocalPlayer() as CLocalPlayer).getRelation(this.owner);
            if (relation !== 2) { L = 0x42dfcd; continue; }
            idx = this.unitType;
            L = ugt(idx, 0xb) ? 0x42dfc2 : SPRITE_JUMP_TABLES.at42dd5a[idx];
            continue;
          }
          case 0x42dd90: return 0xa26;
          case 0x42dd9b: return 0xa27;
          case 0x42dda6: return 0xa75;
          case 0x42ddb1: return 0xa76;
          case 0x42ddbc: return 0xa77;
          case 0x42ddc7: {
            const block = this.hostObject.getParentBlock() as CCityBlock;
            [rectLo, rectHi] = block.getBlockRect();
            const x1 = highInt16(rectLo);
            const toRight = (x1 - int16(this.mobileCellPos)) | 0;
            const toBottom = highInt16(rectHi) - highInt16(this.mobileCellPos);
            if (toRight <= toBottom) { L = 0x42df65; continue; }
            if (((toRight + toBottom) | 0) < ((x1 - int16(rectLo)) | 0)) { L = 0x42de1d; continue; }
            L = 0x42de12; continue;
          }
          case 0x42de12: return 0xaf6;
          case 0x42de1d: return 0xaf3;
          case 0x42de28: return 0xa9c;
          case 0x42de33: return 0xa9f;
          case 0x42de3e: return 0xd90;
          case 0x42de49: return 0xdc7;
          case 0x42de54: return 0xa29;
          case 0x42de5f: return 0xa4a;
          case 0x42de6a: return 0xa2c;
          case 0x42de75: return 0xa59;
          case 0x42de80: {
            const block = this.hostObject.getParentBlock() as CCityBlock;
            [rectLo, rectHi] = block.getBlockRect();
            const x1 = highInt16(rectLo);
            const toRight = (x1 - int16(this.mobileCellPos)) | 0;
            const toBottom = highInt16(rectHi) - highInt16(this.mobileCellPos);
            if (toRight <= toBottom) { L = 0x42e075; continue; }
            if (((toRight + toBottom) | 0) < ((x1 - int16(rectLo)) | 0)) { L = 0x42ded6; continue; }
            L = 0x42decb; continue;
          }
          case 0x42decb: return 0xaf2;
          case 0x42ded6: return 0xaef;
          case 0x42dee1: return 0xa9b;
          case 0x42deec: return 0xa9e;
          case 0x42def7: return 0xd8f;
          case 0x42df02: return 0xdd0;
          case 0x42df65: {
            const x1 = highInt16(rectLo);
            const toRight = (x1 - int16(this.mobileCellPos)) | 0;
            const toBottom = highInt16(rectHi) - highInt16(this.mobileCellPos);
            const width = (((x1 - int16(rectLo)) | 0) + 1) | 0;
            return ((toRight + toBottom) | 0) < width ? 0xaf4 : 0xaf5;
          }
          case 0x42df98: return 0xaae;
          case 0x42dfa3: return 0xab1;
          case 0x42dfae:
            if (this.carriedMoney === 0) { L = 0x42dfc2; continue; }
            L = 0x42dfb7; continue;
          case 0x42dfb7: return 0xa24;
          case 0x42dfc2: return 0xa25;
          case 0x42e1d0:
            if (this.carriedMoney !== 0) { L = 0x42dfb7; continue; }
            L = 0x42dfc2; continue;
          case 0x42dfcd:
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42e0d2 : SPRITE_JUMP_TABLES.at42dfcd[idx];
            continue;
          case 0x42dfe3: return 0xa02;
          case 0x42dfee: return 0xa03;
          case 0x42dff9: return 0xa72;
          case 0x42e004: return 0xa73;
          case 0x42e00f: return 0xa74;
          case 0x42e01a: return 0xdcd;
          case 0x42e025: {
            const block = this.hostObject.getParentBlock() as CCityBlock;
            [rectLo, rectHi] = block.getBlockRect();
            const x1 = highInt16(rectLo);
            const toRight = (x1 - int16(this.mobileCellPos)) | 0;
            const toBottom = highInt16(rectHi) - highInt16(this.mobileCellPos);
            if (toRight <= toBottom) { L = 0x42e075; continue; }
            if (((toRight + toBottom) | 0) >= ((x1 - int16(rectLo)) | 0)) { L = 0x42decb; continue; }
            L = 0x42ded6; continue;
          }
          case 0x42e075: {
            const x1 = highInt16(rectLo);
            const toRight = (x1 - int16(this.mobileCellPos)) | 0;
            const toBottom = highInt16(rectHi) - highInt16(this.mobileCellPos);
            const width = (((x1 - int16(rectLo)) | 0) + 1) | 0;
            return ((toRight + toBottom) | 0) < width ? 0xaf0 : 0xaf1;
          }
          case 0x42e0a8: return 0xaad;
          case 0x42e0b3: return 0xab0;
          case 0x42e0be:
            if (this.carriedMoney === 0) { L = 0x42e0d2; continue; }
            L = 0x42e0c7; continue;
          case 0x42e0c7: return 0xa00;
          case 0x42e0d2: return 0xa01;
          case 0x42e1e2:
            if (this.carriedMoney !== 0) { L = 0x42e0c7; continue; }
            L = 0x42e0d2; continue;

          // ---- 0x42d907: states other than 0xc..0x1a ----
          case 0x42d907:
            if (this.currentCommand !== 0) { L = 0x42da67; continue; }
            if (altSet !== 0) { L = 0x42da67; continue; }
            if (this.world.getLocalPlayer() === this.owner) { L = 0x42d93e; continue; }
            if (this.isDisguised() === 0) { L = 0x42da11; continue; }
            L = 0x42d93e; continue;
          case 0x42d93e:
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42da06 : SPRITE_JUMP_TABLES.at42d93e[idx];
            continue;
          case 0x42d954: return 0xa28;
          case 0x42d95f: return 0xa49;
          case 0x42d96a: return 0xa2b;
          case 0x42d975: return 0xa58;
          case 0x42d980: return 0xdcf;
          case 0x42d98b: {
            const block = this.hostObject.getParentBlock() as CCityBlock;
            [rectLo, rectHi] = block.getBlockRect();
            const x1 = highInt16(rectLo);
            const toRight = (x1 - int16(this.mobileCellPos)) | 0;
            const toBottom = highInt16(rectHi) - highInt16(this.mobileCellPos);
            if (toRight <= toBottom) { L = 0x42dab2; continue; }
            if (((toRight + toBottom) | 0) >= ((x1 - int16(rectLo)) | 0)) { L = 0x42e327; continue; }
            L = 0x42d9da; continue;
          }
          case 0x42d9da: return 0xaeb;
          case 0x42d9e5: return 0xa9a;
          case 0x42d9f0: return 0xa9d;
          case 0x42d9fb: return 0xd8e;
          case 0x42da06: return 0xa2e;
          case 0x42da11: {
            const relation = (this.world.getLocalPlayer() as CLocalPlayer).getRelation(this.owner);
            if (relation !== 2) { L = 0x42da4a; continue; }
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42da3f : SPRITE_JUMP_TABLES.at42da11[idx];
            continue;
          }
          case 0x42da3f: return 0xa30;
          case 0x42da4a:
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42da5c : SPRITE_JUMP_TABLES.at42da4a[idx];
            continue;
          case 0x42da5c: return 0xa2f;
          case 0x42e0dd: return 0xa2a;
          case 0x42e0e8: return 0xa4b;
          case 0x42e0f3: return 0xa2d;
          case 0x42e0fe: return 0xa5a;
          case 0x42e109: {
            const block = this.hostObject.getParentBlock() as CCityBlock;
            [rectLo, rectHi] = block.getBlockRect();
            const x1 = highInt16(rectLo);
            const toRight = (x1 - int16(this.mobileCellPos)) | 0;
            const toBottom = highInt16(rectHi) - highInt16(this.mobileCellPos);
            if (toRight <= toBottom) { L = 0x42df65; continue; }
            if (((toRight + toBottom) | 0) >= ((x1 - int16(rectLo)) | 0)) { L = 0x42de12; continue; }
            L = 0x42de1d; continue;
          }
          case 0x42dab2: {
            const x1 = highInt16(rectLo);
            const toRight = (x1 - int16(this.mobileCellPos)) | 0;
            const toBottom = highInt16(rectHi) - highInt16(this.mobileCellPos);
            const width = (((x1 - int16(rectLo)) | 0) + 1) | 0;
            return ((toRight + toBottom) | 0) < width ? 0xaec : 0xaed;
          }
          case 0x42dae5: return 0xaac;
          case 0x42daf0: return 0xaaf;

          // ---- 0x42da67: has a current command or altSet ----
          case 0x42da67:
            if (this.world.getLocalPlayer() === this.owner) { L = 0x42da86; continue; }
            if (this.isDisguised() === 0) { L = 0x42e332; continue; }
            L = 0x42da86; continue;
          case 0x42da86:
            if (altSet !== 0) { L = 0x42df0d; continue; }
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42daa3 : SPRITE_JUMP_TABLES.at42da86[idx];
            continue;
          case 0x42daa3:
            sprite = ((sprite + 0x23) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42daa8:
            // UNVERIFIED: the original sets only the low 16 bits of the result; the upper bits are stale. The
            // 16-bit value is returned (callers sign-extend it).
            return sprite & 0xffff;
          case 0x42db13:
            sprite = ((sprite + 0x9dc) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db1b:
            sprite = ((sprite + 0x27) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db22:
            sprite = ((sprite + 0x9e4) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db2d:
            sprite = ((sprite + 0x9b8) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db38:
            sprite = ((sprite + 0xaeb) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db43:
            if (this.carriedMoney === 0) { L = 0x42e180; continue; }
            L = 0x42db50; continue;
          case 0x42db50:
            sprite = ((sprite + 0x9d4) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db5b:
            sprite = ((sprite + 0xdbe) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42e15d:
            sprite = ((sprite + 0xa82) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42e168:
            sprite = ((sprite + 0xa8e) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42e173:
            if (this.carriedMoney !== 0) { L = 0x42db50; continue; }
            L = 0x42e180; continue;
          case 0x42e180:
            sprite = ((sprite + 0x9f4) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42df0d:
            idx = this.unitType;
            L = ugt(idx, 0xb) ? 0x42daa3 : SPRITE_JUMP_TABLES.at42df0d[idx];
            continue;
          case 0x42df23:
            sprite = ((sprite + 0xa31) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42df2e:
            sprite = ((sprite + 0x9ec) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42df39:
            sprite = ((sprite + 0xa3d) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42df44:
            sprite = ((sprite + 0xa4c) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42df4f:
            sprite = ((sprite + 0xaa0) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42df5a:
            sprite = ((sprite + 0xab4) << 16) >> 16;
            L = 0x42daa8; continue;

          // ---- 0x42e332: not the local player's unit and not disguised ----
          case 0x42e332: {
            if ((this.world.getLocalPlayer() as CLocalPlayer).getRelation(this.owner) === 2) {
              isAlly = 1;
            }
            if (altSet !== 0) { L = 0x42db66; continue; }
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42dd2c : SPRITE_JUMP_TABLES.at42e332[idx];
            continue;
          }
          case 0x42e375:
            if (isAlly !== 0) { L = 0x42dd37; continue; }
            L = 0x42dc19; continue;
          case 0x42dc24:
            if (isAlly === 0) { L = 0x42dc36; continue; }
            sprite = ((sprite + 0xa14) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc36:
            sprite = ((sprite + 0x9e0) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc41:
            if (isAlly === 0) { L = 0x42dc53; continue; }
            sprite = ((sprite + 0xa08) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc53:
            sprite = ((sprite + 0x9c0) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc5e:
            if (isAlly === 0) { L = 0x42dc70; continue; }
            L = 0x42dc65; continue;
          case 0x42dc65:
            sprite = ((sprite + 0xa18) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc70:
            sprite = ((sprite + 0x9e8) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc7b:
            if (isAlly === 0) { L = 0x42dc8d; continue; }
            sprite = ((sprite + 0xa0c) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc8d:
            sprite = ((sprite + 0x9c4) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc98:
            if (isAlly !== 0) { L = 0x42e196; continue; }
            L = 0x42dca3; continue;
          case 0x42dca3:
            sprite = ((sprite + 0xaef) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42e18b:
            if (isAlly === 0) { L = 0x42dca3; continue; }
            L = 0x42e196; continue;
          case 0x42e196:
            sprite = ((sprite + 0xaf3) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42e1b1:
            if (this.carriedMoney !== 0) { L = 0x42e1a1; continue; }
            if (isAlly === 0) { L = 0x42dcc6; continue; }
            L = 0x42e1c5; continue;
          case 0x42e1a1:
            if (isAlly === 0) { L = 0x42dcdc; continue; }
            L = 0x42dcd1; continue;
          case 0x42e1c5:
            sprite = ((sprite + 0xa20) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dcae:
            if (this.carriedMoney !== 0) { L = 0x42e1a1; continue; }
            if (isAlly !== 0) { L = 0x42e1c5; continue; }
            L = 0x42dcc6; continue;
          case 0x42dcc6:
            sprite = ((sprite + 0x9f8) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dcd1:
            sprite = ((sprite + 0xa10) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dcdc:
            sprite = ((sprite + 0x9d8) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dce7:
            if (isAlly === 0) { L = 0x42dcf9; continue; }
            sprite = ((sprite + 0xa8a) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dcf9:
            sprite = ((sprite + 0xa86) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dd04:
            if (isAlly === 0) { L = 0x42dd16; continue; }
            sprite = ((sprite + 0xa96) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dd16:
            sprite = ((sprite + 0xa92) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dd21:
            sprite = ((sprite + 0xdc2) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dd2c:
            if (isAlly === 0) { L = 0x42dc19; continue; }
            L = 0x42dd37; continue;
          case 0x42dd37:
            sprite = ((sprite + 0xa04) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc19:
            sprite = ((sprite + 0x9bc) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db66:
            if (isAlly === 0) { L = 0x42dbc5; continue; }
            idx = this.unitType;
            L = ugt(idx, 0xb) ? 0x42dd37 : SPRITE_JUMP_TABLES.at42db66[idx];
            continue;
          case 0x42db83:
            sprite = ((sprite + 0xa39) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db8e:
            sprite = ((sprite + 0xa1c) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db99:
            sprite = ((sprite + 0xa45) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dba4:
            sprite = ((sprite + 0xa54) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dbaf:
            sprite = ((sprite + 0xaa8) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dbba:
            sprite = ((sprite + 0xabc) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dbc5:
            idx = this.unitType;
            L = ugt(idx, 0xb) ? 0x42dc19 : SPRITE_JUMP_TABLES.at42dbc5[idx];
            continue;
          case 0x42dbd7:
            sprite = ((sprite + 0xa35) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dbe2:
            sprite = ((sprite + 0x9f0) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dbed:
            sprite = ((sprite + 0xa41) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dbf8:
            sprite = ((sprite + 0xa50) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc03:
            sprite = ((sprite + 0xaa4) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc0e:
            sprite = ((sprite + 0xab8) << 16) >> 16;
            L = 0x42daa8; continue;
          default:
            // Every block address reachable from the code and the jump tables above has a case.
            throw new Error('sub_42d8d0: no block at 0x' + (L >>> 0).toString(16));
        }
      }
    }

    // Original: sub_42e385 at 0x42e385
    // Walking units (actionState 1..4) use one per-type radius, other living units another; a dying unit's
    // radius shrinks with the death animation (never below 1).
    getVisionRadius() {
      const state = this.actionState;
      if (state === 1 || state === 3 || state === 4 || state === 2) {
        const row = Math.imul(this.unitType, 0x34);
        // the original keeps the upper 16 bits of type * 0x34
        return (row & 0xffff0000) | UNIT_TYPES[this.unitType].walkVisionRadius;
      }
      if (this.actionState < 0xc) {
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
      if (state === 5 || state === 6 || state === 7 || state === 8) {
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
    /** Zeroes HP, notifies current command, posts event 8, removes unit from world. */
    arrest() {
      this.hitPoints = 0;
      const command = this.currentCommand;
      if (command) {
        command.cancelCommand();
      }
      this.notifyChange(8);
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
        if (stateVal >= 0xc && stateVal < 0x1b) {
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
    // player's idle units sometimes say a random line.
    advanceAnimation(tileSet: CTileSet, force: number): any {
      if (this.stepCountdown > 0) {
        this.stepCountdown = ((this.stepCountdown - 1) << 16) >> 16;
      }
      const spriteId = int16(this.getSpriteId());
      const animKind = int16(this.getAnimationKind());
      let L = ugt(animKind, 3) ? 0x42e7bf : ADVANCE_ANIMATION_JUMP_TABLE[animKind];
      let idleFrame = 0;                      // animFrame as read by block 0x42e712, used by 0x42e72e
      for (;;) {
        switch (L) {
          case 0x42e6a1: {                    // walking
            this.idleFidgetCount = 0;
            const frameCount = tileSet.getTileFrameCount(spriteId);
            if (frameCount > this.animFrame) { L = 0x42e73c; continue; }
            L = 0x42e722; continue;
          }
          case 0x42e6be: {                    // attacking
            this.idleFidgetCount = 0;
            if (getAppTicksPerSecond() <= this.animFrame) { L = 0x42e722; continue; }
            if (int16(this.getFireInterval()) > this.fireAnimCounter) { L = 0x42e722; continue; }
            const ticksPerSecond = getAppTicksPerSecond();
            if (ticksPerSecond === ((this.animFrame + 1) | 0)) {
              this.fireAnimCounter = 0;
            }
            const nextFrame = (this.animFrame + 1) | 0;
            this.animFrame = irem32(nextFrame, getAppTicksPerSecond(), 0x42e708);
            L = 0x42e7bf; continue;
          }
          case 0x42e712: {                    // idle
            const frameCount = tileSet.getTileFrameCount(spriteId);
            idleFrame = this.animFrame;
            if (frameCount > idleFrame) { L = 0x42e72e; continue; }
            L = 0x42e722; continue;
          }
          case 0x42e722:
            this.animFrame = 0;
            L = 0x42e7bf; continue;
          case 0x42e72e:
            if (idleFrame <= 0) { L = 0x42e755; continue; }
            if (force === 0) { L = 0x42e7bf; continue; }
            L = 0x42e73c; continue;
          case 0x42e73c: {
            const nextFrame = (this.animFrame + 1) | 0;
            this.animFrame = irem32(nextFrame, tileSet.getTileFrameCount(spriteId), 0x42e74e);
            L = 0x42e7bf; continue;
          }
          case 0x42e755: {
            // idle on frame 0: now and then start a fidget
            if ((tickRandomCountdown() & 0xffff) === 0) { L = 0x42e7bf; continue; }
            this.idleFidgetCount = ((this.idleFidgetCount + 1) << 16) >> 16;
            this.animFrame = 1;
            if (this.world.getLocalPlayer() !== this.owner) { L = 0x42e7bf; continue; }
            if (this.idleFidgetCount <= 0xf) { L = 0x42e7bf; continue; }
            this.idleFidgetCount = 0;
            const unitKind = this.unitType;
            L = ugt(unitKind, 0xb) ? 0x42e7a2 : IDLE_VOICE_JUMP_TABLE[unitKind];
            continue;
          }
          // Idle voice: one of 5 sounds from a per-type base. (The original passes a register that is 0 here as
          // the second argument.)
          case 0x42e7a2:
            playGameSound((((readTickCount() | 0) % 5) + SOUND.THUG_IDLE1) | 0, 0);
            L = 0x42e7bf; continue;
          case 0x42e7c8:
            playGameSound((((readTickCount() | 0) % 5) + SOUND.PISTOL_IDLE1) | 0, 0);
            L = 0x42e7bf; continue;
          case 0x42e7e7:
            playGameSound((((readTickCount() | 0) % 5) + SOUND.SHOTGUN_IDLE1) | 0, 0);
            L = 0x42e7bf; continue;
          case 0x42e806:
            playGameSound((((readTickCount() | 0) % 5) + SOUND.SNIPER_IDLE1) | 0, 0);
            L = 0x42e7bf; continue;
          case 0x42e825:
            playGameSound((((readTickCount() | 0) % 5) + SOUND.BOMBMAN_IDLE1) | 0, 0);
            L = 0x42e7bf; continue;
          case 0x42e844:
            playGameSound((((readTickCount() | 0) % 5) + SOUND.HITMAN_IDLE1) | 0, 0);
            L = 0x42e7bf; continue;
          case 0x42e863:
            playGameSound((((readTickCount() | 0) % 5) + SOUND.THOMPSON_IDLE1) | 0, 0);
            L = 0x42e7bf; continue;
          case 0x42e885:
            playGameSound((((readTickCount() | 0) % 5) + SOUND.THIEF_IDLE1) | 0, 0);
            L = 0x42e7bf; continue;
          case 0x42e8a7:                      // dying
            this.idleFidgetCount = 0;
            if (this.animFrame >= 4) {
              this.animFrame = 4;
            } else {
              this.animFrame = (this.animFrame + 1) | 0;
            }
            L = 0x42e7bf; continue;
          case 0x42e7bf:
            return; // the original returns a stale value here
          default:
            throw new Error('sub_42e660: no block at 0x' + (L >>> 0).toString(16));
        }
      }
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
      let L;
      if (int16(this.getAnimationKind()) === 1) {
        const unitKind = this.unitType;
        L = ugt(unitKind, 9) ? 0x42eaea : ATTACK_DRAW_JUMP_TABLE[unitKind];
      } else {
        L = 0x42eaa6;
      }
      let frame = 0;                      // every block sets it before 0x42eb06
      for (;;) {
        switch (L) {
          case 0x42e947:
            if (this.animFrame > 9) {
              this.animFrame = 0;
            }
            frame = ATTACK_FRAMES_TYPE0[getAppTicksPerSecond()][this.animFrame];
            L = 0x42eb06; continue;
          case 0x42e98b:
            if (this.animFrame > 9) {
              this.animFrame = 0;
            }
            frame = ATTACK_FRAMES_TYPE1[getAppTicksPerSecond()][this.animFrame];
            L = 0x42eb06; continue;
          case 0x42e9cf:
            if (this.animFrame > 9) {
              this.animFrame = 0;
            }
            frame = ATTACK_FRAMES_TYPE2[getAppTicksPerSecond()][this.animFrame];
            L = 0x42eb06; continue;
          case 0x42ea13:
            if (this.animFrame > 9) {
              this.animFrame = 0;
            }
            if (this.shotEffectFrame > 0xb) {
              this.shotEffectFrame = -1;
            }
            if (this.shotEffectFrame > 0) { L = 0x42eb41; continue; }
            L = 0x42ea40; continue;
          case 0x42ea40:
            frame = 0;
            L = 0x42eb06; continue;
          case 0x42ea65:
            if (this.animFrame > 9) {
              this.animFrame = 0;
            }
            frame = ATTACK_FRAMES_TYPE9[getAppTicksPerSecond()][this.animFrame];
            L = 0x42eb06; continue;
          case 0x42eaa6: {
            const state = this.actionState;
            if (state < 0xc) { L = 0x42eaea; continue; }
            if (state > 0x1b) { L = 0x42eaea; continue; }
            frame = DEATH_FRAMES[getAppTicksPerSecond()][this.animFrame];
            L = 0x42eb06; continue;
          }
          case 0x42eaea:
            frame = this.animFrame;
            L = 0x42eb06; continue;
          case 0x42eb06: {
            // every draw block ends here
            const y = (baseY + offset.dy) | 0;
            const x = (drawX + offset.dx) | 0;
            const spriteId = this.getSpriteId();
            return tileSet.drawSprite(int16(spriteId), x, y, frame);
          }
          case 0x42eb14:
            if (this.animFrame > 9) {
              this.animFrame = 0;
            }
            if (this.shotEffectFrame > 2) {
              this.shotEffectFrame = -1;
            }
            if (this.shotEffectFrame <= 0) { L = 0x42ea40; continue; }
            L = 0x42eb41; continue;
          case 0x42eb41: {
            frame = this.shotEffectFrame;
            const y = (baseY + offset.dy) | 0;
            const x = (drawX + offset.dx) | 0;
            const spriteId = this.getSpriteId();
            const result = tileSet.drawSprite(int16(spriteId), x, y, frame);
            this.shotEffectFrame = (this.shotEffectFrame + 1) | 0;
            return result;
          }
          default:
            throw new Error('sub_42e8d0: no block at 0x' + (L >>> 0).toString(16));
        }
      }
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
    /** 1 if disguised within the last 60 hours and not fired in last 30. */
    isDisguised() {
      const now = this.world.getGameTimeValue();
      const disguiseEnd = (Math.imul(getBaseTimeInterval(), 0x3c) + this.disguiseStartTime) | 0;
      if (now >= disguiseEnd) {
        return 0;
      }
      const readyTime = addGameTime(this.lastShotTime.value, Math.imul(getBaseTimeInterval(), 0x1e) >>> 0);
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
    /** Sets the exposure timestamp; 2000000 marks a permanent informant. */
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
      this.actionState = 0;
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
      this.disguiseStartTime = (-Math.imul(getBaseTimeInterval(), 0x3c) - 1) | 0;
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

