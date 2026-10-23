// A gangster or other unit walking the city: movement, combat, orders, vision, animation and its HUD panel
// (base CMobileObject). Cell positions are packed: low 16 bits x, high 16 bits y. Per-type stats are read
// from UNIT_TYPES (gameData.js); many switches dispatch on the original's jump-table targets (the *_JUMP_TABLE
// arrays below).
// Original: vtable 0x485320, size 0xfc.
// <imports>
import { G } from "../runtime/globals.js";
import { highInt16, idiv32, int16, irem32, localRef, pack16, rd16s, setLo16, uge, ugt, uint16, ule, ult, wr32 } from "../runtime/mem.js";
import { div, fcomSW, fromDouble, fromInt32, mul, sub, toFloat32 } from "../runtime/x87.js";
import { clearGameHudButton, playGameSound, postGameMessage, setGameHudButton } from "./app.js";
import { CBoardCarCommand, CExtortCommand, CGameObject, CMobileObject, CObjectActionCommand, CPatrolCommand, CPoliceArrestCommand, CPtr, CStealCommand, CUnitOrderCommand, randomBelow, setClass } from "./classes.ts";
import { crtFtoUint16, sprintf, strncpy } from "./crt.js";
import { COMMAND_BUTTON_SPRITES, COMMAND_HOTKEYS, UNIT_TYPES } from "./gameData.js";
import { addGameTime, getAppTicksPerSecond, getBaseTimeInterval, getMinutesPerDay, getMinutesPerWeek, getMinutesPerWeekIndirect, readTickCount } from "./gameTime.js";
import { isUnsignedGreater, isUnsignedLess } from "./math.js";
import { tickRandomCountdown } from "./random.js";
import { formatNumberWithSpaces } from "./text.js";
// </imports>
import type { CTileSet, CMapObject, CPlayer, CRoad, CStaticObject, CWorld } from "./classes.ts";

// Fraction of the maximum hit points healed per heal tick (float32 0.1).
const HEAL_FRACTION = 0.10000000149011612;
// Initial "nearest so far" distance of the target searches (float32).
const FAR_DISTANCE = 10000;
// Distance up to which a unit in order mode 1 (and unit type 3 against type 5) attacks (float32).
const CLOSE_ATTACK_DISTANCE = 5;
// Hit chance factor when shooting from a car (float32 0.2).
const CAR_HIT_CHANCE_FACTOR = 0.20000000298023224;
// Dying units: the vision radius shrinks by (DEATH_END_STATE - actionState) / DEATH_STATE_SPAN (float32).
const DEATH_END_STATE = 27;
const DEATH_STATE_SPAN = 15;
// Direction table copied onto the stack (4 dwords; as int16: dy = 0, 1, 0, -1, then dx = -1, 0, 1, 0).
const DIR_TABLE_DWORDS = [0x10000, 0xffff0000, 0xffff, 0x1];
// Shot sound per unit type 0..12.
const UNIT_SHOT_SOUNDS = [6, 5, 7, 3, 64, 55, 7, 6, 62, 63, 63, 6, 6];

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
    // Original: sub_42a438 at 0x42a438
    /** Returns default order mode: 3 for unit type 3, else 1. */
    getDefaultOrderMode() {
      const matchType = 3;
      let mode = 1;
      if (this.unitType === matchType) {
        mode = matchType;
      }
      return mode;
    }

    // Original: sub_42a460 at 0x42a460
    /** Returns current HP (unsigned) multiplied by six. */
    getHealthScore() {
      const hp = uint16(this.hitPoints);     // zero-extend
      return (hp + 2 * hp) * 2;           // <= 0x5fffa, no wrap
    }

    // Original: sub_42a477 at 0x42a477
    // Schedules the first salary event (1) and month event (2) and joins the world's unit list (and the
    // local player's list).
    onAddedToWorld() {
      const nowPtr = new CPtr();
      const tickPtr = new CPtr();
      const nowPtr2 = new CPtr();
      const monthPtr = new CPtr();
      super.onAddedToWorld();
      const t_1 = this.world.copyGameTimeTo(nowPtr).getValue();
      const tickTime = tickPtr.setValue((t_1 + 1) | 0).value;
      this.world.scheduleEvent(this, 1, tickTime);
      const t_2 = this.world.copyGameTimeTo(nowPtr2).getValue();
      const weekLen = getMinutesPerWeek();
      const monthAt = (t_2 + 4 * weekLen) | 0;
      const monthTime = monthPtr.setValue(monthAt).value;
      this.world.scheduleEvent(this, 2, monthTime);
      this.world.addToCategoryList(this, 1);
      if (this.owner.isPlayer()) {
        this.auxFlag = 1;
      }
      let res = this.world.getLocalPlayer();
      if (res === this.owner) {
        res = this.world.addToCategoryList(this, 3);
        this.auxFlag = 1;
      }
      return res;
    }

    // Original: sub_42a535
    // Timer events (16-bit code): 1 pays the daily salary (an unpaid unit leaves its owner, except type 7) and
    // heals, 2 counts a month of service, 5 scans the surroundings, 6 advances the death animation; others go
    // to the base class. Always returns 1.
    onTimerEvent(eventCode: number) {
      const payNowPtr = new CPtr();
      const payNextPtr = new CPtr();
      const unpaidNowPtr = new CPtr();
      const unpaidNextPtr = new CPtr();
      const healDelayPtr = new CPtr();
      const healNowPtr = new CPtr();
      const healReadyPtr = new CPtr();
      const monthNowPtr = new CPtr();
      const monthNextPtr = new CPtr();
      const dieNowPtr = new CPtr();
      const dieNextPtr = new CPtr();
      const scanNowPtr = new CPtr();
      const scanDelayPtr = new CPtr();
      const scanNextPtr = new CPtr();
      const eventIdx = int16(eventCode) - 1;
      let caseIdx = -1;                     // -1: default
      if (ule(eventIdx, 5)) {
        caseIdx = eventIdx;
      }
      switch (caseIdx) {
        case 0: {
          if (this.owner === 0) {
            break;
          }
          if (!this.isAlive()) {
            break;
          }
          const q_1 = (this.salary / 7) | 0;
          const canPay = this.owner.canAfford(q_1);
          if (canPay === 0) {
            if (this.unitType !== 7) {
              const localPlayer = this.world.getLocalPlayer();
              if (localPlayer === this.owner) {
                const typeId = this.unitType;
                let typeIdx = -1;           // -1: default
                if (ule(typeId, 0xb)) {
                  typeIdx = typeId;
                }
                // Voice line of the unit type leaving.
                switch (typeIdx) {
                  case 1:
                    playGameSound(0x90, 0);
                    break;
                  case 2:
                    playGameSound(0xc0, 0);
                    break;
                  case 3:
                    playGameSound(0x68, 0);
                    break;
                  case 4:
                    playGameSound(0xa8, 0);
                    break;
                  case 8:
                    playGameSound(0x9c, 0);
                    break;
                  case 9:
                    playGameSound(0x7b, 0);
                    break;
                  case 11:
                    playGameSound(0xb4, 0);
                    break;
                  default:
                    // types 0, 5, 6, 7, 10 and out of range
                    playGameSound(0xcc, 0);
                    break;
                }
              }
              this.setOwner(0);
            } else {
              // type 7: try again later
              const t_5d9 = this.world.copyGameTimeTo(unpaidNowPtr).getValue();
              const r_5ed = getMinutesPerWeekIndirect();
              const unpaidNext = (t_5d9 + (((r_5ed >>> 0) / 7) >>> 0)) | 0;
              const unpaidNextVal = unpaidNextPtr.setValue(unpaidNext).field_0x0;
              this.world.scheduleEvent(this, 1, unpaidNextVal);
            }
          } else {
            const q_2 = (this.salary / 7) | 0;
            this.owner.spendMoney(q_2);
            const t_78e = this.world.copyGameTimeTo(payNowPtr).getValue();
            const r_7b9 = getMinutesPerWeekIndirect();
            const payNext = (t_78e + (((r_7b9 >>> 0) / 7) >>> 0)) | 0;
            const payNextVal = payNextPtr.setValue(payNext).value;
            this.world.scheduleEvent(this, 1, payNextVal);
          }
          const maxHp = this.getMaxHitPoints();
          if (ule(maxHp, uint16(this.hitPoints))) {
            break;
          }
          // Heal 10% of max HP once a day has passed since the last hit.
          const healNow = this.world.copyGameTimeTo(healNowPtr).value;
          const dayLen = getMinutesPerDay();
          const healDelay = healDelayPtr.setValue(dayLen).value;
          const healReady = addGameTime(this.lastHitTime.value, healDelay);
          const healReadyVal = healReadyPtr.setValue(healReady).value;
          const canHeal = isUnsignedLess(healReadyVal, healNow);
          if (canHeal === 0) {
            break;
          }
          const maxHpInt = this.getMaxHitPoints() | 0;
          const st0 = mul(fromInt32(maxHpInt), fromDouble(HEAL_FRACTION));
          const healAmount = crtFtoUint16(st0);  // truncated to uint16
          super.adjustHitPoints(healAmount, 0);
          break;
        }
        case 1: {
          this.monthsServed = ((this.monthsServed + 1) << 16) >> 16;
          const t_69d = this.world.copyGameTimeTo(monthNowPtr).getValue();
          const weekLen = getMinutesPerWeek();
          const monthNext = (t_69d + 4 * weekLen) | 0;
          const monthNextVal = monthNextPtr.setValue(monthNext).field_0x0;
          this.world.scheduleEvent(this, 2, monthNextVal);
          break;
        }
        case 5: {
          this.actionState = (this.actionState + 1) | 0;
          if (this.actionState >= 0x1b) {
            this.world.unregisterObject(this);
            this.notifyChange(8);
            break;
          }
          const t_6de = this.world.copyGameTimeTo(dieNowPtr).getValue();
          const interval = getBaseTimeInterval();
          const dieNext = (t_6de + interval) | 0;
          const dieNextVal = dieNextPtr.setValue(dieNext).value;
          this.world.scheduleEvent(this, 6, dieNextVal);
          break;
        }
        case 4: {
          if (this.actionState >= 0x1b) {
            break;
          }
          this.scanSurroundings();
          const scanInterval = getBaseTimeInterval();
          const scanDelay = scanDelayPtr.setValue(scanInterval).value;
          const scanNow = this.world.copyGameTimeTo(scanNowPtr).value;
          const scanNext = addGameTime(scanNow, scanDelay);
          const scanNextVal = scanNextPtr.setValue(scanNext).value;
          this.world.scheduleEvent(this, 5, scanNextVal);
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

    // Original: sub_42a884 at 0x42a884
    /** Empty stub; ignores its argument. */
    handleUnusedEvent(arg: any) {
      return; // the original returns a stale value here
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
      let res = this.currentCommand;
      if (res) {
        res = res.cancelCommand();
      }
      return res;
    }

    // Original: sub_42a8e1 at 0x42a8e1
    /** If target in range, schedules a CUnitOrderCommand attack (mode 3) order on it. */
    issueAttackOrder(target: any) {
      const nowPtr = new CPtr();
      const timePtr = new CPtr();
      let obj = this.getHostObject();
      let res = obj.getKind();
      if (res === 5) {
        return res;
      }
      const host = this.getHostObject();
      res = host.getKind();
      if (res === 0xc) {
        return res;
      }
      res = this.getMaxDamage(target);
      if (uint16(res) === 0) {
        return res;
      }
      let command = 0;
      if (target.isMobileObject()) {
        obj = new CUnitOrderCommand();
        const targetHost = target.getHostObject();
        obj = obj.initUnitOrderCommand(this.world, targetHost, this, 3);
        command = obj;
      } else {
        obj = new CUnitOrderCommand().initUnitOrderCommand(this.world, target, this, 3);
        command = obj;
      }
      const t_1 = this.world.copyGameTimeTo(nowPtr).getValue();
      const when = timePtr.setValue(t_1).value;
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
      let nearestEnemy = 0;                       // nearest enemy not under attack
      let nearestFighter = 0;                       // nearest enemy under attack
      let nearestCellObj = 0;                       // nearest cell object
      let unit = this.getHostObject();
      if (unit.getKind() === 5) {
        unit = this.getHostObject();
        this.mobileCellPos = unit.getPosition() | 0;
      } else {
        unit = this.getHostObject();
        const kind = unit.getKind();
        if (kind === 0xc) {
          return kind;
        }
      }
      if (this.isExposed()) {
        this.markSeen();
        if (this.getHostObject()) {
          unit = this.getHostObject();
          unit.markSeen();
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
      const x_0 = int16(this.mobileCellPos);
      const maxX = x_0 + radius;
      let cellX = ((x_0 - radius) << 16) >> 16;
      if (!(maxX < cellX)) {
        do {
          // outer loop (column x)
          const y_1 = highInt16(this.mobileCellPos);
          const maxY = y_1 + radius;
          let cellY = ((y_1 - radius) << 16) >> 16;
          if (!(maxY < cellY)) {
            const maskStride = 2 * radius + 1;
            do {
              // inner loop (row y)
              L_ae60: {
                // only the low 16 bits are used
                const maskX = ((cellX - this.mobileCellPos + radius) << 16) >> 16;
                const maskY = ((cellY - highInt16(this.mobileCellPos) + radius) << 16) >> 16;
                // In bounds: the mask holds (2R+1)^2 bytes for the maximum vision radius R, and the current
                // radius never exceeds R.
                if (this.visionMask[((maskY * maskStride) + maskX)] === 0) {
                  break L_ae60;
                }
                if (!this.world.isCellInMapBounds(pack16(cellX, cellY))) {
                  break L_ae60;
                }
                const objId = this.world.getCellObjectId(pack16(cellX, cellY));
                const obj = this.world.getObjectById(objId);
                let reveal = this.world.getLocalPlayer() === this.owner;
                if (!reveal) {
                  reveal = !!this.isInformant();
                }
                if (reveal) {
                  obj.markSeen();
                  obj.updateRelation();
                }
                if (this.owner !== 0) {
                  const objOwner = obj.getOwner();
                  if (this.owner.getRelation(objOwner) === 1) {
                    // float out-parameter written by getDistanceTo
                    const distRef = localRef(0);
                    const distPtr = this.getDistanceTo(distRef, obj);
                    const st_d = fromDouble(distPtr.get());
                    const dist = toFloat32(st_d);
                    const sw_1 = fcomSW(st_d, fromDouble(cellObjDist));
                    // below and ordered (C0 set, C2 clear)
                    if ((sw_1 & 0x100) !== 0 && (sw_1 & 0x400) === 0) {
                      nearestCellObj = obj;
                      cellObjDist = dist;
                    }
                  }
                }
                // mobile standing in the cell object
                unit = obj.getFirstOccupant();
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
                  break L_ae60;
                }
                if (unit.getKind() !== 5) {
                  break L_ae60;
                }
                if (!unit.isAlive()) {
                  break L_ae60;
                }
                if (!unit.isVisibleTo(this)) {
                  break L_ae60;
                }
                L_ae0a: {
                  if (this.owner !== 0) {
                    const unitOwner = unit.getOwner();
                    if (this.owner.getRelation(unitOwner) === 1) {
                      break L_ae0a;
                    }
                    if (!unit.getOwner()) {
                      break L_ae0a;
                    }
                  }
                  if (this.owner !== 0) {
                    break L_ae60;
                  }
                  if (!unit.getOwner()) {
                    break L_ae60;
                  }
                }
                // float out-parameter written by getDistanceTo
                const distRef2 = localRef(0);
                const distPtr2 = this.getDistanceTo(distRef2, unit);
                const unitDist = distPtr2.get();
                if (unit.isUnderAttack()) {
                  const sw_2 = fcomSW(fromDouble(unitDist), fromDouble(fighterDist));
                  if ((sw_2 & 0x100) !== 0 && (sw_2 & 0x400) === 0) {
                    nearestFighter = unit;
                    fighterDist = unitDist;
                  }
                } else {
                  const sw_3 = fcomSW(fromDouble(unitDist), fromDouble(enemyDist));
                  if ((sw_3 & 0x100) !== 0 && (sw_3 & 0x400) === 0) {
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
      const sw_4 = fcomSW(fromDouble(enemyDist), fromDouble(fighterDist));
      let obj: any;
      if ((sw_4 & 0x100) !== 0 && (sw_4 & 0x400) === 0) {
        obj = nearestEnemy;
      } else {
        obj = nearestFighter;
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
      L_b181: {
        if (!command) {
          break L_b181;
        }
        // Only commands with factory id 0x17, 0x22, 0x27 or 0x28 (compared as bytes) steer the attack.
        let match = (command.getFactoryId() & 0xff) === 0x17;
        if (!match) {
          match = (this.currentCommand.getFactoryId() & 0xff) === 0x22;
        }
        if (!match) {
          match = (this.currentCommand.getFactoryId() & 0xff) === 0x27;
        }
        if (!match) {
          match = (this.currentCommand.getFactoryId() & 0xff) === 0x28;
        }
        if (!match) {
          break L_b181;
        }
        this.attackTickCount = 0;
        const actionMode = this.currentCommand.getActionMode();
        if (ugt(actionMode, 4)) {
          break L_b181;
        }
        switch (actionMode) {
          case 0: {
            const defaultMode = this.getDefaultOrderMode();
            this.orderMode = defaultMode | 0;
            return defaultMode;
          }
          case 1: {
            if (!this.isTargetInRange(this.orderTarget)) {
              return 0;
            }
            this.isAutoTargeting = 0;
            this.orderMode = this.getDefaultOrderMode() | 0;
            this.currentCommand.cancelCommand();
            return this.attack(this.orderTarget);
          }
          case 2: {
            if (!obj) {
              return actionMode;                 // 2, the getActionMode result
            }
            if (!this.isTargetInRange(obj)) {
              return 0;
            }
            this.isAutoTargeting = 1;
            this.orderMode = this.getDefaultOrderMode() | 0;
            this.currentCommand.cancelCommand();
            return this.attack(obj);
          }
          case 3: {
            L_b0b7: {
              const orderTgt1 = this.orderTarget;
              if (orderTgt1) {
                if (orderTgt1.isMobileObject()) {
                  if (this.isTargetInRange(this.orderTarget)) {
                    break L_b0b7;
                  }
                }
              }
              if (obj) {
                if (this.isTargetInRange(obj)) {
                  this.isAutoTargeting = 1;
                  this.orderMode = 2;
                  this.currentCommand.cancelCommand();
                  return this.attack(obj);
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
            this.currentCommand.cancelCommand();
            return this.attack(this.orderTarget);
          }
          case 4: {
            if (obj) {
              if (this.isTargetInRange(obj)) {
                this.isAutoTargeting = 1;
                this.orderMode = 4;
                this.currentCommand.cancelCommand();
                return this.attack(obj);
              }
              this.isAutoTargeting = 1;
              this.orderMode = 4;
              this.currentCommand.cancelCommand();
              return this.issueAttackOrder(obj);
            }
            if (nearestCellObj === 0) {
              return actionMode;                 // 4, the getActionMode result
            }
            if (this.isTargetInRange(nearestCellObj)) {
              this.isAutoTargeting = 1;
              this.orderMode = 4;
              this.currentCommand.cancelCommand();
              return this.attack(nearestCellObj);
            }
            this.isAutoTargeting = 1;
            this.orderMode = 4;
            this.currentCommand.cancelCommand();
            return this.issueAttackOrder(nearestCellObj);
          }
        }
      }
      const orderTgt3 = this.orderTarget;
      if (orderTgt3) {
        if (this.isTargetInRange(orderTgt3)) {
          if (this.isAutoTargeting === 0 || this.orderTarget.isMobileObject()) {
            return this.attack(this.orderTarget);
          }
        }
        if (this.getUnitType() === 4) {
          this.orderTarget = 0;
          this.attackTickCount = 0;
        }
      }
      if (obj) {
        if (this.isTargetInRange(obj)) {
          if (this.orderMode !== 3) {
            return this.attack(obj);
          }
        }
      }
      const orderTgt4 = this.orderTarget;
      if (orderTgt4) {
        if (orderTgt4.getOwner()) {
          if (this.isTargetInRange(this.orderTarget)) {
            return this.attack(this.orderTarget);
          }
        }
      }
      this.attackTickCount = 0;
      L_b2ca: {
        if (!obj) {
          break L_b2ca;
        }
        const mode = this.orderMode;
        let attack = mode === 2;
        if (!attack) {
          attack = mode === 4;
        }
        if (!attack && mode === 1) {
          // float out-parameter written by getDistanceTo
          const distRef3 = localRef(0);
          const distPtr3 = this.getDistanceTo(distRef3, obj);
          const sw_5 = fcomSW(fromDouble(distPtr3.get()), fromDouble(CLOSE_ATTACK_DISTANCE));
          // below or equal and ordered (C0 or C3 set, C2 clear)
          if ((sw_5 & 0x400) === 0 && (sw_5 & 0x4100) !== 0) {
            attack = true;
          }
        }
        if (!attack) {
          if (this.unitType !== 3) {
            break L_b2ca;
          }
          if (obj.getKind() !== 5) {
            break L_b2ca;
          }
          if (obj.getUnitType() !== 5) {
            break L_b2ca;
          }
          // float out-parameter written by getDistanceTo
          const distRef4 = localRef(0);
          const distPtr4 = this.getDistanceTo(distRef4, obj);
          const sw_6 = fcomSW(fromDouble(distPtr4.get()), fromDouble(CLOSE_ATTACK_DISTANCE));
          // below or equal and ordered (C0 or C3 set, C2 clear)
          if (!((sw_6 & 0x400) === 0 && (sw_6 & 0x4100) !== 0)) {
            break L_b2ca;
          }
        }
        return this.issueAttackOrder(obj);
      }
      if (nearestFighter !== 0 && this.orderMode === 1) {
        return this.issueAttackOrder(nearestFighter);
      }
      const result = this.moveOffCrowdedCell();
      this.actionState = 0;
      return result;
    }

    // Original: sub_42b3c0 at 0x42b3c0
    /** 1 unless disguised (killer: unless fired recently); observer is unused. */
    isVisibleTo(observer: CCharacter) {
      if (this.unitType === 9) {
        const nowPtr1 = new CPtr();
        const delayPtr1 = new CPtr();
        const readyPtr1 = new CPtr();
        const now1 = this.world.copyGameTimeTo(nowPtr1).value;
        const interval1 = getBaseTimeInterval();
        const delay1 = delayPtr1.setValue(Math.imul(interval1, 0x1e)).value;
        const ready1 = addGameTime(this.lastShotTime.value, delay1);
        const readyVal1 = readyPtr1.setValue(ready1).value;
        const pending = isUnsignedGreater(readyVal1, now1);
        if (pending === 0) {
          return 0;
        }
        return 1;
      }
      const nowPtr = new CPtr();
      const delayPtr = new CPtr();
      const laterPtr = new CPtr();
      const now = this.world.copyGameTimeTo(nowPtr).getValue();
      const interval = getBaseTimeInterval();
      const disguiseEnd = (Math.imul(interval, 0x3c) + this.disguiseStartTime) | 0;
      if ((now | 0) >= disguiseEnd) {
        return 1;
      }
      const interval2 = getBaseTimeInterval();
      const delay = delayPtr.setValue(Math.imul(interval2, 0x1e)).field_0x0;
      const ready = addGameTime(this.lastShotTime.field_0x0, delay);
      const later = this.world.copyGameTimeTo(laterPtr).getValue();
      if (uge(ready, later)) {
        return 1;
      }
      return 0;
    }

    // Original: sub_42b490 at 0x42b490
    /** Returns 1 unless another live idle unit (no current command) stands in the cell. */
    isCellFreeOfIdleUnits(cell: CRoad) {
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
      let res: any = this;
      if (res.currentCommand !== 0) {
        return res;
      }
      const host = res.hostObject;
      if (host === 0) {
        return res;
      }
      res = host.getKind();
      if (res === 5) {
        return res;
      }
      res = this.isCellFreeOfIdleUnits(this.hostObject);
      if (res !== 0) {
        return res;
      }
      const roll = randomBelow(4);
      const startDir = int16(roll);
      // Direction table copied onto the stack. As int16: [0..3] = dy = (0, 1, 0, -1), [4..7] = dx = (-1, 0, 1, 0).
      const dirTable = new Uint8Array(16);
      wr32(dirTable, 0, DIR_TABLE_DWORDS[0]);
      wr32(dirTable, 4, DIR_TABLE_DWORDS[1]);
      wr32(dirTable, 8, DIR_TABLE_DWORDS[2]);
      wr32(dirTable, 12, DIR_TABLE_DWORDS[3]);
      let i: any = 0;
      let dir: any = 0;                            // direction index, set in the loop
      let found = false;
      do {
        const cellX = int16(this.mobileCellPos);
        res = i + startDir;
        dir = (res % 4) | 0;
        const k = (dir << 16) >> 16;
        // k is always 0..3: both i and startDir are 0..3.
        const newX = ((cellX + rd16s(dirTable, 8 + 2 * k)) << 16) >> 16;
        const cellY = highInt16(this.mobileCellPos);
        const newY = ((cellY + rd16s(dirTable, 2 * k)) << 16) >> 16;
        const newPos = pack16(newX, newY);
        res = this.world.isCellInMapBounds(newPos);
        if (res !== 0) {
          const objId = this.world.getCellObjectId(newPos);
          const w_1 = this.world;
          const neighbor = w_1.getObjectById(objId);
          res = neighbor.getStructureKind();
          if (res === 1) {
            res = this.isCellFreeOfIdleUnits(neighbor);
            if (res !== 0) {
              found = true;
              break;
            }
          }
        }
        i = (i + 1) & 0xffff;
      } while (i < 4);
      if (!found) {
        i = 0;
        do {
          const cellX = int16(this.mobileCellPos);
          res = i + startDir;
          dir = (res % 4) | 0;
          const k = (dir << 16) >> 16;
          const newX = ((cellX + rd16s(dirTable, 8 + 2 * k)) << 16) >> 16;
          const cellY = highInt16(this.mobileCellPos);
          const newY = ((cellY + rd16s(dirTable, 2 * k)) << 16) >> 16;
          const newPos = pack16(newX, newY);
          res = this.world.isCellInMapBounds(newPos);
          if (res !== 0) {
            const objId = this.world.getCellObjectId(newPos);
            const w_2 = this.world;
            const cell = w_2.getObjectById(objId);
            res = cell.getStructureKind();
            if (res === 1) {
              found = true;
              break;
            }
          }
          i = (i + 1) & 0xffff;
        } while (i < 4);
        if (!found) {
          return res;
        }
      }
      return this.stepInDirection(dir, 0);
    }

    // Original: sub_42b6f0 at 0x42b6f0
    /** Returns 1 if another object in the cell is in combat (isUnderAttack). */
    isCombatInCell(cell: CRoad) {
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
    isTargetInRange(target: any) {
      const host = this.hostObject;
      if (host.getKind() !== 5) {
        if (this.isCombatInCell(this.hostObject) !== 0) {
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
      // float out-parameter written by getDistanceTo, which also returns it
      const distRef = localRef(0);
      const distPtr = this.getDistanceTo(distRef, target);
      const st_a = fromDouble(distPtr.get());
      const st_b = fromDouble(UNIT_TYPES[this.unitType].range);
      const sw = fcomSW(st_b, st_a);
      if ((sw & 0x100) !== 0) {               // range < distance
        return 0;
      }
      if (target.isAlive() === 0) {
        return 0;
      }
      return 1;
    }

    // Original: sub_42b880 at 0x42b880
    // Returns 0 when there is no owner.
    /** Forwards (this, a, b) to the owning player's onUnitNotify if owned. */
    notifyOwner(eventId: any, eventArg: any) {
      const player = this.owner;
      if (player !== 0) {
        // UNVERIFIED: for a CPlayer/CAIPlayer owner, onUnitNotify returns nothing, so the original returns a
        // stale value (the owner's vtable address); the port passes undefined through.
        return player.onUnitNotify(this, eventId, eventArg);
      }
      return player;
    }

    // Original: sub_42b8a3 at 0x42b8a3
    // killer is the attacker or 0. Plays the death sound, transfers the carried money to the killer's owner
    // with a message, schedules the death animation (world event 6) and detaches from the host. Unit type 3
    // instead attacks its host when killed by someone.
    onDestroyed(killer: any): any {
      if (this.unitType === 3) {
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
        } else if (killer.getKind() === 5) {
          const killerHost = killer.getHostObject();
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
              case 0x42b94d: playGameSound(0xc4, 0); break;
              case 0x42baca: playGameSound(0x7f, 0); break;
              case 0x42badb: playGameSound(0xa0, 0); break;
              case 0x42baef: playGameSound(0x94, 0); break;
              case 0x42bb03: playGameSound(0x73, 0); break;
              case 0x42bb14: playGameSound(0x5f, 0); break;
              case 0x42bb25: playGameSound(0xb8, 0); break;
              case 0x42bb39: playGameSound(0x6e, 0); break;
              case 0x42bb4a: playGameSound(0xac, 0); break;
              default: throw new Error('sub_42b8a3: unexpected jump-table target 0x' + tgt.toString(16));
            }
          }
        }
      }
      if (this.carriedMoney !== 0 && killer !== 0) {
        if (killer.getOwner() !== 0) {
          const money = this.carriedMoney;
          const payee = killer.getOwner();
          payee.addIncome(money);
          const killerOwner = killer.getOwner();
          const localPlayer = this.world.getLocalPlayer();
          let toBb5e = false;
          if (killerOwner === localPlayer) {
            if (this.owner !== 0) {
              toBb5e = true;
            }
          }
          if (toBb5e) {
            const msgBuffer = new Uint8Array(0x100);   // char[256] local
            const moneyStr = formatNumberWithSpaces(this.carriedMoney);
            const p14 = this.owner;
            const nameStr = p14.getName();
            const fmt = G.data_4a0cc0.getString(0x1d, 0x10);
            sprintf(msgBuffer, fmt, nameStr, moneyStr);
            const pos = killer.getPosition();
            postGameMessage(0, pos, msgBuffer);
          } else {
            const localPl = this.world.getLocalPlayer();
            const myOwner = this.owner;
            if (localPl === myOwner && myOwner !== 0) {
              const msgBuffer2 = new Uint8Array(0x100);   // char[256] local
              if (killer.getOwner() === 0) {
                const moneyStr = formatNumberWithSpaces(this.carriedMoney);
                const nameStr = killer.getTypeName();
                const fmt = G.data_4a0cc0.getString(0x1d, 0x11);
                sprintf(msgBuffer2, fmt, nameStr, moneyStr);
              } else {
                const moneyStr = formatNumberWithSpaces(this.carriedMoney);
                const rival = killer.getOwner();
                const nameStr = rival.getName();
                const fmt = G.data_4a0cc0.getString(0x1d, 0x12);
                sprintf(msgBuffer2, fmt, nameStr, moneyStr);
              }
              const pos = this.getPosition();
              postGameMessage(1, pos, msgBuffer2);
            }
          }
        }
      }
      const nowPtr = new CPtr();
      const tickPtr = new CPtr();
      const now = this.world.copyGameTimeTo(nowPtr).getValue();
      const tickTime = tickPtr.setValue((now + 1) | 0).value;
      this.world.scheduleEvent(this, 6, tickTime);
      this.actionState = 0xc;
      this.animFrame = 0;
      const host = this.hostObject;
      let res = host.getKind();
      if (res !== 5) {
        const hostC = this.hostObject;
        res = hostC.moveOccupantToBack(this);
      }
      return res;
    }

    // Original: sub_42bbb0 at 0x42bbb0
    // f = UNIT_TYPES[type].fireRate (float32): returns 1 if 1.0 <= f (ordered), else 1.0 / f truncated to uint16.
    /** Ticks between shots: 1 if fire rate >= 1, else 1/fireRate. */
    getFireInterval() {
      const st_f = fromDouble(UNIT_TYPES[this.unitType].fireRate);
      const sw = fcomSW(fromInt32(1), st_f);
      // 1.0 <= f and ordered (C0 or C3 set, C2 clear)
      if (!((sw & 0x4100) === 0) && !((sw & 0x400) !== 0)) {
        return 1;
      }
      const st_q = div(fromInt32(1), fromDouble(UNIT_TYPES[this.unitType].fireRate));
      return crtFtoUint16(st_q);
    }

    // Original: sub_42bc00 at 0x42bc00
    // Applies the base-class damage, resets the attack counters, plays a "hurt" voice for the local player's
    // type-7 unit when HP drops through half of max HP, and records the time of the hit in lastHitTime.
    adjustHitPoints(delta: number, source: CCharacter) {
      const oldHp = this.hitPoints;              // u16
      super.adjustHitPoints(delta, source);
      this.attackTickCount = 0;
      if (int16(this.getFireInterval()) > this.fireAnimCounter) {
        if (int16(this.getFireInterval()) > 1) {
          this.fireAnimCounter = 0;
        }
      }
      if (this.unitType === 7) {
        if (this.world.getLocalPlayer() === this.owner) {
          if ((this.getMaxHitPoints() >>> 1) < uint16(oldHp)) {
            if ((this.getMaxHitPoints() >>> 1) >= uint16(this.hitPoints)) {
              // signed remainder
              const soundIdx = (readTickCount() | 0) % 3;
              if (soundIdx === 0) {
                playGameSound(0x69, 0);
              } else if (soundIdx === 1) {
                playGameSound(0x6a, 0);
              } else if (soundIdx === 2) {
                playGameSound(0x6b, 0);
              }
            }
          }
        }
      }
      const nowTmp = new CPtr();
      const copyTmp = new CPtr();
      const now = this.world.copyGameTimeTo(nowTmp).value;
      return this.lastHitTime.setValueAndCopyTo(copyTmp, now);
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
    attack(target: any): any {
      let result;
      let host = this.getHostObject();
      if (host.getKind() === 5) {
        result = this.canFireFromCar();
        if (uint16(result) === 0) {
          return result;
        }
      }
      const myHost = this.getHostObject();
      result = myHost.getKind();
      if (result === 0xc) {
        return result;
      }
      result = this.getMaxDamage(target);
      if (uint16(result) === 0) {
        return result;
      }
      if (this.getUnitType() === 4) {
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
      let incCa = true;                       // false: type 8 still reloading, fireAnimCounter not advanced
      if (this.getUnitType() === 8) {
        const reloadTmp = new CPtr();
        const nowTmp = new CPtr();
        const reload = reloadTmp.setValue(int16(this.getReloadTime())).value;
        const readyTime = addGameTime(this.lastShotTime.value, reload);
        const now = this.world.copyGameTimeTo(nowTmp).getValue();
        if (ugt(readyTime, now)) {
          incCa = false;
        }
      }
      if (incCa) {
        this.fireAnimCounter = ((this.fireAnimCounter + 1) << 16) >> 16;
      }
      if (this.getUnitType() === 4) {
        // signed /2, toward zero
        const fireInterval = int16(this.getFireInterval());
        const half = (fireInterval - (fireInterval >> 31)) >> 1;
        if (half < this.attackTickCount) {
          if (this.world !== 0) {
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
        const reloadTmp2 = new CPtr();
        const nowTmp2 = new CPtr();
        const reload = reloadTmp2.setValue(int16(this.getReloadTime())).value;
        const readyTime = addGameTime(this.lastShotTime.value, reload);
        const now = this.world.copyGameTimeTo(nowTmp2).getValue();
        if (!ugt(readyTime, now)) {
          super.attack(target);
          host = this.getHostObject();
          let visible = false;
          if (host.isVisible() !== 0) {
            visible = true;
          } else if (target.isVisible() !== 0) {
            visible = true;
          } else if (target.getKind() === 5) {
            const targetHost = target.getHostObject();
            if (targetHost.isVisible() !== 0) {
              visible = true;
            }
          }
          if (visible) {
            playGameSound(UNIT_SHOT_SOUNDS[this.unitType], 0);
          }
          const nowTmp3 = new CPtr();
          const copyTmp = new CPtr();
          const shotTime = this.world.copyGameTimeTo(nowTmp3).value;
          this.lastShotTime.setValueAndCopyTo(copyTmp, shotTime);
          this.attackTickCount = 0;
          const k = this.getUnitType();
          if (k === 4) {
            this.shotEffectFrame = 0xa;
          } else if (k === 8) {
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
      let tgt;
      if (deltaX === 0) {
        tgt = (deltaY < 0) ? 7 : 5;
      } else if (deltaY === 0) {
        tgt = (deltaX < 0) ? 6 : 8;
      } else if (deltaX > 0) {
        if (deltaY >= deltaX) {
          tgt = 5;
        } else {
          result = (-deltaY) | 0;
          tgt = (result >= deltaX) ? 7 : 8;
        }
      } else {
        result = setLo16(result, deltaX);
        if (deltaY > deltaX) {
          tgt = (((-deltaY) | 0) > deltaX) ? 6 : 5;
        } else {
          tgt = 7;
        }
      }
      this.actionState = tgt;
      if (this.unitType === 3) {
        this.hitPoints = 0;
        result = this.onDestroyed(0);
      }
      return result;
    }

    // Original: sub_42c0a0 at 0x42c0a0
    /** Removes this unit from the world object table and scheduler. */
    removeFromWorld() {
      return this.world.unregisterObject(this);
    }

    // Original: sub_42c0c0 at 0x42c0c0..0x42c16f
    // Command request; commandId is a 16-bit value.
    issueCommand(commandId: any) {
      const cmd = int16(commandId);
      const res = this.canExecuteCommand(cmd);
      if (res === 0) {
        return res;
      }
      if (ugt(cmd, 0xc)) {
        return res;
      }
      const tgt = ISSUE_COMMAND_JUMP_TABLE[cmd];
      switch (tgt) {
        case 0x42c0f2:                        // command 3
        case 0x42c11b:                        // command 10
        case 0x42c144: {                      // commands 11, 12
          // The three case bodies are identical in the original.
          let command = new CObjectActionCommand().initObjectActionCommand(this.world, this, cmd);
          return this.world.issueCommand(command);
        }
        case 0x42c16b:                        // commands 0-2, 4-9
          return res;
        default:
          throw new Error('sub_42c0c0: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // Original: sub_42c172 at 0x42c172
    // pos is a packed cell position. Returns 1 if the cell is a building of structure kind 3 or 4 owned by
    // someone else, or its first occupant is a mobile (kind 5) of another owner; else 0.
    /** 1 if the cell holds a hostile-owned building (class 3/4) or enemy car. */
    isEnemyAt(pos: number) {
      const objId = this.world.getCellObjectId(pos);
      const w = this.world;
      const cellObj = w.getObjectById(objId);
      let check = false;
      if (cellObj.getStructureKind() === 4) {
        check = true;
      } else if (cellObj.getStructureKind() === 3) {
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
      if (occupant.getKind() !== 5) {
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
      const w = this.world;
      const cellObj = w.getObjectById(objId);
      let tmp = cellObj.getFirstOccupant();
      let targetObj;
      if (tmp === 0) {
        targetObj = cellObj;
      } else {
        targetObj = tmp;
      }
      const res = this.canExecuteCommand(commandId);
      if (res === 0) {
        return res;
      }
      tmp = int16(commandId);
      if (ugt(tmp, 8)) {
        return res;
      }
      const tgt = ISSUE_COMMAND_AT_CELL_JUMP_TABLE[tmp];
      switch (tgt) {
        case 0x42c258: {                      // command 0
          let toC4ad = false;
          if (targetObj.getKind() === 5) {
            if (targetObj.getUnitType() === 5) {
              if (this.getUnitType() !== 5) {
                toC4ad = true;
              }
            }
          }
          if (toC4ad) {
            let command = new CBoardCarCommand().initBoardCarCommand(this.world, targetObj, this, 2);
            return this.world.issueCommand(command);
          }
          if (this.getUnitType() === 0xb) {
            let command = new CStealCommand().initStealCommand(this.world, targetObj, this, 0);
            return this.world.issueCommand(command);
          }
          if (cellObj.getKind() === 0) {
            const cellOwner = cellObj.getOwner();
            const myOwner = this.owner;
            if (cellOwner !== myOwner && myOwner !== 0) {
              if (uint16(myOwner.isBribePanelEnabled()) !== 0) {
                let command = new CExtortCommand().initExtortCommand(this.world, cellObj, this);
                return this.world.issueCommand(command);
              }
            }
          }
          if (this.unitType !== 3) {
            let cmd1 = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 2);
            tmp = cmd1;
          } else {
            let cmd2 = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 0);
            tmp = cmd2;
          }
          return this.world.issueCommand(tmp);
        }
        case 0x42c357: {                      // command 1
          if (this.unitType !== 3) {
            let cmd3 = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 3);
            tmp = cmd3;
          } else {
            let cmd4 = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 1);
            tmp = cmd4;
          }
          return this.world.issueCommand(tmp);
        }
        case 0x42c3be: {                      // command 5
          let command = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 0);
          return this.world.issueCommand(command);
        }
        case 0x42c3ec: {                      // command 6
          let command = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 1);
          return this.world.issueCommand(command);
        }
        case 0x42c41a: {                      // command 4
          let command = new CUnitOrderCommand().initUnitOrderCommand(this.world, targetObj, this, 4);
          return this.world.issueCommand(command);
        }
        case 0x42c445: {                      // command 2
          let command = new CExtortCommand().initExtortCommand(this.world, cellObj, this);
          return this.world.issueCommand(command);
        }
        case 0x42c470: {                      // command 8
          let command = new CPatrolCommand();
          const host = this.getHostObject();
          command = command.initPatrolCommand(this.world, this, host, cellObj);
          return this.world.issueCommand(command);
        }
        case 0x42c4a4:                        // commands 3, 7
          return res;
        default:
          throw new Error('sub_42c1f6: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // Original: sub_42c503 at 0x42c503
    // Notifications (16-bit code): 3 cancels the current command, 0xa starts a disguise (costs favours),
    // 0xb has the police arrest the unit (sender spends favours), 0xc lets sender buy the unit for 200000.
    handleNotification(eventCode: any, sender: any) {
      const msgBuffer = new Int8Array(0x100);   // char[0x100] local
      const schedPtr = new CPtr();
      const nowPtr = new CPtr();
      const code = eventCode & 0xffff;
      let obj = sender;
      let res;
      if (code === 3) {
        res = this.currentCommand;
        if (res) {
          res = res.cancelCommand();
        }
        this.commandFlagB4 = 0;
        return res;
      }
      if (code === 0xa) {
        res = this.owner;
        if (!res) return res;
        res = res.spendFavoursFor(0x12);
        if (res === 0) return res;
        const nowTime = this.world.copyGameTimeTo(nowPtr);
        res = nowTime.getValue();
        this.disguiseStartTime = res | 0;
        return res;
      }
      if (code === 0xb) {
        if (!obj) {
          // UNVERIFIED: the original sets only the low 16 bits of the result (0xb); the upper bits are stale.
          return code;
        }
        let ok = 0;
        let typeId = this.unitType;
        if (typeId === 0 || typeId === 1) {
          res = obj.spendFavoursFor(0x2c);
          if (res !== 0) ok = 1;
        }
        if (!ok) {
          typeId = this.unitType;
          if (typeId === 8 || typeId === 3 || typeId === 2) {
            res = obj.spendFavoursFor(0x31);
            if (res !== 0) ok = 1;
          }
        }
        if (!ok) {
          res = obj.hasFavoursFor(0x34);
          if (res === 0) return res;
        }
        obj = new CPoliceArrestCommand().initPoliceArrestCommand(this.world, this, 1);
        const t = this.world.copyGameTimeTo(schedPtr).field_0x0;
        return this.world.scheduleEvent(obj, 1, t);
      }
      if (code !== 0xc) {
        // UNVERIFIED: the original sets only the low 16 bits of the result (the code); the upper bits are stale.
        return code;
      }
      if (!obj) {
        // UNVERIFIED: the original sets only the low 16 bits of the result (0xc); the upper bits are stale.
        return code;
      }
      res = obj.canAfford(0x30d40);
      if (res === 0) return res;
      if (this.owner === obj) return res;
      let show = 0;
      res = this.world.getLocalPlayer();
      if (res === obj) {
        show = 1;
      } else {
        res = this.getOwner();
        const localPlayer = this.world.getLocalPlayer();
        if (res === localPlayer) show = 1;
      }
      if (show) {
        const name = this.getTypeName();
        const fmt = G.data_4a0cc0.getString(0x1d, 0x13);
        sprintf(msgBuffer, fmt, name);
        const pos = this.getPosition();
        // The original never pops sprintf's arguments, so they are passed on as extra arguments here.
        postGameMessage(0, pos, msgBuffer, msgBuffer, fmt, name);
      }
      this.setOwner(obj);
      return obj.spendMoney(0x30d40);
    }

    // Original: sub_42c6c6 at 0x42c6c6
    // Only keyChar is read. Returns 1.
    handleHotkey(keyChar: any, unused1: any, unused2: any, unused3: any) {
      if (keyChar === 0x47 || keyChar === 0x67) {     // 'G' / 'g'
        this.issueCommand(0);
      } else if (keyChar === 0x41 || keyChar === 0x61) {   // 'A' / 'a'
        this.issueCommand(1);
      } else if (keyChar === 0x46 || keyChar === 0x66) {   // 'F' / 'f'
        this.issueCommand(5);
      } else if (keyChar === 0x53 || keyChar === 0x73) {   // 'S' / 's' (nothing)
      } else if (keyChar === 0x4e || keyChar === 0x6e) {   // 'N' / 'n'
        this.issueCommand(3);
      } else if (keyChar === 0x50 || keyChar === 0x70) {   // 'P' / 'p'
        this.issueCommand(2);
      }
      return 1;
    }

    // Original: sub_42c760 at 0x42c760
    // Default order on a clicked object: attack an enemy, extort a rival's business, or go there; modifier
    // selects the alternative commands (6 / 5).
    issueOrderOnTarget(target: CStaticObject, modifier: number) {
      if (this.getUnitType() === 0xb) {
        const pos = target.getPosition();
        return this.issueCommandAtCell(0, pos);
      }
      let order = 1;                          // 1 = move/attack, 0 = extort (command 2)
      if (target.getKind() !== 0) {
      } else if (target.getOwner() === this.owner) {
      } else if (target.getBusinessCategory() === 7) {
      } else {
        const player = this.owner;
        if (!player) {
          order = 0;
        } else if ((player.isBribePanelEnabled() & 0xffff) !== 0) {
          order = 0;
        }
      }
      if (order) {
        const pos = target.getPosition();
        if (this.isEnemyAt(pos) !== 0) {
          if (modifier !== 0) {
            const pos1 = target.getPosition();
            return this.issueCommandAtCell(6, pos1);
          }
          const pos2 = target.getPosition();
          return this.issueCommandAtCell(1, pos2);
        }
        if (modifier !== 0) {
          const pos3 = target.getPosition();
          return this.issueCommandAtCell(5, pos3);
        }
        const pos4 = target.getPosition();
        return this.issueCommandAtCell(0, pos4);
      }
      const pos5 = target.getPosition();
      return this.issueCommandAtCell(2, pos5);
    }

    // Original: sub_42c868 at 0x42c868
    // Returns UNIT_TYPES[type].fireRate (float32) truncated to uint16.
    getShotsPerAttack() {
      const row = Math.imul(this.unitType, 0x34);
      return crtFtoUint16(fromDouble(UNIT_TYPES[this.unitType].fireRate));
    }

    // Original: sub_42c890 at 0x42c890
    // A recently-fired type-9 unit uses a fixed value against units on foot.
    getMinDamage(target: CMapObject) {
      const readyPtr = new CPtr();
      const nowPtr = new CPtr();
      const delayPtr = new CPtr();
      if (target && target.getKind() === 5 && target.getUnitType() !== 5) {
        if (this.getUnitType() === 9) {
          const now = this.world.copyGameTimeTo(nowPtr).value;
          const c1 = delayPtr.setValue(Math.imul(getBaseTimeInterval(), 0x1e)).value;
          const readyTime = addGameTime(this.lastShotTime.value, c1);
          const v = readyPtr.setValue(readyTime).value;
          if (isUnsignedGreater(v, now) !== 0) {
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
    // A recently-fired type-9 unit uses a fixed value against units on foot.
    getMaxDamage(target: CMapObject) {
      const readyTmp = new CPtr();
      const nowTmp = new CPtr();
      const cooldownTmp = new CPtr();
      if (target && target.getKind() === 5 && target.getUnitType() !== 5) {
        if (this.getUnitType() === 9) {
          const now = this.world.copyGameTimeTo(nowTmp).value;
          const c1 = cooldownTmp.setValue(Math.imul(getBaseTimeInterval(), 0x1e)).value;
          const readyTime = addGameTime(this.lastShotTime.value, c1);
          const v = readyTmp.setValue(readyTime).value;
          if (isUnsignedGreater(v, now) !== 0) {
            return 0x1e;
          }
        }
        // the original keeps the upper 16 bits of type * 0x34
        const tableOff = Math.imul(this.unitType, 0x34);
        return (tableOff & 0xffff0000) | UNIT_TYPES[this.unitType].maxDamageVsPerson;
      }
      const tableOff2 = Math.imul(this.unitType, 0x34);
      return (tableOff2 & 0xffff0000) | UNIT_TYPES[this.unitType].maxDamage;
    }

    // Original: sub_42ca30 at 0x42ca30
    // distance is never read. Shooting from a car scales the value by 0.2.
    getHitChance(distance: number) {
      const host = this.getHostObject();
      if (host.getKind() === 5) {
        const tableOff = Math.imul(this.unitType, 0x34);
        const v = UNIT_TYPES[this.unitType].hitChance;
        // float32 0.2
        return crtFtoUint16(mul(fromInt32(v), fromDouble(CAR_HIT_CHANCE_FACTOR)));
      }
      // the original keeps the upper 16 bits of type * 0x34
      const tableOff2 = Math.imul(this.unitType, 0x34);
      return (tableOff2 & 0xffff0000) | UNIT_TYPES[this.unitType].hitChance;
    }

    // Original: sub_42ca90 at 0x42ca90
    getMaxHitPoints() {
      const tableOff = Math.imul(this.unitType, 0x34);
      return UNIT_TYPES[this.unitType].maxHitPoints;
    }

    // Original: sub_42cab0 at 0x42cab0
    getAttackRadius() {
      const tableOff = Math.imul(this.unitType, 0x34);
      // the original keeps the upper 16 bits of type * 0x34
      return (tableOff & 0xffff0000) | UNIT_TYPES[this.unitType].attackRadius;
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
      const nowTmp = new CPtr();
      const cmd = int16(commandId);
      if (this.unitType === 7) return 0;
      if (this.isAlive() === 0) return 0;
      if (this.getHostObject() === 0) return 0;
      const h1 = this.getHostObject();
      if (h1.getKind() === 5) return 0;
      const h2 = this.getHostObject();
      if (h2.getKind() === 0xc) return 0;
      if (this.world.getLocalPlayer() === this.owner) {
        if ((this.getMaxDamage(this) & 0xffff) === 0) {
          if (cmd === 1 || cmd === 2 || cmd === 8) return 0;
        }
        if (cmd === 0 || cmd === 1 || cmd === 5 || cmd === 3 || cmd === 6 || cmd === 4 || cmd === 2 || cmd === 8) {
          return 1;
        }
        if (cmd !== 0xa) return 0;
        const pl = this.owner;
        if (pl.hasFavoursFor(0x12) === 0) return 0;
        const nowRef = this.world.copyGameTimeTo(nowTmp);
        const now = nowRef.getValue();
        const value = (Math.imul(getBaseTimeInterval(), 0x3c) + this.disguiseStartTime) | 0;
        if ((now | 0) > value) return 1;
        return 0;
      }
      if (cmd === 0xb) {
        let value = this.unitType;
        if (value === 0 || value === 1) {
          const p0 = this.world.getLocalPlayer();
          if (p0.hasFavoursFor(0x2c) !== 0) return 1;
        }
        value = this.unitType;
        if (value === 8 || value === 3 || value === 2) {
          const p1 = this.world.getLocalPlayer();
          if (p1.hasFavoursFor(0x31) !== 0) return 1;
        }
        const p2 = this.world.getLocalPlayer();
        if (p2.hasFavoursFor(0x34) === 0) return 0;
        return 1;
      }
      if (cmd !== 0xc) return 0;
      if (this.isInformant() === 0) return 0;
      return 1;
    }

    // Original: sub_42cce5 at 0x42cce5
    /** Returns 1 if the command panel shows the button for this command id. */
    hasCommandButton(commandId: number) {
      const nowPtr = new CPtr();
      const cmd = int16(commandId);
      if (this.unitType === 7) return 0;
      if (this.isAlive() === 0) return 0;
      if (this.getHostObject() === 0) return 0;
      const h1 = this.getHostObject();
      if (h1.getKind() === 5) return 0;
      const h2 = this.getHostObject();
      if (h2.getKind() === 0xc) return 0;
      if (this.world.getLocalPlayer() === this.owner) {
        if ((this.getMaxDamage(this) & 0xffff) === 0) {
          if (cmd === 1 || cmd === 2 || cmd === 8) return 0;
        }
        if (cmd === 2) {
          const pl = this.owner;
          if ((pl.isBribePanelEnabled() & 0xffff) === 0) return 0;
        }
        if (cmd === 0 || cmd === 1 || cmd === 2 || cmd === 8) return 1;
        if (cmd !== 0xa) return 0;
        const pl2 = this.owner;
        if (pl2.hasFavoursFor(0x12) === 0) return 0;
        const nowTime = this.world.copyGameTimeTo(nowPtr);
        const now = nowTime.getValue();
        const value = (Math.imul(getBaseTimeInterval(), 0x3c) + this.disguiseStartTime) | 0;
        if ((now | 0) > value) return 1;
        return 0;
      }
      if (cmd === 0xb) {
        let value = this.unitType;
        if (value === 0 || value === 1) {
          const p0 = this.world.getLocalPlayer();
          if (p0.hasFavoursFor(0x2c) !== 0) return 1;
        }
        value = this.unitType;
        if (value === 8 || value === 3 || value === 2) {
          const p1 = this.world.getLocalPlayer();
          if (p1.hasFavoursFor(0x31) !== 0) return 1;
        }
        const p2 = this.world.getLocalPlayer();
        if (p2.hasFavoursFor(0x34) === 0) return 0;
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
        if (this.world.getLocalPlayer() === this.owner && this.unitType !== 7 && this.isAlive() !== 0) {
          typeIdx = (this.unitType - 1) | 0;
          const tgt = ugt(typeIdx, 0xb) ? 0x42d23a : SELECT_VOICE_OWN_JUMP_TABLE[typeIdx];
          switch (tgt) {
            case 0x42d1a7: playGameSound(0x5d, 0); break;
            case 0x42d1b5: playGameSound(0x7d, 0); break;
            case 0x42d1c3: playGameSound(0x92, 0); break;
            case 0x42d1d4: playGameSound(0x9e, 0); break;
            case 0x42d1e5: playGameSound(0x71, 0); break;
            case 0x42d1f3: playGameSound(0xb6, 0); break;
            case 0x42d204: playGameSound(0x36, 0); break;
            case 0x42d215: playGameSound(0x6c, 0); break;
            case 0x42d226: playGameSound(0xaa, 0); break;
            case 0x42d23a: playGameSound(0xc2, 0); break;    // default
            default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable
          }
          // UNVERIFIED: the original returns a stale value here (left over from playGameSound).
          return;
        }
        const type = this.unitType;
        if (type === 7) return type;
        typeIdx = type;
        const tgt = ugt(typeIdx, 0xc) ? 0x42cfdf : SELECT_VOICE_JUMP_TABLE[typeIdx];
        switch (tgt) {
          case 0x42cf5c: playGameSound(0x7e, 0); break;
          case 0x42cf6d: playGameSound(0x93, 0); break;
          case 0x42cf81: playGameSound(0x9f, 0); break;
          case 0x42cf95: playGameSound(0xb7, 0); break;
          case 0x42cfa9: playGameSound(0x5e, 0); break;
          case 0x42cfba: playGameSound(0x6d, 0); break;
          case 0x42cfcb: playGameSound(0xab, 0); break;
          case 0x42cfdf: playGameSound(0xc3, 0); break;    // default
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
            case 0x42d022: playGameSound(0xa7, 0); break;
            case 0x42d036: playGameSound(0x7a, 0); break;
            case 0x42d047: playGameSound(0x67, 0); break;
            case 0x42d058: playGameSound(0xbf, 0); break;
            case 0x42d06c: playGameSound(0x8f, 0); break;
            case 0x42d080: playGameSound(0x9b, 0); break;
            case 0x42d094: playGameSound(0xb3, 0); break;
            case 0x42d0a8: playGameSound(0xcb, 0); break;    // default
            default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable
          }
        } else {
          typeIdx = this.unitType;
          const tgt = ugt(typeIdx, 0xc) ? 0x42d162 : ORDER_VOICE_JUMP_TABLE[typeIdx];
          switch (tgt) {
            case 0x42d0d2: playGameSound(0x66, 0); break;
            case 0x42d0e3: playGameSound(0x8e, 0); break;
            case 0x42d0f4: playGameSound(0x9a, 0); break;
            case 0x42d105: playGameSound(0xa6, 0); break;
            case 0x42d116: playGameSound(0x79, 0); break;
            case 0x42d124: playGameSound(0xbe, 0); break;
            case 0x42d135: playGameSound(0x37, 0); break;
            case 0x42d143: playGameSound(0x6f, 0); break;
            case 0x42d151: playGameSound(0xb2, 0); break;
            case 0x42d162: playGameSound(0xca, 0); break;    // default
            default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable
          }
        }
        const tick = readTickCount();
        this.lastVoiceTick = tick | 0;
        return tick;
      }
      return super.playEventSound(eventId);
    }

    // Original: sub_42d250 at 0x42d250
    // Returns 1 if the order target is alive and in range, 2 if the cell is a road (and, with checkEnterable,
    // free of idle units), else 0.
    classifyMoveTarget(cell: any, checkEnterable: any) {
      const target = this.orderTarget;
      if (target && target.isAlive() !== 0 && this.isTargetInRange(this.orderTarget) !== 0) {
        return 1;
      }
      if (checkEnterable !== 0) {
        if (this.isCellFreeOfIdleUnits(cell) === 0) return 0;
      }
      if (cell.getStructureKind() === 1) return 2;
      return 0;
    }

    // Original: sub_42d2c1 at 0x42d2c1..0x42d5e3
    // Command panel plus portrait (a dying unit shows its death sprite). shiftHeld selects the alternate
    // buttons.
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
      // Button sprites come from COMMAND_BUTTON_SPRITES[command][unit type].
      if (this.world.getLocalPlayer() === this.owner) {
        if (this.hasCommandButton(0) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(5, 0, COMMAND_BUTTON_SPRITES[5][this.unitType], G.data_4a137c, COMMAND_HOTKEYS[5]);
          } else {
            setGameHudButton(0, 0, COMMAND_BUTTON_SPRITES[0][this.unitType], G.data_4a1368, COMMAND_HOTKEYS[0]);
          }
        } else {
          clearGameHudButton(0);
        }
        if (this.hasCommandButton(1) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(6, 1, COMMAND_BUTTON_SPRITES[6][this.unitType], G.data_4a1380, COMMAND_HOTKEYS[6]);
          } else {
            setGameHudButton(1, 1, COMMAND_BUTTON_SPRITES[1][this.unitType], G.data_4a136c, COMMAND_HOTKEYS[1]);
          }
        } else {
          clearGameHudButton(1);
        }
        if (this.hasCommandButton(2) !== 0) {
          setGameHudButton(2, 2, COMMAND_BUTTON_SPRITES[2][this.unitType], G.data_4a1370, COMMAND_HOTKEYS[2]);
        } else {
          clearGameHudButton(2);
        }
        if (this.hasCommandButton(3) !== 0) {
          setGameHudButton(3, 3, COMMAND_BUTTON_SPRITES[3][this.unitType], G.data_4a1374, COMMAND_HOTKEYS[3]);
        } else {
          clearGameHudButton(3);
        }
        if (this.hasCommandButton(0xa) !== 0) {
          setGameHudButton(0xa, 4, COMMAND_BUTTON_SPRITES[10][this.unitType], G.data_4a1390, COMMAND_HOTKEYS[10]);
        } else {
          clearGameHudButton(4);
        }
        if (this.hasCommandButton(8) !== 0) {
          setGameHudButton(8, 5, COMMAND_BUTTON_SPRITES[8][this.unitType], G.data_4a1388, COMMAND_HOTKEYS[8]);
        } else {
          clearGameHudButton(5);
        }
      } else {
        if (this.hasCommandButton(0xb) !== 0) {
          setGameHudButton(0xb, 0, 0xad8, G.data_4a1394, COMMAND_HOTKEYS[5]);
        } else {
          clearGameHudButton(0);
        }
        if (this.hasCommandButton(0xc) !== 0) {
          setGameHudButton(0xc, 1, COMMAND_BUTTON_SPRITES[10][this.unitType], G.data_4a1398, COMMAND_HOTKEYS[5]);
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
            setGameHudButton(5, 0, COMMAND_BUTTON_SPRITES[5][this.unitType], G.data_4a137c, COMMAND_HOTKEYS[5]);
          } else {
            setGameHudButton(0, 0, COMMAND_BUTTON_SPRITES[0][this.unitType], G.data_4a1368, COMMAND_HOTKEYS[0]);
          }
        } else {
          clearGameHudButton(0);
        }
        if (this.hasCommandButton(1) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(6, 1, COMMAND_BUTTON_SPRITES[6][this.unitType], G.data_4a1380, COMMAND_HOTKEYS[6]);
          } else {
            setGameHudButton(1, 1, COMMAND_BUTTON_SPRITES[1][this.unitType], G.data_4a136c, COMMAND_HOTKEYS[1]);
          }
        } else {
          clearGameHudButton(1);
        }
        if (this.hasCommandButton(2) !== 0) {
          setGameHudButton(2, 2, COMMAND_BUTTON_SPRITES[2][this.unitType], G.data_4a1370, COMMAND_HOTKEYS[2]);
        } else {
          clearGameHudButton(2);
        }
        if (this.hasCommandButton(3) !== 0) {
          setGameHudButton(3, 3, COMMAND_BUTTON_SPRITES[3][this.unitType], G.data_4a1374, COMMAND_HOTKEYS[3]);
        } else {
          clearGameHudButton(3);
        }
        if (this.hasCommandButton(0xa) !== 0) {
          setGameHudButton(0xa, 4, COMMAND_BUTTON_SPRITES[10][this.unitType], G.data_4a1390, COMMAND_HOTKEYS[10]);
        } else {
          clearGameHudButton(4);
        }
        if (this.hasCommandButton(8) !== 0) {
          setGameHudButton(8, 5, COMMAND_BUTTON_SPRITES[8][this.unitType], G.data_4a1388, COMMAND_HOTKEYS[8]);
        } else {
          clearGameHudButton(5);
        }
      } else {
        if (this.hasCommandButton(0xb) !== 0) {
          setGameHudButton(0xb, 0, COMMAND_BUTTON_SPRITES[5][this.unitType], G.data_4a137c, COMMAND_HOTKEYS[5]);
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
      let res = 0;
      let sprite = 0;
      let altSet = 0;
      let isAlly = 0;
      let rectLo = 0;                         // packed x0 | x1 << 16; written before every read
      let rectHi = 0;                         // packed y0 | y1 << 16; written before every read
      let idx;
      let ecx;
      let edx;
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
          case 0x42e22c:
            res = (res + 1) | 0;
            sprite = (res << 16) >> 16;
            altSet = (res << 16) >> 16;
            L = 0x42d907; continue;
          case 0x42e23a:
            sprite = (res << 16) >> 16;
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
            res = this.actionState;
            if (res < 0xc) { L = 0x42d907; continue; }
            if (res >= 0x1b) { L = 0x42d907; continue; }
            res = this.world.getLocalPlayer();
            if (res === this.owner) { L = 0x42e280; continue; }
            res = this.isDisguised();
            if (res === 0) { L = 0x42dd5a; continue; }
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
            const obj = this.hostObject.getParentBlock();
            [rectLo, rectHi] = obj.getBlockRect();
            // obj is always a CCityBlock (the parent block is only ever set to one). A null parent crashes the
            // original and throws here.
            ecx = highInt16(rectLo);
            edx = int16(this.mobileCellPos);
            const var_54 = ecx;
            ecx = (ecx - edx) | 0;
            edx = highInt16(rectHi) - highInt16(this.mobileCellPos);
            if (ecx <= edx) { L = 0x42dab2; continue; }
            ecx = (ecx + edx) | 0;
            res = (var_54 - int16(rectLo)) | 0;
            if (ecx < res) { L = 0x42d9da; continue; }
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
            const lp = this.world.getLocalPlayer();
            res = lp.getRelation(this.owner);
            if (res !== 2) { L = 0x42dfcd; continue; }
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
            const obj = this.hostObject.getParentBlock();
            [rectLo, rectHi] = obj.getBlockRect();
            ecx = highInt16(rectLo);
            edx = int16(this.mobileCellPos);
            const var_48 = ecx;
            ecx = (ecx - edx) | 0;
            edx = highInt16(rectHi) - highInt16(this.mobileCellPos);
            if (ecx <= edx) { L = 0x42df65; continue; }
            ecx = (ecx + edx) | 0;
            res = (var_48 - int16(rectLo)) | 0;
            if (ecx < res) { L = 0x42de1d; continue; }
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
            const obj = this.hostObject.getParentBlock();
            [rectLo, rectHi] = obj.getBlockRect();
            ecx = highInt16(rectLo);
            edx = int16(this.mobileCellPos);
            const var_10 = ecx;
            ecx = (ecx - edx) | 0;
            edx = highInt16(rectHi) - highInt16(this.mobileCellPos);
            if (ecx <= edx) { L = 0x42e075; continue; }
            ecx = (ecx + edx) | 0;
            res = (var_10 - int16(rectLo)) | 0;
            if (ecx < res) { L = 0x42ded6; continue; }
            L = 0x42decb; continue;
          }
          case 0x42decb: return 0xaf2;
          case 0x42ded6: return 0xaef;
          case 0x42dee1: return 0xa9b;
          case 0x42deec: return 0xa9e;
          case 0x42def7: return 0xd8f;
          case 0x42df02: return 0xdd0;
          case 0x42df65: {
            res = highInt16(rectLo);
            ecx = int16(this.mobileCellPos);
            const var_14 = res;
            res = (res - ecx) | 0;
            ecx = highInt16(rectHi) - highInt16(this.mobileCellPos);
            res = (res + ecx) | 0;
            ecx = (((var_14 - int16(rectLo)) | 0) + 1) | 0;
            const cmpLess = res < ecx;
            res = 0xaf4;
            if (!cmpLess) res = (res + 1) | 0;
            return res;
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
            const obj = this.hostObject.getParentBlock();
            [rectLo, rectHi] = obj.getBlockRect();
            ecx = highInt16(rectLo);
            edx = int16(this.mobileCellPos);
            const var_3c = ecx;
            ecx = (ecx - edx) | 0;
            edx = highInt16(rectHi) - highInt16(this.mobileCellPos);
            if (ecx <= edx) { L = 0x42e075; continue; }
            ecx = (ecx + edx) | 0;
            res = (var_3c - int16(rectLo)) | 0;
            if (ecx >= res) { L = 0x42decb; continue; }
            L = 0x42ded6; continue;
          }
          case 0x42e075: {
            res = highInt16(rectLo);
            ecx = int16(this.mobileCellPos);
            const var_4 = res;
            res = (res - ecx) | 0;
            ecx = highInt16(rectHi) - highInt16(this.mobileCellPos);
            res = (res + ecx) | 0;
            ecx = (((var_4 - int16(rectLo)) | 0) + 1) | 0;
            const cmpLess = res < ecx;
            res = 0xaf0;
            if (!cmpLess) res = (res + 1) | 0;
            return res;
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
            res = this.world.getLocalPlayer();
            if (res === this.owner) { L = 0x42d93e; continue; }
            res = this.isDisguised();
            if (res === 0) { L = 0x42da11; continue; }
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
            const obj = this.hostObject.getParentBlock();
            [rectLo, rectHi] = obj.getBlockRect();
            ecx = highInt16(rectLo);
            edx = int16(this.mobileCellPos);
            const var_30 = ecx;
            ecx = (ecx - edx) | 0;
            edx = highInt16(rectHi) - highInt16(this.mobileCellPos);
            if (ecx <= edx) { L = 0x42dab2; continue; }
            ecx = (ecx + edx) | 0;
            res = (var_30 - int16(rectLo)) | 0;
            if (ecx >= res) { L = 0x42e327; continue; }
            L = 0x42d9da; continue;
          }
          case 0x42d9da: return 0xaeb;
          case 0x42d9e5: return 0xa9a;
          case 0x42d9f0: return 0xa9d;
          case 0x42d9fb: return 0xd8e;
          case 0x42da06: return 0xa2e;
          case 0x42da11: {
            const lp = this.world.getLocalPlayer();
            res = lp.getRelation(this.owner);
            if (res !== 2) { L = 0x42da4a; continue; }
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
            const obj = this.hostObject.getParentBlock();
            [rectLo, rectHi] = obj.getBlockRect();
            ecx = highInt16(rectLo);
            edx = int16(this.mobileCellPos);
            const var_20 = ecx;
            ecx = (ecx - edx) | 0;
            edx = highInt16(rectHi) - highInt16(this.mobileCellPos);
            if (ecx <= edx) { L = 0x42df65; continue; }
            ecx = (ecx + edx) | 0;
            res = (var_20 - int16(rectLo)) | 0;
            if (ecx >= res) { L = 0x42de12; continue; }
            L = 0x42de1d; continue;
          }
          case 0x42dab2: {
            res = highInt16(rectLo);
            ecx = int16(this.mobileCellPos);
            const var_24 = res;
            res = (res - ecx) | 0;
            ecx = highInt16(rectHi) - highInt16(this.mobileCellPos);
            res = (res + ecx) | 0;
            ecx = (((var_24 - int16(rectLo)) | 0) + 1) | 0;
            const cmpLess = res < ecx;
            res = 0xaec;
            if (!cmpLess) res = (res + 1) | 0;
            return res;
          }
          case 0x42dae5: return 0xaac;
          case 0x42daf0: return 0xaaf;

          // ---- 0x42da67: has a current command or altSet ----
          case 0x42da67:
            res = this.world.getLocalPlayer();
            if (res === this.owner) { L = 0x42da86; continue; }
            res = this.isDisguised();
            if (res === 0) { L = 0x42e332; continue; }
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
            const lp = this.world.getLocalPlayer();
            res = lp.getRelation(this.owner);
            if (res === 2) {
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
      let res = this.actionState;
      if (res === 1 || res === 3 || res === 4 || res === 2) {
        res = Math.imul(this.unitType, 0x34);
        // the original keeps the upper 16 bits of type * 0x34
        return (res & 0xffff0000) | UNIT_TYPES[this.unitType].walkVisionRadius;
      }
      if (this.actionState < 0xc) {
        res = Math.imul(this.unitType, 0x34);
        // the original keeps the upper 16 bits of type * 0x34
        return (res & 0xffff0000) | UNIT_TYPES[this.unitType].visionRadius;
      }
      let st = fromDouble(DEATH_END_STATE);
      const st_bc = fromInt32(this.actionState);
      st = sub(st, st_bc);                    // 27 - actionState
      st = div(st, fromDouble(DEATH_STATE_SPAN));
      res = Math.imul(this.unitType, 0x34);
      const baseRadius = UNIT_TYPES[this.unitType].visionRadius;
      st = mul(st, fromInt32(baseRadius));
      res = crtFtoUint16(st);
      const radius = res;
      if (int16(radius) > 0) {
        return radius;
      }
      return 1;
    }

    // Original: sub_42e420 at 0x42e420
    // Callers use only the low 16 bits of the result.
    /** Returns the larger of the two per-type vision radii (visionRadius / walkVisionRadius). */
    getMaxVisionRadius() {
      let tableOff = Math.imul(this.unitType, 0x34);
      const maxRadius = UNIT_TYPES[this.unitType].walkVisionRadius;
      if (maxRadius > UNIT_TYPES[this.unitType].visionRadius) {
        // UNVERIFIED: the original's upper 16 bits are garbage here; only the 16-bit value is returned.
        return maxRadius & 0xffff;
      }
      tableOff = Math.imul(this.unitType, 0x34);
      // the original keeps the upper 16 bits of type * 0x34
      return (tableOff & 0xffff0000) | UNIT_TYPES[this.unitType].visionRadius;
    }

    // Original: sub_42e454 at 0x42e454
    // 1 while attacking (actionState 5..8) or when the last hit is no older than one base time interval,
    // else 0.
    isUnderAttack() {
      const intervalPtr = new CPtr();
      const nowPtr = new CPtr();
      const state = this.actionState;
      if (state === 5 || state === 6 || state === 7 || state === 8) {
        return 1;
      }
      const p_8 = intervalPtr.setValue(getBaseTimeInterval());
      const expireTime = addGameTime(this.lastHitTime.value, p_8.value);
      const p_4 = this.world.copyGameTimeTo(nowPtr);
      const now = p_4.getValue();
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
      const tableOff = Math.imul(this.unitType, 0x34);
      // the original keeps the upper 16 bits of type * 0x34
      return (tableOff & 0xffff0000) | UNIT_TYPES[this.unitType].canFireFromCar;
    }

    // Original: sub_42e511 at 0x42e511
    // Draw offset for the walk direction. outDx / outDy are refs written through .set. Returns the dy
    // quotient on every path.
    getDrawOffset(outDx: any, outDy: any, flag: number) {
      let value = Math.imul(this.stepCountdown, 0x14);
      let tmp = getAppTicksPerSecond();
      const offX = idiv32(value, tmp, 0x42e537);
      value = Math.imul(this.stepCountdown, 0xa);
      tmp = getAppTicksPerSecond();
      const offY = idiv32(value, tmp, 0x42e552);
      value = offY;
      const stateIdx = (this.actionState - 1) | 0;
      const tgt = ugt(stateIdx, 3) ? 0x42e5ee : DRAW_OFFSET_JUMP_TABLE[stateIdx];
      switch (tgt) {
        case 0x42e573:
          tmp = offX;
          outDx.set(tmp);
          outDy.set(offY);
          if (flag !== 0) break;
          if (tmp <= 0xa) break;
          outDx.set((outDx.get() + -0x14) | 0);
          outDy.set((outDy.get() + -0xa) | 0);
          break;
        case 0x42e590:
          tmp = offX;
          outDx.set(tmp);
          outDy.set((-offY) | 0);
          if (flag !== 0) break;
          if (tmp <= 0xa) break;
          outDx.set((outDx.get() + -0x14) | 0);
          outDy.set((outDy.get() + 0xa) | 0);
          break;
        case 0x42e5af:
          outDx.set((-offX) | 0);
          outDy.set((-offY) | 0);
          if (flag !== 0) break;
          if (offX <= 0xa) break;
          outDx.set((outDx.get() + 0x14) | 0);
          outDy.set((outDy.get() + 0xa) | 0);
          break;
        case 0x42e5d1:
          outDx.set((-offX) | 0);
          outDy.set(value);
          if (flag !== 0) break;
          if (offX <= 0xa) break;
          outDx.set((outDx.get() + 0x14) | 0);
          outDy.set((outDy.get() + -0xa) | 0);
          break;
        case 0x42e5ee:
          tmp = 0;
          outDx.set(tmp);
          outDy.set(tmp);
          break;
        default:
          throw new Error('sub_42e511: no block at 0x' + (tgt >>> 0).toString(16));
      }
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
      let value;
      let tmp;
      for (;;) {
        switch (L) {
          case 0x42e6a1:
            this.idleFidgetCount = 0;
            value = tileSet.getTileFrameCount(spriteId);
            if (value > this.animFrame) { L = 0x42e73c; continue; }
            L = 0x42e722; continue;
          case 0x42e6be: {
            value = 0;
            this.idleFidgetCount = (value << 16) >> 16;
            value = getAppTicksPerSecond();
            if (value <= this.animFrame) { L = 0x42e722; continue; }
            value = this.getFireInterval();
            if (int16(value) > this.fireAnimCounter) { L = 0x42e722; continue; }
            value = getAppTicksPerSecond();
            tmp = (this.animFrame + 1) | 0;
            if (value === tmp) {
              this.fireAnimCounter = 0;
            }
            const t = (this.animFrame + 1) | 0;
            tmp = getAppTicksPerSecond();
            this.animFrame = irem32(t, tmp, 0x42e708);
            L = 0x42e7bf; continue;
          }
          case 0x42e712:
            value = tileSet.getTileFrameCount(spriteId);
            tmp = this.animFrame;
            if (value > tmp) { L = 0x42e72e; continue; }
            L = 0x42e722; continue;
          case 0x42e722:
            this.animFrame = 0;
            L = 0x42e7bf; continue;
          case 0x42e72e:
            if (tmp <= 0) { L = 0x42e755; continue; }
            if (force === 0) { L = 0x42e7bf; continue; }
            L = 0x42e73c; continue;
          case 0x42e73c: {
            const t = (this.animFrame + 1) | 0;
            tmp = tileSet.getTileFrameCount(spriteId);
            this.animFrame = irem32(t, tmp, 0x42e74e);
            L = 0x42e7bf; continue;
          }
          case 0x42e755: {
            value = tickRandomCountdown();
            if ((value & 0xffff) === 0) { L = 0x42e7bf; continue; }
            this.idleFidgetCount = ((this.idleFidgetCount + 1) << 16) >> 16;
            this.animFrame = 1;
            value = this.world.getLocalPlayer();
            if (value !== this.owner) { L = 0x42e7bf; continue; }
            if (this.idleFidgetCount <= 0xf) { L = 0x42e7bf; continue; }
            value = 0;
            this.idleFidgetCount = (value << 16) >> 16;
            const unitKind = this.unitType;
            L = ugt(unitKind, 0xb) ? 0x42e7a2 : IDLE_VOICE_JUMP_TABLE[unitKind];
            continue;
          }
          // Idle voice: one of 5 sounds from a per-type base (value is 0 here).
          case 0x42e7a2:
            playGameSound((((readTickCount() | 0) % 5) + 0xc5) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e7c8:
            playGameSound((((readTickCount() | 0) % 5) + 0x80) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e7e7:
            playGameSound((((readTickCount() | 0) % 5) + 0x95) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e806:
            playGameSound((((readTickCount() | 0) % 5) + 0xa1) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e825:
            playGameSound((((readTickCount() | 0) % 5) + 0x60) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e844:
            playGameSound((((readTickCount() | 0) % 5) + 0x74) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e863:
            playGameSound((((readTickCount() | 0) % 5) + 0xb9) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e885:
            playGameSound((((readTickCount() | 0) % 5) + 0xad) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e8a7:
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
    // Draws the unit at (x_, y_) with its walk offset, plus the per-type extras. animate is never read.
    drawMobile(tileSet: CTileSet, x_: number, y_: number, animate: number) {
      let baseY = y_;
      let result = this.getAnimationKind();
      if ((result & 0xffff) === 3) {
        baseY = (baseY + -4) | 0;
      } else {
        baseY = (baseY + -8) | 0;
      }
      const offY = localRef(0);              // written by getDrawOffset on every path
      const offX = localRef(0);
      this.getDrawOffset(offX, offY, 0);
      result = this.isVisible();
      if (result === 0) {
        return result;
      }
      result = int16(this.getAnimationKind());
      let L;
      if (result === 1) {
        const unitKind = this.unitType;
        L = ugt(unitKind, 9) ? 0x42eaea : ATTACK_DRAW_JUMP_TABLE[unitKind];
      } else {
        L = 0x42eaa6;
      }
      let frame;
      for (;;) {
        switch (L) {
          case 0x42e947:
            if (this.animFrame > 9) {
              this.animFrame = 0;
            }
            result = getAppTicksPerSecond();
            frame = ATTACK_FRAMES_TYPE0[result][this.animFrame];
            L = 0x42eb06; continue;
          case 0x42e98b:
            if (this.animFrame > 9) {
              this.animFrame = 0;
            }
            result = getAppTicksPerSecond();
            frame = ATTACK_FRAMES_TYPE1[result][this.animFrame];
            L = 0x42eb06; continue;
          case 0x42e9cf:
            if (this.animFrame > 9) {
              this.animFrame = 0;
            }
            result = getAppTicksPerSecond();
            frame = ATTACK_FRAMES_TYPE2[result][this.animFrame];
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
            result = getAppTicksPerSecond();
            frame = ATTACK_FRAMES_TYPE9[result][this.animFrame];
            L = 0x42eb06; continue;
          case 0x42eaa6: {
            const state = this.actionState;
            if (state < 0xc) { L = 0x42eaea; continue; }
            if (state > 0x1b) { L = 0x42eaea; continue; }
            result = getAppTicksPerSecond();
            frame = DEATH_FRAMES[result][this.animFrame];
            L = 0x42eb06; continue;
          }
          case 0x42eaea:
            frame = this.animFrame;
            L = 0x42eb06; continue;
          case 0x42eb06: {
            // every draw block ends here
            const y = (baseY + offY.get()) | 0;
            const x = (x_ + offX.get()) | 0;
            const spr = this.getSpriteId();
            result = tileSet.drawSprite(int16(spr), x, y, frame);
            return result;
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
            const y = (baseY + offY.get()) | 0;
            const x = (x_ + offX.get()) | 0;
            const spr = this.getSpriteId();
            result = tileSet.drawSprite(int16(spr), x, y, frame);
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
      const nowPtr = new CPtr();
      const delayPtr = new CPtr();
      const laterPtr = new CPtr();
      const p_c = this.world.copyGameTimeTo(nowPtr);
      let res = p_c.getValue();
      let value = (Math.imul(getBaseTimeInterval(), 0x3c) + this.disguiseStartTime) | 0;
      if (res >= value) {
        res = 0;
      } else {
        const p_8 = delayPtr.setValue(Math.imul(getBaseTimeInterval(), 0x1e));
        const readyTime = addGameTime(this.lastShotTime.field_0x0, p_8.field_0x0);
        const p_4 = this.world.copyGameTimeTo(laterPtr);
        value = p_4.getValue();
        if (ult(readyTime, value)) {
          res = 1;
        } else {
          res = 0;
        }
      }
      res = ult(res, 1) ? 0 : 1;
      return res;
    }

    // Original: sub_42ec88 at 0x42ec88
    /** 1 while now < exposure time + 61, i.e. location revealed. */
    isExposed() {
      const nowPtr = new CPtr();
      const p_4 = this.world.copyGameTimeTo(nowPtr);
      const now = p_4.getValue();
      const deadline = (this.exposedTime + 0x3d) | 0;
      if (now < deadline) {
        return 1;
      }
      return 0;
    }

    // Original: sub_42ecc2 at 0x42ecc2
    // Returns time.
    /** Sets the exposure timestamp; 2000000 marks a permanent informant. */
    setExposedTime(time: any) {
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
    // Returns strncpy's result (the destination).
    /** Copies up to 100 chars into the display-name buffer. */
    setUnitName(name: any) {
      return strncpy(this.unitName, name, 0x64);
    }

    // Original: sub_42f9f0 at 0x42f9f0
    getKind() {
      return 5;
    }

    // Original: sub_42fa00 at 0x42fa00
    // Returns the unit's own char[100] name.
    getTypeName() {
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

    // Original: sub_42fa50 at 0x42fa50
    handlesHotkeys() {
      return 1;
    }

    // Original: sub_42fa60 at 0x42fa60
    /** Returns monthsServed, incremented every four game weeks by the timer handler. */
    getMonthsServed() {
      // UNVERIFIED: the original's upper 16 bits are garbage here; only the 16-bit value is returned.
      return this.monthsServed & 0xffff;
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
    setOrderTarget(target: CStaticObject | 0) {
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

    // Original: sub_42fb40 at 0x42fb40
    /** Returns the action/animation state: walk dirs, fire dirs, dying. */
    getActionState() {
      return this.actionState;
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
    initCharacter(world: CWorld, host: CRoad, type: number, player: CPlayer): any {
      const hitPtr = new CPtr();
      const hitOut = new CPtr();
      const shotPtr = new CPtr();
      const shotOut = new CPtr();
      this.initMobileObject(world, host);
      this.lastHitTime.clearValue();           // CPtr init
      this.lastShotTime.clearValue();           // CPtr init
      setClass(this, CCharacter);
      // command button labels from the string table
      G.data_4a1368 = G.data_4a0cc0.getString(0x1d, 0);
      G.data_4a136c = G.data_4a0cc0.getString(0x1d, 1);
      G.data_4a1370 = G.data_4a0cc0.getString(0x1d, 3);
      G.data_4a1374 = G.data_4a0cc0.getString(0x1d, 4);
      G.data_4a1378 = G.data_4a0cc0.getString(0x1d, 5);
      G.data_4a137c = G.data_4a0cc0.getString(0x1d, 6);
      G.data_4a1380 = G.data_4a0cc0.getString(0x1d, 7);
      G.data_4a1384 = 0x484588;                              // image address of ""
      G.data_4a1388 = G.data_4a0cc0.getString(0x1d, 8);
      G.data_4a138c = G.data_4a0cc0.getString(0x1d, 9);
      G.data_4a1390 = G.data_4a0cc0.getString(0x1d, 0xa);
      G.data_4a1394 = G.data_4a0cc0.getString(0x1d, 0xb);
      G.data_4a1398 = G.data_4a0cc0.getString(0x1d, 0xc);
      if (type !== 7) {
        const name = world.pickUniqueRandomName(1, player);
        CCharacter.prototype.setUnitName.call(this, name);
      } else {
        const name = G.data_4a0cc0.getString(0x1d, 0xd);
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
      const hitInit = hitPtr.setValue(-0xa).value;
      this.lastHitTime.setValueAndCopyTo(hitOut, hitInit);
      const shotInit = shotPtr.setValue(0).value;
      this.lastShotTime.setValueAndCopyTo(shotOut, shotInit);
      this.disguiseStartTime = (-Math.imul(getBaseTimeInterval(), 0x3c) - 1) | 0;
      this.exposedTime = -62;
      this.isActive = 1;
      this.shotEffectFrame = -1;
      this.aiControlDisabled = 0;
      return this;
    }

    vt1a0(...args: any[]): any { return (this as any).arrest(...args); }   // call sites not yet resolved

}

