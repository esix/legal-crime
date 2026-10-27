// A player of the game (base CGameObject): cash, income and expenses, bribe shares and totals and favour
// points per body (army/FBI/senate/police), scheduled economy events, relations to other players, the recruit
// menu and the favour-paid effects other players can trigger on it (FBI raid, investigation, rumour, ...).
// Original: vtable 0x488858, size 0x1d4.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16, setLo16, ugt, uint16, ult, urem32 } from "../runtime/mem.ts";
import { add, div, fromDouble, fromInt32, mul, sub, toDouble, toFloat32, x87Ge, x87Lt } from "../runtime/x87.ts";
import { clearGameHudButton, hideBannerText, playGameSound, postGameMessage, setGameHudButton, showBannerText } from "./app.ts";
import { getBusinessValueTier } from "./cityMap.ts";
import { CGameObject, CPtr, CRecruitCommand, randomBelow, setClass } from "./classes.ts";
import { cString, clock, crtFtol, crtLoadDouble, crtUint32ToDouble, crtVecCtor, format } from "./crt.ts";
import { BUSINESS_TYPES, FAVOUR_ACTIONS, FAVOUR_POINT_PRICE, INCOME_HEAT_CURVE, POLICE_RELIEF_CURVE, UNIT_TYPES } from "./gameData.ts";
import { addGameTime, getBaseTimeInterval, getMinutesPerDay, getMinutesPerWeek, isGameTimeEqual, readTickCount } from "./gameTime.ts";
import { HUD_SPRITE, RECRUIT_SLOT } from "./hudIds.ts";
import { BUSINESS_CATEGORY, DISTRICT_CLASS, FACTORY_ID, FAVOUR, ILLEGAL_KIND, KIND, LIST_OP, MESSAGE_KIND, RELATION, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { isUnsignedLess, lookupStepTable } from "./math.ts";
import { SOUND } from "./soundIds.ts";
import { formatNumberWithSpaces } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
// </imports>
import type { CBusinessBuilding, CCityBlock, CCommand, CHotelHQ, CMapObject, CTileSet, CWorld } from "./classes.ts";

// 100 (float32): bribe shares and market shares are percentages.
const PERCENT = 100;
// A negative cash balance is paid off at 1/DEBT_PAYMENT_DIVISOR per payment event (float32).
const DEBT_PAYMENT_DIVISOR = 10;
// Category income multipliers while a rumour / an investigation runs against the player (float32 0.7 / 0.85).
const RUMOUR_INCOME_FACTOR = 0.699999988079071;
const INVESTIGATION_INCOME_FACTOR = 0.8500000238418579;
// Income multiplier per category level 0..3 (float32 table at 0x485b7c).
const CATEGORY_LEVEL_INCOME_FACTOR = [1, 0.75, 0.5, 0.25];
// Income multiplier by number of buildings in a category, and by market share percent: {key, value} step tables
// (keys ascending, terminated by key -1; tables at 0x4881cc and 0x4881f4).
const BUILDING_COUNT_INCOME_STEPS = [{ key: 0, value: 1 }, { key: 3, value: 1 }, { key: 10, value: 1 }, { key: 20, value: 1 }, { key: -1, value: -1 }];
const MARKET_SHARE_INCOME_STEPS = [{ key: 0, value: 1 }, { key: 10, value: 1.1100000143051147 }, { key: 20, value: 1.149999976158142 }, { key: 30, value: 1.3300000429153442 }, { key: 40, value: 1.3700000047683716 }, { key: 50, value: 1.559999942779541 }, { key: 60, value: 1.6100000143051147 }, { key: 70, value: 1.6399999856948853 }, { key: 80, value: 1.850000023841858 }, { key: 90, value: 1.909999966621399 }, { key: 100, value: 2.25 }, { key: -1, value: -1 }];
// Game hours an FBI "talk to boss" raid lasts (startFbiRaid).
const FBI_RAID_HOURS = 0x1e;
// Game hours an FBI report keeps a revealed gangster exposed (FAVOUR.REVEAL_GANGSTER).
const GANGSTER_REVEAL_HOURS = 0x1e;
// A player may spend money down to a balance of -CREDIT_LIMIT (canAfford).
const CREDIT_LIMIT = 0x30d40;
// Market shares are computed against a category total of at least this much income.
const MIN_MARKET_TOTAL = 0x4c4b40;
// recruitBaseId until a recruit base is found: an id past the object table, for which getObjectById returns 0.
const NO_RECRUIT_BASE_ID = 0xea61;
// Recruit progress reported when no recruit command runs (float32).
const NO_RECRUIT_PROGRESS = -1;
// Bribe totals are cut to this fraction (double).
const BRIBE_CUT_FACTOR = 0.75;
// Message position of the bankruptcy message.
const BANKRUPTCY_MESSAGE_POS = 0;
// Message position "none" (read as int32 / as uint32 by different routines).
const NO_MESSAGE_POS = -1;
const NO_MESSAGE_POS_U32 = 0xffffffff;
// Timed favour effects, slots 0..7: the favour action (= event code) each slot fires and its interval in days.
const TIMED_EFFECT_ACTIONS = [            // action 12 has no effect
    FAVOUR.REVEAL_BUSINESS, FAVOUR.REPORT_FUNDS, FAVOUR.REPORT_INCOME, FAVOUR.REPORT_GANG_SIZE,
    FAVOUR.REPORT_MARKET_SHARE, 12, FAVOUR.REVEAL_GANGSTER, FAVOUR.REVEAL_HQ
];
const TIMED_EFFECT_DAYS = [28, 7, 7, 7, 7, 7, 7, 7];
// Jump tables of the original's switches (code addresses of the case blocks).
// Indexed by event code - REVEAL_BUSINESS (0..8).
const TIMED_EFFECT_JUMP_TABLE = [
    0x431652, 0x431744, 0x4317ec, 0x431894, 0x431989, 0x431c00, 0x431a73, 0x431c00, 0x431b80,
];
// Indexed by recruit menu slot 0..8.
const RECRUIT_SLOT_JUMP_TABLE = [
    0x432439, 0x432466, 0x432493, 0x4324c0, 0x4324ed, 0x43251a, 0x432544, 0x43256e, 0x432598,
];

/** One entry of a player's relation table: another player's id and the relation to them. */
export interface PlayerRelation {
    playerId: number;
    relation: number;
}

// Timer events of the player.
// Recompute the economy, every base interval.
const ECONOMY_EVENT = 0x64;
// Pay off a tenth of a negative balance, every tenth of a week.
const DEBT_PAYMENT_EVENT = 0x66;
// Run the timed favour effects (local player only), every day.
const TIMED_EFFECTS_EVENT = 0x67;

// vtable 0x488858
export class CPlayer extends CGameObject {
    declare world: CWorld;              // set by the constructor, never cleared
    declare cash: number;
    declare netIncome: number;
    declare grossIncome: number;
    declare salaryExpenses: number;
    declare playerName: string;
    declare alive: number;
    declare totalPropertyValue: number;
    declare bribeShares: Float32Array;  // per body, percent
    declare bribeTotals: Int32Array;
    declare favourPoints: Float32Array;
    declare playerIndex: number;
    declare recruitBaseId: number;
    declare categoryIncome: Int32Array;
    declare categoryBuildingCount: Int32Array;
    declare categoryMarketShare: Float32Array;
    declare categoryIncomeMultiplier: Float32Array;
    declare fbiRaidStartTime: number;
    declare investigationStartTime: number;
    declare rumourStartTime: number;
    declare episodePlayerId: number;
    declare relationTable: PlayerRelation[];
    declare timedEffectTimes: CPtr[];
    declare messageGroup: number;
    declare bribePanelEnabled: number;
    // The original compares the world's local player with this inline.
    /** True if this is the world's local player. */
    private isLocalPlayer(): boolean {
      return this.world.getLocalPlayer() === (this as CPlayer);
    }

    // Original: sub_430790 at 0x430790
    // Returns the adjusted amount.
    /** Add income to cash after diverting bribe shares into per-body bribe totals and favour points. */
    addIncome(amount: number) {
      let adjusted = amount | 0;
      const net = this.netIncome;
      if (net > 0) {
        const bribePool = crtFtol(mul(div(fromInt32(net), fromInt32(this.grossIncome)), fromInt32(adjusted)));
        let remaining = bribePool;
        let category = 1;                                      // the loop starts at category 1
        const poolF32 = toFloat32(fromInt32(bribePool));
        let leftover;
        do {
          const i = int16(category);
          this.bribeTotals[i] = crtFtol(add(div(mul(fromDouble(this.bribeShares[i]), fromDouble(poolF32)),
            fromDouble(PERCENT)), fromInt32(this.bribeTotals[i])));
          this.favourPoints[i] = toFloat32(add(div(div(mul(fromDouble(this.bribeShares[i]), fromDouble(poolF32)),
            fromDouble(PERCENT)), fromInt32(FAVOUR_POINT_PRICE[i])), fromDouble(this.favourPoints[i])));
          leftover = crtFtol(sub(fromInt32(remaining), div(mul(fromDouble(this.bribeShares[i]), fromDouble(poolF32)),
            fromDouble(PERCENT))));
          remaining = leftover;
          category = (category + 1) & 0xffff;
        } while (category < 5);
        adjusted = (adjusted - bribePool) | 0;
        adjusted = (adjusted + leftover) | 0;
      }
      this.cash = (this.cash + adjusted) | 0;
      return adjusted;
    }

    // Original: sub_430860 at 0x430860
    // Returns old cash - new cash.
    /** Deduct money from cash; triggers bankruptcy elimination when unaffordable; returns amount spent. */
    spendMoney(amount: number) {
      const oldCash = this.cash;
      const msgPos = BANKRUPTCY_MESSAGE_POS;
      let doSub;
      if (this.canAfford(amount) !== 0) {
        doSub = 1;
      } else if (this.isAlive() === 0) {
        doSub = 0;
      } else if (this.netIncome >= 0) {
        doSub = 1;
      } else if (this.hasGangsters() !== 0) {
        doSub = 1;
      } else {
        if (this.isLocalPlayer()) {
          playGameSound(SOUND.OUT_OF_FUNDS, 0);
          const msg = G.stringTable.getString(TEXT_GROUP.PLAYER, 0);   // "You're out of funds."
          postGameMessage(MESSAGE_KIND.WARNING, msgPos, msg);
        }
        this.world.eliminatePlayerWithMessage(this);
        doSub = 0;
      }
      if (doSub) {
        this.cash = (this.cash - amount) | 0;
      }
      return (oldCash - this.cash) | 0;
    }

    // Original: sub_4308f0 at 0x4308f0
    /** True if the player owns any unit that is not a money collector. */
    hasGangsters() {
      const list = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
      let unit = list.seek(LIST_OP.FIRST, 0);
      if (unit === 0) {
        return 0;
      }
      do {
        if (unit.getOwner() === this) {
          if (unit.getUnitType() !== UNIT_TYPE.COLLECTOR) {
            return 1;
          }
        }
        unit = list.seek(LIST_OP.NEXT, 0);
      } while (unit !== 0);
      return 0;
    }

    // Original: sub_430951 at 0x430951
    /** True if cash minus amount stays at or above -CREDIT_LIMIT. */
    canAfford(amount: number) {
      let balance = (this.cash - amount) | 0;
      if (balance >= 0) {
        return 1;
      }
      balance = (balance + CREDIT_LIMIT) | 0;
      if (balance < 0) {
        return 0;
      }
      return 1;
    }

    // Original: sub_430980 at 0x430980
    // Schedules ECONOMY_EVENT, DEBT_PAYMENT_EVENT and TIMED_EFFECTS_EVENT.
    onAddedToWorld() {
      this.world.addToCategoryList(this, WORLD_LIST.PLAYERS);
      const time1 = this.world.getGameTimeValue();
      const due1 = ((time1 + 1) | 0) >>> 0;
      this.world.scheduleEvent(this, ECONOMY_EVENT, due1);
      const time2 = this.world.getGameTimeValue();
      const due2 = ((time2 + 1) | 0) >>> 0;
      this.world.scheduleEvent(this, DEBT_PAYMENT_EVENT, due2);
      const now = this.world.getGameTimeValue();
      const tick = readTickCount();
      const weekMinutes = getMinutesPerWeek();
      const jitter = urem32(tick, weekMinutes, 0x430a1b);
      const dueTime = (now + jitter) | 0;
      const due3 = dueTime >>> 0;
      return this.world.scheduleEvent(this, TIMED_EFFECTS_EVENT, due3);
    }

    // Original: sub_430a40 at 0x430a40
    onRemovedFromWorld() {
      this.alive = 0;
      return this;
    }

    // Original: sub_430a58 at 0x430a58
    // Scheduled-event handler (event code read as a 16-bit value). Returns 1.
    onTimerEvent(eventCode: number) {
      const code = uint16(eventCode);
      if (code === DEBT_PAYMENT_EVENT) {
        let debt = this.cash;
        if (debt < 0) {
          debt = (-debt) | 0;
          const payment = crtFtol(div(fromInt32(debt), fromDouble(DEBT_PAYMENT_DIVISOR)));
          this.spendMoney(payment);
        }
        const minutesPerWeek = getMinutesPerWeek();
        const q = ((minutesPerWeek >>> 0) / 0xa) >>> 0;
        const interval = q >>> 0;
        const now = this.world.getGameTimeValue();
        const due = addGameTime(now, interval);
        const dueRef = due >>> 0;
        this.world.scheduleEvent(this, DEBT_PAYMENT_EVENT, dueRef);
        return 1;
      }
      if (code === ECONOMY_EVENT) {
        this.recomputeEconomy();
        if (this.isLocalPlayer()) {
          if (this.isFbiRaidActive() !== 0) {
            showBannerText(G.stringTable.getString(TEXT_GROUP.PLAYER, 2));   // "FBI \"visits\" you ..."
          } else {
            hideBannerText();
          }
        }
        const baseInterval = getBaseTimeInterval();
        const interval = baseInterval >>> 0;
        const now2 = this.world.getGameTimeValue();
        const due2 = addGameTime(now2, interval);
        const dueRef2 = due2 >>> 0;
        this.world.scheduleEvent(this, ECONOMY_EVENT, dueRef2);
        return 1;
      }
      if (code === TIMED_EFFECTS_EVENT) {
        if (this.isLocalPlayer()) {
          this.runTimedFavourEffects();                          // timed tech events
          const minutesPerDay = getMinutesPerDay();
          const interval = minutesPerDay >>> 0;
          const now3 = this.world.getGameTimeValue();
          const due3 = addGameTime(now3, interval);
          const dueRef3 = due3 >>> 0;
          this.world.scheduleEvent(this, TIMED_EFFECTS_EVENT, dueRef3);
        }
      }
      return 1;
    }

    // Original: sub_430bd7 at 0x430bd7
    /** Return net income computed by the last economy recompute. */
    getNetIncome() {
      return this.netIncome;
    }

    // Original: sub_430c30 at 0x430c30
    // Returns the last category level read (sign-extended).
    /** Recompute income, salaries, net cash flow, per-category income, market share and multipliers. */
    recomputeEconomy() {
      let net = 0;
      let idx = 0;
      do {
        this.categoryIncome[int16(idx)] = 0;
        this.categoryBuildingCount[int16(idx)] = 0;
        idx = (idx + 1) & 0xffff;
      } while (idx < 5);
      this.salaryExpenses = 0;
      this.grossIncome = 0;
      const characters = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
      let character = characters.seek(LIST_OP.FIRST, 0);
      if (character !== 0) {
        do {
          if (character.getOwner() === this) {
            net = (net - character.getSalary()) | 0;
            this.salaryExpenses = (this.salaryExpenses + character.getSalary()) | 0;
          }
          character = characters.seek(LIST_OP.NEXT, 0);
        } while (character !== 0);
      }
      this.totalPropertyValue = 0;
      const buildings = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
      let building = buildings.seek(LIST_OP.FIRST, 0);
      if (building !== 0) {
        do {
          if (building.getOwner() === this && building.getKind() === KIND.BUSINESS) {
            const business = building as CBusinessBuilding;
            if (business.getCollectorStatus() !== 0) {
              const block = business.getParentBlock() as CCityBlock;
              if (block.isBlockTimerExpired() !== 0) {
                if (business.getCurrentCommand() === 0) {
                  net = (net + business.computeIncome()) | 0;
                  this.grossIncome = (this.grossIncome + business.computeIncome()) | 0;
                  const baseIncome = business.computeIncomeWithoutOwnerBonus();
                  const cat = business.getIllegalKind();
                  // UNVERIFIED: the index comes from getIllegalKind(); no range check in the original
                  this.categoryIncome[cat] = (this.categoryIncome[cat] + baseIncome) | 0;
                  const kind = business.getIllegalKind();
                  this.categoryBuildingCount[kind] = (this.categoryBuildingCount[kind] + 1) | 0;
                }
              }
            }
            this.totalPropertyValue = (this.totalPropertyValue + business.getPropertyValue()) | 0;
          }
          building = buildings.seek(LIST_OP.NEXT, 0);
        } while (building !== 0);
      }
      const curCash = this.cash;
      if (curCash < 0) {
        net = (net + crtFtol(fromInt32(curCash))) | 0;
        // salaryExpenses - cash
        this.salaryExpenses = crtFtol(sub(fromInt32(this.salaryExpenses), fromInt32(curCash)));
      }
      this.netIncome = net;
      const totals = new Int32Array(5);                   // local int32[5]
      idx = 0;
      do {
        totals[int16(idx)] = 0;
        idx = (idx + 1) & 0xffff;
      } while (idx < 5);
      const players = this.world.getCategoryList(WORLD_LIST.PLAYERS);
      let player = players.seek(LIST_OP.FIRST, 0);
      if (player !== 0) {
        do {
          idx = 0;
          do {
            const cat = int16(idx);
            totals[cat] = (totals[cat] + player.getCategoryIncome(cat)) | 0;
            idx = (idx + 1) & 0xffff;
          } while (idx < 5);
          player = players.seek(LIST_OP.NEXT, 0);
        } while (player !== 0);
      }
      idx = 0;
      do {
        const i = int16(idx);
        if (totals[i] < MIN_MARKET_TOTAL) {
          totals[i] = MIN_MARKET_TOTAL;
        }
        const total = totals[i];
        if (total !== 0) {
          this.categoryMarketShare[i] = toFloat32(div(fromInt32(this.categoryIncome[i]), fromInt32(total)));
        } else {
          this.categoryMarketShare[int16(idx)] = toFloat32(fromInt32(0));
        }
        const countFactor = lookupStepTable(BUILDING_COUNT_INCOME_STEPS, this.categoryBuildingCount[i]);
        const sharePct = crtFtol(mul(fromDouble(this.categoryMarketShare[i]), fromDouble(PERCENT)));
        // countFactor is kept at full x87 precision
        const shareFactor = lookupStepTable(MARKET_SHARE_INCOME_STEPS, sharePct);
        this.categoryIncomeMultiplier[i] = toFloat32(mul(shareFactor, countFactor));
        idx = (idx + 1) & 0xffff;
      } while (idx < 5);
      this.categoryIncomeMultiplier[ILLEGAL_KIND.LEGAL] = toFloat32(fromInt32(1));
      this.categoryIncomeMultiplier[ILLEGAL_KIND.TROUBLESHOOTING] = toFloat32(fromInt32(1));
      idx = 1;
      let level = 0;
      do {
        if (this.isRumourActive() !== 0) {
          this.categoryIncomeMultiplier[int16(idx)] = toFloat32(mul(fromDouble(RUMOUR_INCOME_FACTOR), fromDouble(this.categoryIncomeMultiplier[int16(idx)])));
        }
        if (this.isInvestigationActive() !== 0) {
          this.categoryIncomeMultiplier[int16(idx)] = toFloat32(mul(fromDouble(INVESTIGATION_INCOME_FACTOR), fromDouble(this.categoryIncomeMultiplier[int16(idx)])));
        }
        const catIdx = int16(idx);
        level = int16(this.world.getCategoryLevel(catIdx));
        this.categoryIncomeMultiplier[catIdx] = toFloat32(mul(fromDouble(CATEGORY_LEVEL_INCOME_FACTOR[level]), fromDouble(this.categoryIncomeMultiplier[catIdx])));
        idx = (idx + 1) & 0xffff;
      } while (idx < 5);
      return level;
    }

    // Original: sub_430fc6 at 0x430fc6
    // Two piecewise-linear lookups: INCOME_HEAT_CURVE on grossIncome, POLICE_RELIEF_CURVE on bribeTotals[4]. Both
    // results are float32; tierBase is the last table base value (which the original returns, storing the other two
    // through pointers). No caller.
    /** Piecewise-linear lookups: heat from gross income and relief from police bribes total. */
    getHeatFactors(): { incomeHeat: number; policeRelief: number; tierBase: number } {
      let tier = 0;
      let key = this.grossIncome;
      if (key > INCOME_HEAT_CURVE[1].key) {
        do {
          tier = int16(tier + 1);
          key = INCOME_HEAT_CURVE[tier + 1].key;
        } while (key < this.grossIncome);
      }
      let tierBase = INCOME_HEAT_CURVE[tier].key;
      let diff = (this.grossIncome - tierBase) | 0;
      let value = mul(fromDouble(INCOME_HEAT_CURVE[tier + 1].value), fromInt32(diff));
      diff = (INCOME_HEAT_CURVE[tier + 1].key - tierBase) | 0;
      value = div(value, fromInt32(diff));
      value = add(value, fromDouble(INCOME_HEAT_CURVE[tier].value));
      const incomeHeat = toFloat32(value);
      tier = 0;
      key = this.bribeTotals[4];
      if (key > POLICE_RELIEF_CURVE[1].key) {
        do {
          tier = int16(tier + 1);
          key = POLICE_RELIEF_CURVE[tier + 1].key;
        } while (key < this.bribeTotals[4]);
      }
      tierBase = POLICE_RELIEF_CURVE[tier].key;
      diff = (this.bribeTotals[4] - tierBase) | 0;
      value = mul(fromDouble(POLICE_RELIEF_CURVE[tier + 1].value), fromInt32(diff));
      diff = (POLICE_RELIEF_CURVE[tier + 1].key - tierBase) | 0;
      value = div(value, fromInt32(diff));
      value = add(value, fromDouble(POLICE_RELIEF_CURVE[tier].value));
      const policeRelief = toFloat32(value);
      return { incomeHeat, policeRelief, tierBase };
    }

    // Original: sub_4310a0 at 0x4310a0
    /** True if bribe total and favour points for the action's body meet FAVOUR_ACTIONS[actionId]. */
    hasFavoursFor(actionId: number) {
      const minTotal = FAVOUR_ACTIONS[actionId].minTotal;
      const category = FAVOUR_ACTIONS[actionId].category;
      // UNVERIFIED: no range check in the original. Rows 0..0x35 of FAVOUR_ACTIONS all hold category 1..4, inside the
      // 5-element arrays; only an actionId > 0x35 (the bytes after the table are other data) would index past
      // bribeTotals / favourPoints.
      let result;
      if (minTotal > this.bribeTotals[category]) {
        result = 0;
      } else if (x87Ge(fromDouble(this.favourPoints[category]), fromDouble(FAVOUR_ACTIONS[actionId].points))) {
        result = 1;
      } else {
        result = 0;
      }
      return result;
    }

    // Original: sub_4310f6 at 0x4310f6
    /** If requirements met, subtract the action's favour-point cost and return 1; else 0. */
    spendFavoursFor(actionId: number) {
      if (this.hasFavoursFor(actionId) !== 0) {
        const cost = fromDouble(FAVOUR_ACTIONS[actionId].points);
        const catIdx = FAVOUR_ACTIONS[actionId].category;
        // UNVERIFIED: no range check in the original. Rows 0..0x35 of FAVOUR_ACTIONS all hold category
        // 1..4 (inside the 5-element favourPoints); only an actionId > 0x35 would index past it.
        this.favourPoints[catIdx] = toFloat32(sub(fromDouble(this.favourPoints[catIdx]), cost));
        return 1;
      }
      return 0;
    }

    // Original: sub_431142 at 0x431142
    // relationTable: 16 entries {int16 id, int32 value}, keyed by the other player's object id.
    // Returns the other player's id (a stale value on the NULL path in the original).
    /** Store the relation value toward another player in the 16-entry table. */
    setRelation(otherPlayer: CPlayer | 0, relation: number) {
      let idx = 0;
      if (otherPlayer === 0) {
        return; // the original returns a stale value here
      }
      const otherId = otherPlayer.getObjectId();
      if (uint16(this.relationTable[0].playerId) !== 0) {
        for (;;) {
          if (uint16(this.relationTable[int16(idx)].playerId) === uint16(otherId)) {
            this.relationTable[int16(idx)].relation = relation | 0;
            return otherId;
          }
          idx = (idx + 1) & 0xffff;
          // UNVERIFIED: the original reads past the end of relationTable here when idx == 0x10: the low word of
          // timedEffectTimes[0], which follows it. Both outcomes of that compare lead to the same place, so only
          // the read itself is modelled.
          const w = (idx === 0x10) ? uint16(this.timedEffectTimes[0].value) : uint16(this.relationTable[int16(idx)].playerId);
          if (w === 0) break;
          if (!(idx < 0x10)) break;
        }
      }
      if (idx < 0x10) {
        this.relationTable[int16(idx)].playerId = int16(otherId);
        this.relationTable[int16(idx)].relation = relation | 0;
      }
      return otherId;
    }

    // Original: sub_4311c3 at 0x4311c3
    // Returns 3 for NULL, 0 for self, the stored value if present, 1 if absent.
    /** Return relation toward another player: 3 for none, 0 for self, stored or 1. */
    getRelation(otherPlayer: CPlayer | 0) {
      let idx = 0;
      if (otherPlayer === 0) {
        return RELATION.NO_OWNER;
      }
      if (otherPlayer === this) {
        return RELATION.SELF;
      }
      const otherId = otherPlayer.getObjectId();
      if (uint16(this.relationTable[0].playerId) === 0) {
        return RELATION.ENEMY;
      }
      for (;;) {
        if (uint16(this.relationTable[int16(idx)].playerId) === uint16(otherId)) {
          return this.relationTable[int16(idx)].relation;
        }
        idx = (idx + 1) & 0xffff;
        // UNVERIFIED: the original reads past the end of relationTable here when idx == 0x10: the low word of
        // timedEffectTimes[0], which follows it. Both outcomes of that compare return 1, so only the read itself
        // is modelled.
        const w = (idx === 0x10) ? uint16(this.timedEffectTimes[0].value) : uint16(this.relationTable[int16(idx)].playerId);
        if (w === 0) {
          return RELATION.ENEMY;
        }
        if (!(idx < 0x10)) {
          return RELATION.ENEMY;
        }
      }
    }

    // Original: sub_431244 at 0x431244
    /** True if the player's favours allow opening this business type at its wealth level. */
    canOpenBusiness(businessType: number) {
      const districtClass = BUSINESS_TYPES[businessType].districtClass;
      let allowed;
      decide: {
        if (districtClass === DISTRICT_CLASS.SLUM) {
          if (getBusinessValueTier(businessType) === 0) { allowed = 1; break decide; }
        }
        if (districtClass === DISTRICT_CLASS.SLUM && getBusinessValueTier(businessType) === 1 && this.hasFavoursFor(FAVOUR.PERMIT_SLUM_TIER1) !== 0) { allowed = 1; break decide; }
        if (districtClass === DISTRICT_CLASS.SLUM && getBusinessValueTier(businessType) === 2 && this.hasFavoursFor(FAVOUR.PERMIT_SLUM_TIER2) !== 0) { allowed = 1; break decide; }
        if (districtClass === DISTRICT_CLASS.MIDDLE_CLASS && getBusinessValueTier(businessType) === 0 && this.hasFavoursFor(FAVOUR.PERMIT_MIDDLE_TIER0) !== 0) { allowed = 1; break decide; }
        if (districtClass === DISTRICT_CLASS.MIDDLE_CLASS && getBusinessValueTier(businessType) === 1 && this.hasFavoursFor(FAVOUR.PERMIT_MIDDLE_TIER1) !== 0) { allowed = 1; break decide; }
        if (districtClass === DISTRICT_CLASS.MIDDLE_CLASS && getBusinessValueTier(businessType) === 2 && this.hasFavoursFor(FAVOUR.PERMIT_MIDDLE_TIER2) !== 0) { allowed = 1; break decide; }
        if (districtClass === DISTRICT_CLASS.CENTER && getBusinessValueTier(businessType) === 0 && this.hasFavoursFor(FAVOUR.PERMIT_CENTER_TIER0) !== 0) { allowed = 1; break decide; }
        if (districtClass === DISTRICT_CLASS.CENTER && getBusinessValueTier(businessType) === 1 && this.hasFavoursFor(FAVOUR.PERMIT_CENTER_TIER1) !== 0) { allowed = 1; break decide; }
        if (districtClass === DISTRICT_CLASS.CENTER && getBusinessValueTier(businessType) === 2 && this.hasFavoursFor(FAVOUR.PERMIT_CENTER_TIER2) !== 0) { allowed = 1; break decide; }
        if (BUSINESS_TYPES[businessType].illegalKind === ILLEGAL_KIND.SUPPORT) { allowed = 1; break decide; }
        allowed = 0;
      }
      return allowed;
    }

    // Original: sub_4313c6 at 0x4313c6
    // Only slum tier 0 needs no favour (0). The favours are the PERMIT_* actions: police favours, except
    // PERMIT_CENTER_TIER2, a politician favour.
    /** Return the favour points that the permit for a business type costs (its district and value tier). */
    getPermitFavourCost(businessType: number) {
      if (BUSINESS_TYPES[businessType].districtClass === DISTRICT_CLASS.SLUM && getBusinessValueTier(businessType) === 1) {
        return crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.PERMIT_SLUM_TIER1].points));
      }
      if (BUSINESS_TYPES[businessType].districtClass === DISTRICT_CLASS.SLUM && getBusinessValueTier(businessType) === 2) {
        return crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.PERMIT_SLUM_TIER2].points));
      }
      if (BUSINESS_TYPES[businessType].districtClass === DISTRICT_CLASS.MIDDLE_CLASS && getBusinessValueTier(businessType) === 0) {
        return crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.PERMIT_MIDDLE_TIER0].points));
      }
      if (BUSINESS_TYPES[businessType].districtClass === DISTRICT_CLASS.MIDDLE_CLASS && getBusinessValueTier(businessType) === 1) {
        return crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.PERMIT_MIDDLE_TIER1].points));
      }
      if (BUSINESS_TYPES[businessType].districtClass === DISTRICT_CLASS.MIDDLE_CLASS && getBusinessValueTier(businessType) === 2) {
        return crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.PERMIT_MIDDLE_TIER2].points));
      }
      if (BUSINESS_TYPES[businessType].districtClass === DISTRICT_CLASS.CENTER && getBusinessValueTier(businessType) === 0) {
        return crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.PERMIT_CENTER_TIER0].points));
      }
      if (BUSINESS_TYPES[businessType].districtClass === DISTRICT_CLASS.CENTER && getBusinessValueTier(businessType) === 1) {
        return crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.PERMIT_CENTER_TIER1].points));
      }
      if (BUSINESS_TYPES[businessType].districtClass === DISTRICT_CLASS.CENTER && getBusinessValueTier(businessType) === 2) {
        return crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.PERMIT_CENTER_TIER2].points));
      }
      return 0;
    }

    // Original: sub_431542
    // Slot i fires event code TIMED_EFFECT_ACTIONS[i] every TIMED_EFFECT_DAYS[i] days, if the player has the favours
    // for it. The case bodies of the original's jump table (indexed by code - REVEAL_BUSINESS) are ported inline.
    /** Fire periodic favour-unlocked effects (intel reports, conversions) whose intervals have elapsed. */
    runTimedFavourEffects() {
      // char[0x100] stack buffers
      // UNVERIFIED: the original can overflow these 0x100-byte buffers (unbounded sprintf with names).
      let message7 = "";
      let message8 = "";
      let message9 = "";
      let message10 = "";
      let message11 = "";
      let message13 = "";
      // int16 loop counter
      let slot = 7;
      do {
        const slotIdx = slot;
        if (this.hasFavoursFor(TIMED_EFFECT_ACTIONS[slotIdx]) !== 0) {
          let fire;
          const never = (-1) >>> 0;
          const lastTime = this.timedEffectTimes[slotIdx];
          if (isGameTimeEqual(lastTime.value, never) !== 0) {
            fire = true;
          } else {
            const now = this.world.getGameTimeValue();
            const delay = Math.imul(getMinutesPerDay(), TIMED_EFFECT_DAYS[slotIdx]) >>> 0;  // low dword of the unsigned product
            const due = addGameTime(lastTime.value, delay) >>> 0;
            fire = isUnsignedLess(due, now) !== 0;
          }
          if (fire) {
            const nowVal = this.world.getGameTimeValue();
            this.timedEffectTimes[slotIdx].setValue(nowVal);
            const caseIdx = (TIMED_EFFECT_ACTIONS[slotIdx] - FAVOUR.REVEAL_BUSINESS) | 0;
            if (ugt(caseIdx, 8)) {
              return;                       // the original returns a stale value here
            }
            // read-only jump table indexed by code - REVEAL_BUSINESS
            switch (TIMED_EFFECT_JUMP_TABLE[caseIdx]) {
              case 0x431652: {
                // ---- code 7: update the relation of an illegal business of a random rival and report it ----
                const players = this.world.getCategoryList(WORLD_LIST.PLAYERS);
                if (uint16(players.items.getCount()) === 1) {
                  return;                   // the original returns a stale value here
                }
                let count = 0;
                let rival: CPlayer | 0 = 0;
                const rnd = ((clock() | 0) % 0x14 + 0x14) | 0;
                const skipCount = int16(rnd);
                if (skipCount > 0) {
                  do {
                    if (rival === 0) {
                      rival = players.seek(LIST_OP.FIRST, 0);
                    } else {
                      rival = players.seek(LIST_OP.NEXT, 0);
                    }
                    if (rival !== 0 && rival !== this) {
                      count = int16(count + 1);
                    }
                  } while (count < skipCount);
                }
                const buildings = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
                let item = buildings.seek(LIST_OP.FIRST, 0);
                if (item === 0) {
                  return;                   // the original returns a stale value here
                }
                for (;;) {
                  if (item.getKind() === KIND.BUSINESS && (item as CBusinessBuilding).getIllegalKind() !== ILLEGAL_KIND.LEGAL && item.getOwner() === rival) {
                    const o = item.getOwner() as CPlayer;     // the rival, never 0 here
                    if (o.isAlive() !== 0 && item.getRelation() !== RELATION.ENEMY) {
                      if (this.getRelation(item.getOwner()) === RELATION.ENEMY) {
                        playGameSound(SOUND.FBI_INFORMS, 0);
                        item.updateRelation();
                        const owner = item.getOwner() as CPlayer;
                        const name = owner.getName();
                        const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 9);   // "%s has a business at ..."
                        message7 = format(fmt, name);
                        const pos = item.getPosition();
                        // the extra arguments are stale stack slots left by sprintf and playGameSound; postGameMessage
                        // reads only the first three
                        postGameMessage(MESSAGE_KIND.INFO, pos, message7, message7, fmt, name, SOUND.FBI_INFORMS, 0);
                        return;             // the original returns a stale value here
                      }
                    }
                  }
                  item = buildings.seek(LIST_OP.NEXT, 0);
                  if (item === 0) {
                    return;                 // the original returns a stale value here
                  }
                }
              }
              case 0x431744: {
                // ---- code 8: report every rival's cash ----
                const players = this.world.getCategoryList(WORLD_LIST.PLAYERS);
                let item = players.seek(LIST_OP.FIRST, 0);
                playGameSound(SOUND.FBI_INFORMS, 0);
                if (item === 0) {
                  return;                   // the original returns a stale value here
                }
                for (;;) {
                  if (item !== this && item.isAlive() !== 0) {
                    // read-only dword 0xffffffff
                    const noPos8 = NO_MESSAGE_POS;
                    const numStr = formatNumberWithSpaces(item.getCash());
                    const name = item.getName();
                    const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0xa);   // "%s's funds are %s"
                    message8 = format(fmt, name, numStr);
                    // the extra arguments are stale stack slots left by sprintf; postGameMessage reads only the first three
                    postGameMessage(MESSAGE_KIND.INFO, noPos8, message8, message8, fmt, name, numStr);
                  }
                  item = players.seek(LIST_OP.NEXT, 0);
                  if (item === 0) {
                    return;                 // the original returns a stale value here
                  }
                }
              }
              case 0x4317ec: {
                // ---- code 9: report every rival's net income ----
                const players = this.world.getCategoryList(WORLD_LIST.PLAYERS);
                let item = players.seek(LIST_OP.FIRST, 0);
                playGameSound(SOUND.FBI_INFORMS, 0);
                if (item === 0) {
                  return;                   // the original returns a stale value here
                }
                for (;;) {
                  if (item !== this && item.isAlive() !== 0) {
                    // read-only dword 0xffffffff
                    const noPos9 = NO_MESSAGE_POS;
                    const numStr = formatNumberWithSpaces(item.getNetIncome());
                    const name = item.getName();
                    const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0xb);   // "%s's income is %s"
                    message9 = format(fmt, name, numStr);
                    // the extra arguments are stale stack slots left by sprintf; postGameMessage reads only the first three
                    postGameMessage(MESSAGE_KIND.INFO, noPos9, message9, message9, fmt, name, numStr);
                  }
                  item = players.seek(LIST_OP.NEXT, 0);
                  if (item === 0) {
                    return;                 // the original returns a stale value here
                  }
                }
              }
              case 0x431894: {
                // ---- code 10: report every rival's gang size ----
                const playerList = this.world.getCategoryList(WORLD_LIST.PLAYERS);
                let rival = playerList.seek(LIST_OP.FIRST, 0);
                playGameSound(SOUND.FBI_INFORMS, 0);
                if (rival === 0) {
                  return;                   // the original returns a stale value here
                }
                for (;;) {
                  const player = rival;
                  if (player !== this && player.isAlive() !== 0) {
                    let gangSize = 0;
                    const units = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
                    let item = units.seek(LIST_OP.FIRST, 0);
                    if (item !== 0) {
                      do {
                        if (item.isAlive() !== 0 && item.getUnitType() !== UNIT_TYPE.COLLECTOR &&
                            item.getOwner() === rival) {
                          gangSize = int16(gangSize + 1);
                        }
                        item = units.seek(LIST_OP.NEXT, 0);
                      } while (item !== 0);
                    }
                    // read-only dword 0xffffffff
                    const noPos10 = NO_MESSAGE_POS;
                    const gangCount = gangSize;
                    const name = rival.getName();
                    const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0xc);   // "%s has %d gangsters."
                    message10 = format(fmt, name, gangCount);
                    // the extra arguments are stale stack slots left by sprintf; postGameMessage reads only the first three
                    postGameMessage(MESSAGE_KIND.INFO, noPos10, message10, message10, fmt, name, gangCount);
                  }
                  rival = playerList.seek(LIST_OP.NEXT, 0);
                  if (rival === 0) {
                    return;                 // the original returns a stale value here
                  }
                }
              }
              case 0x431989: {
                // ---- code 11: report every rival's market share in a random category ----
                const players = this.world.getCategoryList(WORLD_LIST.PLAYERS);
                let item = players.seek(LIST_OP.FIRST, 0);
                playGameSound(SOUND.FBI_INFORMS, 0);
                const category = ((clock() | 0) % 4 + 1) | 0;
                if (item === 0) {
                  return;                   // the original returns a stale value here
                }
                const catNameIdx = int16(category);
                for (;;) {
                  if (item !== this && item.isAlive() !== 0) {
                    // read-only dword 0xffffffff
                    const noPos11 = NO_MESSAGE_POS;
                    const p = item.getMarketShare(category);
                    const dbl = toDouble(mul(fromDouble(p), fromDouble(PERCENT)));
                    const name = item.getName();
                    const str = G.businessCategoryNames[catNameIdx];
                    const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0xd);   // "%s's market share in %s is ..."
                    message11 = format(fmt, str, name, dbl);
                    // the extra arguments are stale stack slots left by sprintf (the double is one argument);
                    // postGameMessage reads only the first three
                    postGameMessage(MESSAGE_KIND.INFO, noPos11, message11, message11, fmt, str, name, dbl);
                  }
                  item = players.seek(LIST_OP.NEXT, 0);
                  if (item === 0) {
                    return;                 // the original returns a stale value here
                  }
                }
              }
              case 0x431a73: {
                // ---- code 13: expose a gangster of a random rival ----
                const players = this.world.getCategoryList(WORLD_LIST.PLAYERS);
                if (uint16(players.items.getCount()) === 1) {
                  return;                   // the original returns a stale value here
                }
                let count13 = 0;
                let rival: CPlayer | 0 = 0;
                const rnd = ((clock() | 0) % 0x14 + 0x14) | 0;
                const skip13 = int16(rnd);
                if (skip13 > 0) {
                  do {
                    if (rival === 0) {
                      rival = players.seek(LIST_OP.FIRST, 0);
                    } else {
                      rival = players.seek(LIST_OP.NEXT, 0);
                    }
                    if (rival !== 0 && rival !== this) {
                      count13 = int16(count13 + 1);
                    }
                  } while (count13 < skip13);
                }
                const units = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
                let item = units.seek(LIST_OP.FIRST, 0);
                if (item === 0) {
                  return;                   // the original returns a stale value here
                }
                for (;;) {
                  if (item.getKind() === KIND.CHARACTER && item.getUnitType() !== UNIT_TYPE.COLLECTOR && item.isAlive() !== 0 &&
                      (item.getHostObject() as CMapObject | 0) !== 0 && item.getOwner() === rival) {
                    const o = item.getOwner() as CPlayer;     // the rival, never 0 here
                    if (o.isAlive() !== 0 && item.getRelation() !== RELATION.ENEMY) {
                      if (this.getRelation(item.getOwner()) === RELATION.ENEMY) {
                        playGameSound(SOUND.FBI_INFORMS, 0);
                        const delayMin = Math.imul(getBaseTimeInterval(), GANGSTER_REVEAL_HOURS);
                        const delayVal = delayMin >>> 0;
                        const nowVal13 = this.world.getGameTimeValue();
                        const exposeUntil = addGameTime(nowVal13, delayVal);
                        item.setExposedTime(exposeUntil);
                        const unitOwner = item.getOwner() as CPlayer;
                        const name = unitOwner.getName();
                        const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0xe);   // "%s has a gangster at ..."
                        message13 = format(fmt, name);
                        const pos = item.getPosition();
                        // the extra arguments are stale stack slots left by sprintf and playGameSound; postGameMessage
                        // reads only the first three
                        postGameMessage(MESSAGE_KIND.INFO, pos, message13, message13, fmt, name, SOUND.FBI_INFORMS, 0);
                        return;             // the original returns a stale value here
                      }
                    }
                  }
                  item = units.seek(LIST_OP.NEXT, 0);
                  if (item === 0) {
                    return;                 // the original returns a stale value here
                  }
                }
              }
              case 0x431b80: {
                // ---- code 15: update the relation of a rival HQ and report it ----
                const buildings = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
                let item = buildings.seek(LIST_OP.FIRST, 0);
                while (item !== 0) {
                  if (item.getKind() === KIND.HQ && item.getRelation() !== RELATION.ENEMY &&
                      this.getRelation(item.getOwner()) === RELATION.ENEMY) {
                    playGameSound(SOUND.FBI_INFORMS, 0);
                    item.updateRelation();
                    const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x10);   // "Enemy Hq location ..."
                    const pos = item.getPosition();
                    // the extra arguments are stale stack slots left by playGameSound; postGameMessage reads only the
                    // first three
                    postGameMessage(MESSAGE_KIND.INFO, pos, fmt, SOUND.FBI_INFORMS, 0);
                    return;                 // the original returns a stale value here
                  }
                  item = buildings.seek(LIST_OP.NEXT, 0);
                }
                break;                      // next loop iteration
              }
              case 0x431c00:
              default:
                // codes 12 and 14: nothing
                return;                     // the original returns a stale value here
            }
          }
        }
        slot = int16(slot - 1);
      } while (slot >= 0);
      return;                               // the original returns a stale value here
    }

    // Original: sub_431df3 at 0x431df3
    // The count is incremented as a 16-bit value. CRecruitCommand divides the recruit time by it.
    /** Return the number of recruit slots: 1 plus the number of owned training centres. */
    countRecruitSlots() {
      let count = 1;
      const list = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
      let entry = list.seek(LIST_OP.FIRST, 0);
      while (entry !== 0) {
        if (entry.getKind() === KIND.BUSINESS && (entry as CBusinessBuilding).getBusinessCategory() === BUSINESS_CATEGORY.TRAINING_CENTER && entry.getOwner() === this) {
          count = setLo16(count, count + 1);      // 16-bit; upper half kept
        }
        entry = list.seek(LIST_OP.NEXT, 0);
      }
      return count;
    }

    // Original: sub_431e63 at 0x431e63
    // The recruit base is where the player recruits: the building of recruitBaseId (set by setRecruitBase, "Set as
    // primary training center") while it is alive, owned and idle or recruiting; else the first such HQ, else the
    // first such training centre, whose id is then cached. Returns 0 when there is none.
    /** Return the player's recruit base (an HQ or a training centre), or 0. */
    findRecruitBase(): CHotelHQ | CBusinessBuilding | 0 {
      // getObjectById reads only the low 16 bits of the id
      const world = this.world;
      // recruitBaseId names a building of this list (or a removed object, whose table slot is 0)
      const cached = world.getObjectById(this.recruitBaseId) as CHotelHQ | CBusinessBuilding | 0;
      if (cached !== 0 && cached.isAlive() !== 0 && cached.getOwner() === this) {
        if (cached.getCurrentCommand() === 0) {
          return cached;
        }
        const command = cached.getCurrentCommand() as CCommand;
        if ((command.getFactoryId() & 0xff) === FACTORY_ID.RECRUIT) {
          return cached;
        }
      }
      const buildings = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
      let hq = buildings.seek(LIST_OP.FIRST, 0);
      let found = false;
      while (hq !== 0) {
        if (hq.getOwner() === this && hq.getKind() === KIND.HQ) {
          if (hq.getCurrentCommand() === 0) { found = true; break; }
          const command = hq.getCurrentCommand() as CCommand;
          if ((command.getFactoryId() & 0xff) === FACTORY_ID.RECRUIT) { found = true; break; }
        }
        hq = buildings.seek(LIST_OP.NEXT, 0);
      }
      if (!found) {
        hq = buildings.seek(LIST_OP.FIRST, 0);
        while (hq !== 0) {
          if (hq.getOwner() === this && hq.getKind() === KIND.BUSINESS && (hq as CBusinessBuilding).getBusinessCategory() === BUSINESS_CATEGORY.TRAINING_CENTER) {
            if (hq.getCurrentCommand() === 0) { found = true; break; }
            const command = hq.getCurrentCommand() as CCommand;
            if ((command.getFactoryId() & 0xff) === FACTORY_ID.RECRUIT) { found = true; break; }
          }
          hq = buildings.seek(LIST_OP.NEXT, 0);
        }
        if (!found) {
          return 0;
        }
      }
      const base = hq as CHotelHQ | CBusinessBuilding;   // found: the loop stopped on it
      this.recruitBaseId = base.getObjectId() & 0xffff;
      return base;
    }

    // Original: sub_431fb4 at 0x431fb4
    // Returns the building's object id.
    /** Make the given building (an HQ or a training centre) the player's recruit base. */
    setRecruitBase(building: CHotelHQ | CBusinessBuilding) {
      const baseId = building.getObjectId();
      this.recruitBaseId = baseId & 0xffff;
      return baseId;
    }

    // Original: sub_431fd3 at 0x431fd3
    // menu and reserved are not read.
    /** Populate the recruit buttons with the unit types the player has the favours for, and their prices. */
    fillRecruitMenu(menu: CTileSet, reserved: number) {
      // UNVERIFIED: the original can overflow this 0x98-byte stack buffer (unbounded sprintf).
      let message = "";
      let button = 6;
      do {
        clearGameHudButton(button);
        button = (button + 1) | 0;
      } while (ult(button, 0x12));
      if (this.findRecruitBase() === 0) {
        return;                             // the original returns a stale value here
      }
      // Only while no recruit command runs (progress -1).
      const p = this.getRecruitProgress();
      if (!x87Lt(fromDouble(p), fromInt32(0))) {
        return;                             // the original returns a stale value here
      }
      let priceText = formatNumberWithSpaces(UNIT_TYPES[UNIT_TYPE.THUG].cost);
      let fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x11);     // "Recruit thug ($%s)"
      message = format(fmt, priceText);
      setGameHudButton(RECRUIT_SLOT.THUG, 6, HUD_SPRITE.RECRUIT_THUG, message, 0x62);   // 'b'
      if (this.hasFavoursFor(FAVOUR.RECRUIT_PISTOL_MAN) !== 0) {
        const dbl = toDouble(fromDouble(FAVOUR_ACTIONS[FAVOUR.RECRUIT_PISTOL_MAN].points));
        priceText = formatNumberWithSpaces(UNIT_TYPES[UNIT_TYPE.PISTOL_MAN].cost);
        fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x12);   // "Recruit gun man ..."
        message = format(fmt, priceText, dbl);
        setGameHudButton(RECRUIT_SLOT.PISTOL_MAN, 7, HUD_SPRITE.RECRUIT_PISTOL_MAN, message, 0x67);   // 'g'
      }
      if (this.hasFavoursFor(FAVOUR.RECRUIT_THOMPSON_MAN) !== 0) {
        const dbl = toDouble(fromDouble(FAVOUR_ACTIONS[FAVOUR.RECRUIT_THOMPSON_MAN].points));
        priceText = formatNumberWithSpaces(UNIT_TYPES[UNIT_TYPE.THOMPSON_MAN].cost);
        fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x13);   // "Recruit thompson man ..."
        message = format(fmt, priceText, dbl);
        setGameHudButton(RECRUIT_SLOT.THOMPSON_MAN, 8, HUD_SPRITE.RECRUIT_THOMPSON_MAN, message, 0x74);   // 't'
      }
      if (this.hasFavoursFor(FAVOUR.RECRUIT_TERRORIST) !== 0) {
        const dbl = toDouble(fromDouble(FAVOUR_ACTIONS[FAVOUR.RECRUIT_TERRORIST].points));
        priceText = formatNumberWithSpaces(UNIT_TYPES[UNIT_TYPE.TERRORIST].cost);
        fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x14);   // "Recruit terrorist ..."
        message = format(fmt, priceText, dbl);
        setGameHudButton(RECRUIT_SLOT.TERRORIST, 9, HUD_SPRITE.RECRUIT_TERRORIST, message, 0x72);   // 'r'
      }
      if (this.hasFavoursFor(FAVOUR.RECRUIT_SNIPER) !== 0) {
        const dbl = toDouble(fromDouble(FAVOUR_ACTIONS[FAVOUR.RECRUIT_SNIPER].points));
        priceText = formatNumberWithSpaces(UNIT_TYPES[UNIT_TYPE.SNIPER].cost);
        fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x15);   // "Recruit sniper ..."
        message = format(fmt, priceText, dbl);
        setGameHudButton(RECRUIT_SLOT.SNIPER, 0xa, HUD_SPRITE.RECRUIT_SNIPER, message, 0x73);   // 's'
      }
      if (this.hasFavoursFor(FAVOUR.RECRUIT_SHOTGUN_MAN) !== 0) {
        const dbl = toDouble(fromDouble(FAVOUR_ACTIONS[FAVOUR.RECRUIT_SHOTGUN_MAN].points));
        priceText = formatNumberWithSpaces(UNIT_TYPES[UNIT_TYPE.SHOTGUN_MAN].cost);
        fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x16);   // "Recruit shotgun man ..."
        message = format(fmt, priceText, dbl);
        setGameHudButton(RECRUIT_SLOT.SHOTGUN_MAN, 0xb, HUD_SPRITE.RECRUIT_SHOTGUN_MAN, message, 0x6c);   // 'l'
      }
      if (this.hasFavoursFor(FAVOUR.RECRUIT_HITMAN) !== 0) {
        const dbl = toDouble(fromDouble(FAVOUR_ACTIONS[FAVOUR.RECRUIT_HITMAN].points));
        priceText = formatNumberWithSpaces(UNIT_TYPES[UNIT_TYPE.HITMAN].cost);
        fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x17);   // "Recruit hitman ..."
        message = format(fmt, priceText, dbl);
        setGameHudButton(RECRUIT_SLOT.HITMAN, 0xc, HUD_SPRITE.RECRUIT_HITMAN, message, 0x6b);   // 'k'
      }
      if (this.hasFavoursFor(FAVOUR.RECRUIT_CADILLAC) !== 0) {
        const dbl = toDouble(fromDouble(FAVOUR_ACTIONS[FAVOUR.RECRUIT_CADILLAC].points));
        priceText = formatNumberWithSpaces(UNIT_TYPES[UNIT_TYPE.CADILLAC].cost);
        fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x18);   // "Recruit cadillac ..."
        message = format(fmt, priceText, dbl);
        setGameHudButton(RECRUIT_SLOT.CADILLAC, 0xd, HUD_SPRITE.RECRUIT_CADILLAC, message, 0x63);   // 'c'
      }
      if (this.hasFavoursFor(FAVOUR.RECRUIT_THIEF) !== 0) {
        const dbl = toDouble(fromDouble(FAVOUR_ACTIONS[FAVOUR.RECRUIT_THIEF].points));
        priceText = formatNumberWithSpaces(UNIT_TYPES[UNIT_TYPE.THIEF].cost);
        fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x19);   // "Recruit thief ..."
        message = format(fmt, priceText, dbl);
        setGameHudButton(RECRUIT_SLOT.THIEF, 0xe, HUD_SPRITE.RECRUIT_THIEF, message, 0x69);   // 'i'
      }
      return;                               // the original returns a stale value here
    }

    // Original: sub_432384 at 0x432384
    /** Returns the recruit base's current recruit command progress, or -1 if there is none. */
    getRecruitProgress(): number {
      const hq = this.findRecruitBase();
      if (hq !== 0) {
        const command = hq.getCurrentCommand();
        if (command !== 0) {
          if ((command.getFactoryId() & 0xff) === FACTORY_ID.RECRUIT) {
            const p = command.getProgress();
            return toFloat32(fromDouble(p));
          }
        }
      }
      return toFloat32(fromDouble(NO_RECRUIT_PROGRESS));
    }

    // Original: sub_4323f0
    // slot is read as int16. The case bodies of the original's jump table are ported inline.
    /** Post a recruit command at the recruit base for the unit type of a RECRUIT_SLOT (0..8). */
    orderRecruit(slot: number) {
      const alive = this.isAlive();
      if (alive === 0) {
        return alive;
      }
      const base = this.findRecruitBase();
      if (base === 0) {
        return base;
      }
      const hq = this.findRecruitBase() as CHotelHQ | CBusinessBuilding;   // found just above
      const slotIdx = int16(slot);
      if (ugt(slotIdx, 8)) {
        return hq;
      }
      // read-only jump table; every case issues a CRecruitCommand for one unit type id
      let id;
      switch (RECRUIT_SLOT_JUMP_TABLE[slotIdx]) {
        case 0x432439: id = UNIT_TYPE.THUG; break;
        case 0x432466: id = UNIT_TYPE.PISTOL_MAN; break;
        case 0x432493: id = UNIT_TYPE.THOMPSON_MAN; break;
        case 0x4324c0: id = UNIT_TYPE.TERRORIST; break;
        case 0x4324ed: id = UNIT_TYPE.SNIPER; break;
        case 0x43251a: id = UNIT_TYPE.SHOTGUN_MAN; break;
        case 0x432544: id = UNIT_TYPE.HITMAN; break;
        case 0x43256e: id = UNIT_TYPE.CADILLAC; break;
        case 0x432598: id = UNIT_TYPE.THIEF; break;
        default:
          // not reachable: the table holds only the nine targets above
          throw new Error('sub_4323f0: unexpected jump-table target');
      }
      const cmd = new CRecruitCommand().initRecruitCommand(this.world, hq, id);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_4325c7 at 0x4325c7
    // now < rumourStartTime + 2 weeks (signed).
    /** True while the blackmail rumour (income x0.7) is within its duration. */
    isRumourActive() {
      const now = this.world.getGameTimeValue();
      const weekMinutes = getMinutesPerWeek();
      const endTime = (this.rumourStartTime + 2 * weekMinutes) | 0;
      return ((now | 0) < endTime) ? 1 : 0;
    }

    // Original: sub_432608 at 0x432608
    // now < investigationStartTime + 2 weeks (signed).
    /** True while the mayor's investigation (income x0.85) is within its duration. */
    isInvestigationActive() {
      const now = this.world.getGameTimeValue();
      const weekMinutes = getMinutesPerWeek();
      const endTime = (this.investigationStartTime + 2 * weekMinutes) | 0;
      return ((now | 0) < endTime) ? 1 : 0;
    }

    // Original: sub_432650 at 0x432650
    // now < fbiRaidStartTime + FBI_RAID_HOURS (signed).
    /** True while the FBI raid period (FBI_RAID_HOURS, 1800 game minutes) has not expired. */
    isFbiRaidActive() {
      const now = this.world.getGameTimeValue();
      let raidEnd = Math.imul(getBaseTimeInterval(), FBI_RAID_HOURS);
      raidEnd = (raidEnd + this.fbiRaidStartTime) | 0;
      return ((now | 0) < raidEnd) ? 1 : 0;
    }

    // Original: sub_432691 at 0x432691
    // Returns clamp((double)(uint32)(now - fbiRaidStartTime) / (double)(uint32)(FBI_RAID_HOURS), 0, 1).
    /** Returns the fraction (0..1) of the FBI raid period elapsed. */
    getFbiRaidProgress(): number {
      const gameTime = this.world.getGameTimeValue();
      let elapsed = gameTime;
      elapsed = (elapsed - this.fbiRaidStartTime) | 0;
      // (double)(uint32)elapsed
      let st0 = crtLoadDouble(crtUint32ToDouble(elapsed));
      let ratio = toDouble(st0);
      if (x87Lt(st0, fromInt32(0))) {
        return toDouble(fromInt32(0));
      }
      const raidDuration = Math.imul(getBaseTimeInterval(), FBI_RAID_HOURS);
      st0 = crtLoadDouble(crtUint32ToDouble(raidDuration));
      st0 = div(fromDouble(ratio), st0);
      ratio = toDouble(st0);
      if (x87Lt(fromInt32(1), fromDouble(ratio))) {
        return toDouble(fromInt32(1));
      }
      return toDouble(fromDouble(ratio));
    }

    // Original: sub_432723 at 0x432723
    // Shows a message, then rumourStartTime = now; returns now.
    /** Announce blackmail rumour about this player and timestamp its start. */
    startBlackmailRumour() {
      // UNVERIFIED: the original can overflow this 0x100-byte stack buffer (unbounded sprintf).
      playGameSound(SOUND.FBI_INFORMS, 0);
      const msgPos = NO_MESSAGE_POS;
      const name = this.getName();
      const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x1a);   // "A rumour : %s blackmails ..."
      const message = format(fmt, name);
      // the extra arguments are stale stack slots left by sprintf and playGameSound; postGameMessage reads only
      // the first three
      postGameMessage(MESSAGE_KIND.INFO, msgPos, message, message, fmt, name, SOUND.FBI_INFORMS, 0);
      const now = this.world.getGameTimeValue();
      this.rumourStartTime = now | 0;
      return now;
    }

    // Original: sub_432793 at 0x432793
    // Posts message TEXT_GROUP.PLAYER 0x1b, then investigationStartTime = now.
    /** Announce mayor's investigation of this player and timestamp its start. */
    startInvestigation() {
      const msgPos = NO_MESSAGE_POS_U32;
      const name = this.getName();
      const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x1b);   // "Mayor declares that %s's affairs ..."
      const message = format(fmt, name);
      postGameMessage(MESSAGE_KIND.INFO, msgPos, message);
      const now = this.world.getGameTimeValue();
      this.investigationStartTime = now | 0;
      return now;
    }

    // Original: sub_432800 at 0x432800
    // Posts message TEXT_GROUP.PLAYER 0x1c, then every living unit except money collectors of this player loses its
    // owner with a 30% roll (silent sound 0x2c first if this is the local player).
    /** Announce player was a snitch; each owned gangster defects with 30% chance. */
    exposeAsSnitch() {
      const msgParam = NO_MESSAGE_POS_U32;
      const name = this.getName();
      const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x1c);   // "Former FBI agent reveals ..."
      const message = format(fmt, name);
      postGameMessage(MESSAGE_KIND.INFO, msgParam, message);
      const list = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
      let entry = list.seek(LIST_OP.FIRST, 0);
      if (entry !== 0) {
        do {
          if (entry.isAlive() !== 0 && entry.getUnitType() !== UNIT_TYPE.COLLECTOR && entry.getOwner() === this) {
            if (int16(randomBelow(0x64)) < 0x1e) {
              if (this.isLocalPlayer()) {
                playGameSound(0x2c, 0);                // slot 0x2c has no wave file, so this is silent
              }
              entry.setOwner(0);
            }
          }
          entry = list.seek(LIST_OP.NEXT, 0);
        } while (entry !== 0);
      }
      return entry;
    }

    // Original: sub_4328e7 at 0x4328e7
    // Posts message TEXT_GROUP.PLAYER 0x1d. Units: like exposeAsSnitch with a 50% roll and silent sound 0x2d.
    // Buildings: every business (KIND.BUSINESS) of this player loses its owner with a 25% roll.
    /** Announce player's death; gangsters defect 50%, businesses lost 25% each. */
    announceDeath() {
      const msgParam = NO_MESSAGE_POS_U32;
      const name = this.getName();
      const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x1d);   // "Mayor announces that ... died ..."
      const message = format(fmt, name);
      postGameMessage(MESSAGE_KIND.INFO, msgParam, message);
      const characters = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
      let character = characters.seek(LIST_OP.FIRST, 0);
      if (character !== 0) {
        do {
          if (character.isAlive() !== 0 && character.getUnitType() !== UNIT_TYPE.COLLECTOR && character.getOwner() === this) {
            if (int16(randomBelow(0x64)) < 0x32) {
              if (this.isLocalPlayer()) {
                playGameSound(0x2d, 0);                // slot 0x2d has no wave file, so this is silent
              }
              character.setOwner(0);
            }
          }
          character = characters.seek(LIST_OP.NEXT, 0);
        } while (character !== 0);
      }
      const buildings = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
      let building = buildings.seek(LIST_OP.FIRST, 0);
      if (building !== 0) {
        do {
          if (building.getKind() === KIND.BUSINESS && building.getOwner() === this) {
            if (int16(randomBelow(0x64)) < 0x19) {
              building.setOwner(0);
            }
          }
          building = buildings.seek(LIST_OP.NEXT, 0);
        } while (building !== 0);
      }
      return building;                      // 0: the last list result
    }

    // Original: sub_432a35 at 0x432a35
    /** Timestamp the start of an FBI raid on this player. */
    startFbiRaid() {
      const now = this.world.getGameTimeValue();
      this.fbiRaidStartTime = now | 0;
      return now;
    }

    // Original: sub_432a61 at 0x432a61
    // bribeTotals[i] = ftol(bribeTotals[i] * 0.75) for i = 0..4, i != 3.
    /** Reduce cumulative bribe totals by 25% for every body except the senate. */
    cutBribeTotals() {
      let category = 0;
      const totals = this.bribeTotals;
      let result;
      do {
        if (int16(category) !== 3) {
          const idx = int16(category);
          result = crtFtol(mul(fromInt32(totals[idx]), fromDouble(BRIBE_CUT_FACTOR)));
          totals[idx] = result;
        }
        category = (category + 1) & 0xffff;
      } while (category < 5);
      // the original returns the last crtFtol result (i = 4)
      return result;
    }

    // Original: sub_432b50 at 0x432b50
    getKind() {
      return KIND.PLAYER;
    }

    // Original: sub_432b60 at 0x432b60
    isAlive() {
      return this.alive;
    }

    // Original: sub_432b80 at 0x432b80
    /** Return the player's cash. */
    getCash() {
      return this.cash;
    }

    // Original: sub_432ba0 at 0x432ba0
    /** Returns the player's name. */
    getName() {
      return this.playerName;
    }

    // Original: sub_432bc0 at 0x432bc0
    /** Sets the player's name (up to 100 chars); returns it. */
    setName(name: string) {
      this.playerName = cString(name).slice(0, 0x64);       // strncpy into char[0x64]
      return this.playerName;
    }

    // Original: sub_432bf0 at 0x432bf0
    /** Always returns 1. */
    isPlayer() {
      return 1;
    }

    // Original: sub_432c00 at 0x432c00
    /** Return the player's setup index (AI returns index + 1). */
    getPlayerNumber() {
      // UNVERIFIED: the original returns only 16 defined bits (the upper half is garbage); each caller extends
      // the 16-bit value itself.
      return this.playerIndex;
    }

    // Original: sub_432c20 at 0x432c20
    /** Store the episode-file player id used to look players up. */
    setEpisodeId(id: number) {
      const id16 = int16(id);
      this.episodePlayerId = id16;
      return id16;                              // the original returns only 16 defined bits
    }

    // Original: sub_432c40 at 0x432c40
    /** Return the episode-file player id. */
    getEpisodeId() {
      // UNVERIFIED: the original returns only 16 defined bits (the upper half is garbage); each caller extends
      // the 16-bit value itself.
      return this.episodePlayerId;
    }

    // Original: sub_432c60 at 0x432c60
    /** Set flag that enables the bribery allocation panel; cleared when episode gives no HQ. */
    setBribePanelEnabled(enabled: number) {
      const flag = int16(enabled);
      this.bribePanelEnabled = flag;
      return flag;                              // the original returns only 16 defined bits
    }

    // Original: sub_432c80 at 0x432c80
    /** Return flag deciding whether the bribery allocation panel is drawn. */
    isBribePanelEnabled() {
      // UNVERIFIED: the original returns only 16 defined bits (the upper half is garbage); each caller extends
      // the 16-bit value itself.
      return this.bribePanelEnabled;
    }

    // Original: sub_432ca0 at 0x432ca0
    /** Returns the player's market share for a business category. */
    getMarketShare(category: number): number {
      const st0 = fromDouble(this.categoryMarketShare[category]);
      return toFloat32(st0);
    }

    // Original: sub_432cc0 at 0x432cc0
    /** Return the player's income for a business category. */
    getCategoryIncome(category: number) {
      return this.categoryIncome[category];
    }

    // Original: sub_432ce0 at 0x432ce0
    /** Returns the income multiplier for a business category. */
    getCategoryMultiplier(category: number): number {
      const st0 = fromDouble(this.categoryIncomeMultiplier[category]);
      return toFloat32(st0);
    }

    // Original: sub_432d00 at 0x432d00
    /** Set the percentage of income allocated to bribing a body (army/FBI/senate/police). */
    setBribeShare(body: number, percent: number) {
      const st0 = fromDouble(percent);           // a float32 value; exact
      const bodyIdx = int16(body);
      this.bribeShares[bodyIdx] = toFloat32(st0);
      return bodyIdx;
    }

    // Original: sub_432d20 at 0x432d20
    /** Returns the favour points accumulated with a body. */
    getFavourPoints(body: number): number {
      const st0 = fromDouble(this.favourPoints[body]);
      return toFloat32(st0);
    }

    // Original: sub_432d40 at 0x432d40
    /** Set the favour points accumulated with a body. */
    setFavourPoints(body: number, points: number) {
      const st0 = fromDouble(points);           // a float32 value; exact
      this.favourPoints[body] = toFloat32(st0);
      return body;
    }

    // Original: sub_432d60 at 0x432d60
    /** Set the cumulative money bribed to a body. */
    setBribeTotal(body: number, amount: number) {
      this.bribeTotals[body] = amount | 0;
      return amount;
    }

    // Original: sub_432d80 at 0x432d80
    /** Return the MessSend dialog drop-zone index (0..3) assigned to this player. */
    getMessageGroup() {
      // UNVERIFIED: the original returns only 16 defined bits (the upper half is garbage); each caller extends
      // the 16-bit value itself.
      return this.messageGroup;
    }

    // Original: sub_432da0 at 0x432da0
    /** Set the MessSend dialog drop-zone index (0..3) for this player. */
    setMessageGroup(group: number) {
      const group16 = int16(group);
      this.messageGroup = group16;
      return group16;                              // the original returns only 16 defined bits
    }

    // Original: sub_4305a0 at 0x4305a0
    // index is read as int16.
    /** Constructor (CPlayer). */
    initPlayer(cash: number, world: CWorld, index: number): this {
      this.initGameObjectDefault();                                    // CGameObject ctor
      this.cash = cash | 0;
      this.netIncome = 0;
      this.grossIncome = 0;
      this.salaryExpenses = 0;
      this.totalPropertyValue = 0;
      // construct the 8 CPtr skill-effect timestamps
      crtVecCtor(this.timedEffectTimes, 4, 8, (time: CPtr) => time.clearValue(), 0);
      setClass(this, CPlayer);
      // six string-table lookups (TEXT_GROUP.PLAYER, idx 3..8) into the char*[6] global 0x4a139c
      G.businessCategoryNames[0] = G.stringTable.getString(TEXT_GROUP.PLAYER, 3);   // "Legal"
      G.businessCategoryNames[1] = G.stringTable.getString(TEXT_GROUP.PLAYER, 4);   // "Bootlegging"
      G.businessCategoryNames[2] = G.stringTable.getString(TEXT_GROUP.PLAYER, 5);   // "Entertainment"
      G.businessCategoryNames[3] = G.stringTable.getString(TEXT_GROUP.PLAYER, 6);   // "Gambling"
      G.businessCategoryNames[4] = G.stringTable.getString(TEXT_GROUP.PLAYER, 7);   // "Troubleshooting"
      G.businessCategoryNames[5] = G.stringTable.getString(TEXT_GROUP.PLAYER, 8);   // "Support"
      this.playerName = "Unknown";
      this.world = world;
      this.auxFlag = 1;
      this.alive = 1;
      this.playerIndex = int16(index);
      let i = 0;
      do {
        this.bribeShares[int16(i)] = toFloat32(fromInt32(0));
        this.bribeTotals[int16(i)] = 0;
        this.favourPoints[int16(i)] = toFloat32(fromInt32(0));
        i = (i + 1) & 0xffff;
      } while (i < 5);
      this.bribeShares[0] = toFloat32(fromDouble(PERCENT));
      i = 0;
      do {
        this.relationTable[int16(i)].playerId = 0;
        i = (i + 1) & 0xffff;
      } while (i < 0x10);
      i = 0;
      do {
        const minusOne = (-1) >>> 0;
        this.timedEffectTimes[int16(i)].setValue(minusOne);
        i = (i + 1) & 0xffff;
      } while (i < 8);
      const baseInterval = getBaseTimeInterval();
      this.fbiRaidStartTime = ((-Math.imul(baseInterval, 0x1e)) - 1) | 0;
      const weekMinutes = getMinutesPerWeek();
      this.investigationStartTime = ((-((weekMinutes + weekMinutes) | 0)) - 1) | 0;
      const weekMinutes2 = getMinutesPerWeek();
      this.rumourStartTime = ((-((weekMinutes2 + weekMinutes2) | 0)) - 1) | 0;
      this.messageGroup = 0;
      this.grossIncome = 0;                                 // second store (the original sets it twice)
      this.recruitBaseId = NO_RECRUIT_BASE_ID;
      i = 0;
      do {
        this.categoryMarketShare[int16(i)] = toFloat32(fromInt32(0));
        this.categoryBuildingCount[int16(i)] = 0;
        this.categoryIncome[int16(i)] = 0;
        this.categoryIncomeMultiplier[int16(i)] = toFloat32(fromInt32(0));
        i = (i + 1) & 0xffff;
      } while (i < 5);
      this.bribePanelEnabled = 1;
      return this;
    }

}

