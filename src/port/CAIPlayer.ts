// A computer-controlled player: periodically recomputes a plan (recruit, open businesses, attack a rival or an
// intruder near its HQ) and gives orders to its idle units. Base CPlayer.
// aiParams holds 13 int32 tuning parameters (AI_PARAM), overwritten per difficulty by applyDifficulty.
// Original: vtable 0x4911bc, size 0x244.
// <imports>
import { G } from "../runtime/globals.ts";
import { highInt16, int16, pack16, ugt, uint16 } from "../runtime/mem.ts";
import { div, fcomSW, fromDouble, fromInt32, mul, toFloat32, x87Lt } from "../runtime/x87.ts";
import { CBribeAllocationCommand, CExtortCommand, CPlayer, CRecruitCommand, CUnitOrderCommand, CUpgradeBusinessCommand, ORDER_ACTION, setClass } from "./classes.ts";
import { clock } from "./crt.ts";
import { BUSINESS_TYPES, UNIT_TYPES } from "./gameData.ts";
import { getBaseTimeInterval } from "./gameTime.ts";
import { DISTRICT_CLASS, FAVOUR, ILLEGAL_KIND, KIND, LIST_OP, RELATION, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { aiRand } from "./random.ts";
// </imports>
import type { CBusinessBuilding, CCharacter, CLocalPlayer, CStaticObject, CWorld } from "./classes.ts";

// Indices of aiParams. Source of truth: the reads in updatePlan, assignUnitOrder, orderIdleUnits and
// applyBribeAllocation; the defaults are set in initAIPlayer and overwritten per difficulty by applyDifficulty.
const AI_PARAM = {
    /** Nonzero: open businesses while the cash is above CASH_RESERVE. */
    OPEN_BUSINESSES: 0,
    /** Recruit thugs while the AI has fewer than this many. */
    THUG_TARGET: 1,
    /** Nonzero: recruit the best available unit while outgunned by the local player. */
    RECRUIT_WHEN_OUTGUNNED: 2,
    /** Recruit while the salaries stay below this percentage of the gross income. */
    SALARY_PERCENT: 3,
    /** Units other than cadillacs hunt for businesses while the net income is below this. */
    BUSINESS_HUNT_INCOME: 4,
    /** Budget shares in percent (applyBribeAllocation): savings, then the bribes of army, FBI, politician, police. */
    SAVINGS_SHARE: 5,
    ARMY_SHARE: 6,
    FBI_SHARE: 7,
    POLITICIAN_SHARE: 8,
    POLICE_SHARE: 9,
    /** Nonzero: always recruit the best available unit, and attack the local player's HQ when strong enough. */
    ATTACK_LOCAL_PLAYER: 10,
    /** Cash the AI keeps: it recruits and opens businesses only above it. */
    CASH_RESERVE: 11,
    /** A unit type the AI never gives orders to (the godfather). */
    UNORDERED_UNIT_TYPE: 12,
} as const;

// A unit closer than this to the HQ triggers the response (float32).
const HQ_ALERT_DISTANCE = 10;
// Initial "nearest so far" distance of openBusinessNearHq (float32).
const FAR_DISTANCE = 10000000;
// Intruder search radius around the HQ (float32).
const INTRUDER_DISTANCE = 30;
// AI_PARAM.SALARY_PERCENT is a percentage (float32 100).
// chooseBusinessType affords a business type whose price is below the cash plus this.
const BUSINESS_BUDGET_SLACK = 0x186a0;
// Start value of updatePlan's smallest income gap: 10000000000 truncated to 32 bits.
const INCOME_GAP_START = 0x540be400;
// With an intruder near the HQ, the AI recruits while its cash is above -RECRUIT_DEBT_LIMIT.
const RECRUIT_DEBT_LIMIT = 60000;
// Net income above which the AI recruits to close the income gap to the local player.
const RICH_NET_INCOME = 0x1e8480;
const PERCENT = 100;
// Army strength value per unit type 0..12 (int16 table at 0x491188).
const UNIT_STRENGTH = [1, 4, 16, 6, 5, 14, 0, 0, 8, 10, 0, 0, 0];

// Timer events (all but APPLY_BRIBES_EVENT repeat every three base intervals); the handler indexes them from
// ORDER_UNITS_EVENT.
// Give orders to the idle units.
const ORDER_UNITS_EVENT = 0x44d;
// Carry out the plan.
const EXECUTE_PLAN_EVENT = 0x44e;
// Recompute the plan.
const UPDATE_PLAN_EVENT = 0x44f;
// Post the bribe allocation (once).
const APPLY_BRIBES_EVENT = 0x450;

// vtable 0x4911bc
export class CAIPlayer extends CPlayer {
    // The plan flags recomputed by updatePlan (0/1).
    declare wantsRecruitBest: number;
    declare wantsRecruitThug: number;
    declare wantsOpenBusiness: number;
    declare isOutgunned: number;
    declare isAttackingIntruder: number;
    declare isAttackingRival: number;
    declare isAttackingLocalPlayer: number;
    declare rivalTarget: CPlayer | 0;
    declare intruderTarget: CCharacter | 0;
    declare businessPreference: number;  // 1..3: ILLEGAL_KIND.BOOTLEGGING .. GAMBLING
    declare aiParams: Int32Array;
    // Original: sub_461690 at 0x461690
    // cell is packed (x | y<<16). If the cell holds a business (KIND.BUSINESS) owned by another player who is not
    // an ally (relation != 2), a 50% AI roll passes and the building's district class is not CENTER: posts a
    // CExtortCommand and returns 1.
    /** If cell holds a non-allied rival business, 50% chance to send unit against it. */
    tryTargetBusinessAt(cell: number, unit: CCharacter) {
      if (this.world.isCellInMapBounds(cell) === 0) {
        return 0;
      }
      const objId = this.world.getCellObjectId(cell);
      const building = this.world.getObjectById(objId) as CStaticObject;
      if (building.getKind() !== KIND.BUSINESS) {
        return 0;
      }
      if (building.getOwner() === this) {
        return 0;
      }
      const owner = building.getOwner();
      if (this.getRelation(owner) === RELATION.ALLY) {
        return 0;
      }
      // The original tests rnd % 2 (signed), which is non-zero exactly when rnd is odd.
      const rnd = aiRand();               // AI LCG
      if ((rnd & 1) !== 0) {
        return 0;
      }
      if (building.getDistrictClass() === DISTRICT_CLASS.CENTER) {
        return 0;
      }
      const cmd = new CExtortCommand().initExtortCommand(this.world, building as CBusinessBuilding, unit);   // KIND.BUSINESS
      const issuerId = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId);
      this.world.issueCommand(cmd);
      return 1;
    }

    // Original: sub_461781 at 0x461781
    // Searches square rings of growing radius around the unit's cell and calls tryTargetBusinessAt on each
    // cell of the ring border until one returns nonzero, for at most 0x1f4 rings.
    /** Scan growing square rings around the unit for a rival business to target. */
    searchBusinessTargetNear(unit: CCharacter) {
      const pos = unit.getPosition();
      const posX = int16(pos);               // low half; only 16-bit sums are used
      const posY = highInt16(pos);               // high half; only 16-bit sums are used
      let ringMax = 1;
      let ringCount = 0;
      let ringMin = -1;
      let res = pos;
      let coord;
      for (;;) {
        if (ringMin <= ringMax) {
          // rows y = posY + ringMin and y = posY + ringMax, x from posX + ringMin to posX + ringMax
          coord = int16(ringMin + posX);
          const xEnd = int16(ringMax + posX);
          const yTop = int16(ringMin + posY);
          const yBottom = int16(ringMax + posY);
          do {
            res = this.tryTargetBusinessAt(pack16(coord, yTop), unit);
            if (res !== 0) {
              return res;
            }
            res = this.tryTargetBusinessAt(pack16(coord, yBottom), unit);
            if (res !== 0) {
              return res;
            }
            coord = int16(coord + 1);
          } while (xEnd >= coord);
        }
        if (ringMin <= ringMax) {
          // columns x = posX + ringMin and x = posX + ringMax, y from posY + ringMin to posY + ringMax
          coord = int16(ringMin + posY);
          const yEnd = int16(ringMax + posY);
          const xLeft = int16(ringMin + posX);
          const xRight = int16(ringMax + posX);
          do {
            res = this.tryTargetBusinessAt(pack16(xLeft, coord), unit);
            if (res !== 0) {
              return res;
            }
            res = this.tryTargetBusinessAt(pack16(xRight, coord), unit);
            if (res !== 0) {
              return res;
            }
            coord = int16(coord + 1);
          } while (yEnd >= coord);
        }
        ringCount = int16(ringCount + 1);
        if (ringCount > 0x1f4) {
          return res;
        }
        ringMin = int16(ringMin - 1);
        ringMax = int16(ringMax + 1);
      }
    }

    // Original: sub_4618d0 at 0x4618d0
    // Gives an idle AI unit an order: attack intruderTarget, attack the local player's HQ, attack rivalTarget's HQ
    // (all ORDER_ACTION.ATTACK), or else, by net income vs AI_PARAM.BUSINESS_HUNT_INCOME, either a business
    // search (searchBusinessTargetNear) or an ORDER_ACTION.MOVE_ENGAGE order to its own HQ when the HQ distance
    // >= 10.0f.
    /** Order a unit to attack targets, hunt businesses, or return to the HQ. */
    assignUnitOrder(unit: CCharacter) {
      let res = unit.isAiControlDisabled();
      if (uint16(res) !== 0) {
        return res;
      }
      res = unit.getUnitType();
      let toBusinessSearch = false;
      if (res === UNIT_TYPE.THUG) {
        toBusinessSearch = true;
      } else {
        if (this.isAttackingIntruder !== 0) {
          const cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, this.intruderTarget as CCharacter, unit, ORDER_ACTION.ATTACK);
          const issuerId = this.getObjectId();
          cmd.setIssuingPlayerId(issuerId);
          return this.world.issueCommand(cmd);
        }
        if (this.isAttackingLocalPlayer !== 0) {
          const localPlayer = this.world.getLocalPlayer();
          if (this.getRelation(localPlayer) !== RELATION.ALLY) {
            const localPlayerAgain = this.world.getLocalPlayer() as CLocalPlayer;
            const localHq = localPlayerAgain.findRecruitBase();
            if (localHq === 0) {
              return localHq;
            }
            const cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, localHq, unit, ORDER_ACTION.ATTACK);
            const issuerId2 = this.getObjectId();
            cmd.setIssuingPlayerId(issuerId2);
            return this.world.issueCommand(cmd);
          }
        }
        if (this.isAttackingRival !== 0) {
          if (this.getRelation(this.rivalTarget) !== RELATION.ALLY) {
            const rivalHq = (this.rivalTarget as CPlayer).findRecruitBase();   // set whenever isAttackingRival is
            if (rivalHq === 0) {
              return rivalHq;
            }
            const cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, rivalHq, unit, ORDER_ACTION.ATTACK);
            const issuerId3 = this.getObjectId();
            cmd.setIssuingPlayerId(issuerId3);
            return this.world.issueCommand(cmd);
          }
        }
        if ((this.getNetIncome() | 0) < (this.aiParams[AI_PARAM.BUSINESS_HUNT_INCOME] | 0)) {
          if (unit.getUnitType() !== UNIT_TYPE.CADILLAC) {
            toBusinessSearch = true;
          }
        }
      }
      if (toBusinessSearch) {
        return this.searchBusinessTargetNear(unit);
      }
      res = unit.getUnitType();
      if (res === UNIT_TYPE.CADILLAC) {
        return res;
      }
      const hq = this.findRecruitBase();
      if (hq === 0) {
        return hq;
      }
      const distance = hq.getDistanceTo(unit);
      const distanceFp = fromDouble(distance);
      const sw = fcomSW(distanceFp, fromDouble(HQ_ALERT_DISTANCE));
      if ((sw & 0x400) === 0) {                 // ordered (an unordered compare sends the unit home)
        if ((sw & 0x100) !== 0) {               // distance < 10.0: already near the HQ
          // UNVERIFIED: the original returns the FPU status word here; its upper 16 bits are stale.
          return sw;
        }
      }
      const cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, hq, unit, ORDER_ACTION.MOVE_ENGAGE);
      const issuerId4 = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId4);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_461b80 at 0x461b80
    /** Post a recruit command for a thug on the HQ. */
    recruitThug() {
      const hq = this.findRecruitBase();
      if (hq === 0) {
        return hq;
      }
      const cmd = new CRecruitCommand().initRecruitCommand(this.world, hq, UNIT_TYPE.THUG);
      const issuerId = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_461bd7 at 0x461bd7
    // Thompson man, hit man, shotgun man or pistol man, the first whose recruit favour the player has; else thug.
    /** Choose the best recruitable unit type available from current favours. */
    chooseRecruitType() {
      if (this.hasFavoursFor(FAVOUR.RECRUIT_THOMPSON_MAN) !== 0) {
        return UNIT_TYPE.THOMPSON_MAN;
      }
      if (this.hasFavoursFor(FAVOUR.RECRUIT_HITMAN) !== 0) {
        return UNIT_TYPE.HITMAN;
      }
      if (this.hasFavoursFor(FAVOUR.RECRUIT_SHOTGUN_MAN) !== 0) {
        return UNIT_TYPE.SHOTGUN_MAN;
      }
      const favours = this.hasFavoursFor(FAVOUR.RECRUIT_PISTOL_MAN);
      return favours === 0 ? UNIT_TYPE.THUG : UNIT_TYPE.PISTOL_MAN;
    }

    // Original: sub_461c40 at 0x461c40
    /** Post a recruit command on the HQ for the type chosen by chooseRecruitType. */
    recruitBestUnit() {
      const hq = this.findRecruitBase();
      if (hq === 0) {
        return hq;
      }
      const unitType = this.chooseRecruitType();
      const cmd = new CRecruitCommand().initRecruitCommand(this.world, hq, unitType);
      const issuerId = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_461ca8 at 0x461ca8
    // Skips money collectors, units of type AI_PARAM.UNORDERED_UNIT_TYPE, busy units and units under attack.
    /** Give orders to every idle owned unit via assignUnitOrder. */
    orderIdleUnits() {
      const objList = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
      let unit = objList.seek(LIST_OP.FIRST, 0);
      if (unit !== 0) {
        do {
          if (unit.isAlive() !== 0 && unit.getUnitType() !== UNIT_TYPE.COLLECTOR &&
              unit.getUnitType() !== this.aiParams[AI_PARAM.UNORDERED_UNIT_TYPE] && unit.getOwner() === this &&
              unit.getCurrentCommand() === 0 && unit.isUnderAttack() === 0) {
            this.assignUnitOrder(unit);
          }
          unit = objList.seek(LIST_OP.NEXT, 0);
        } while (unit !== 0);
      }
      return unit;
    }

    // Original: sub_461d40 at 0x461d40
    // Scans the 161 BUSINESS_TYPES and returns the index of the most expensive type (price) that matches the
    // building (districtClass == ANY or == the building's district class; tier equal to the building's current
    // type's tier), this AI's businessPreference (illegalKind), passes canOpenBusiness and is affordable
    // (cash + BUSINESS_BUDGET_SLACK > price, unsigned); else 0.
    /** Pick the most expensive affordable business type fitting building and AI personality. */
    chooseBusinessType(building: CBusinessBuilding) {
      const curType = building.getBusinessType();
      let bestCost = 0;
      let bestType = 0;
      let bizType = 0;
      do {
        const bizEntry = BUSINESS_TYPES[int16(bizType)];
        const districtClass = bizEntry.districtClass;
        let match = true;
        if (districtClass !== DISTRICT_CLASS.ANY) {
          if (building.getDistrictClass() !== districtClass) {
            match = false;
          }
        }
        if (match) {
          if (bizEntry.tier === BUSINESS_TYPES[curType].tier &&
              bizEntry.illegalKind === this.businessPreference &&
              this.canOpenBusiness(int16(bizType)) !== 0) {
            const budget = (this.getCash() + BUSINESS_BUDGET_SLACK) | 0;
            const cost = bizEntry.price;
            if (ugt(budget, cost) && ugt(cost, bestCost)) {
              bestType = int16(bizType);
              bestCost = bizEntry.price;
            }
          }
        }
        bizType = (bizType + 1) & 0xffff;
      } while (bizType < 0xa1);
      return bestType;
    }

    // Original: sub_461e10 at 0x461e10
    // Among this player's idle legal businesses (WORLD_LIST.BUILDINGS, KIND.BUSINESS), picks the one nearest to the
    // HQ (start distance 10000000.0f) for which chooseBusinessType returns nonzero, and posts a
    // CUpgradeBusinessCommand on it with that type.
    /** Open the best affordable business in the empty owned building nearest the HQ. */
    openBusinessNearHq() {
      let bestBuilding: CBusinessBuilding | 0 = 0;
      let bestDist = toFloat32(fromDouble(FAR_DISTANCE));
      let bestType = 0;
      const hq = this.findRecruitBase();
      if (hq === 0) {
        return hq;
      }
      const objList = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
      let building = objList.seek(LIST_OP.FIRST, 0);
      let dist = 0;                            // float32, always written before it is read
      while (building !== 0) {
        if (building.getOwner() === this && building.getKind() === KIND.BUSINESS && (building as CBusinessBuilding).getIllegalKind() === ILLEGAL_KIND.LEGAL &&
            building.getCurrentCommand() === 0) {
          const distance = building.getDistanceTo(hq);
          const distanceFp = fromDouble(distance);
          dist = toFloat32(distanceFp);
          if (x87Lt(distanceFp, fromDouble(bestDist))) {
            const bizType = this.chooseBusinessType(building as CBusinessBuilding);
            if (bizType !== 0) {
              bestType = bizType;
              bestDist = toFloat32(fromDouble(dist));
              bestBuilding = building as CBusinessBuilding;
            }
          }
        }
        building = objList.seek(LIST_OP.NEXT, 0);
      }
      if (bestBuilding === 0) {
        return building;
      }
      const cmd = new CUpgradeBusinessCommand().initUpgradeBusinessCommand(this.world, bestBuilding, bestType);
      const issuerId = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_461f24 at 0x461f24
    // Executes the plan flags set by updatePlan.
    /** Carry out plan flags: recruit best/thug if HQ idle, then open a business. */
    executePlan() {
      // any: like the original's return register, it holds the result of the last call (the caller ignores it)
      let res: any = this.findRecruitBase();
      const hq = res;
      if (hq !== 0) {
        res = hq.getCurrentCommand();
        if (res === 0) {
          if (this.wantsRecruitBest !== 0) {
            res = this.recruitBestUnit();
          } else if (this.wantsRecruitThug !== 0) {
            res = this.recruitThug();
          }
        }
      }
      if (this.wantsOpenBusiness !== 0) {
        res = this.openBusinessNearHq();
      }
      return res;
    }

    // Original: sub_461f88 at 0x461f88
    // Over the player's alive units: the sum of the int16 strength table 0x491188[unit type], the sum of the
    // salaries and the number of thugs (int16). (The original returns the strength and stores the other
    // two through pointers.)
    /** Measures a player's army: unit strength total, thug count and salary total. */
    measureArmyStrength(player: CPlayer): { strength: number; thugCount: number; salaryTotal: number } {
      let strength = 0;
      let thugCount = 0;
      let salaryTotal = 0;
      const objList = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
      let unit = objList.seek(LIST_OP.FIRST, 0);
      while (unit !== 0) {
        if (unit.isAlive() !== 0 && unit.getOwner() === player) {
          const unitType = unit.getUnitType();
          strength = (strength + UNIT_STRENGTH[unitType]) | 0;
          const salary = unit.getSalary();
          salaryTotal = (salaryTotal + salary) | 0;
          if (unit.getUnitType() === UNIT_TYPE.THUG) {
            thugCount = int16(thugCount + 1);
          }
        }
        unit = objList.seek(LIST_OP.NEXT, 0);
      }
      return { strength, thugCount, salaryTotal };
    }

    // Original: sub_462028 at 0x462028
    // Returns the last matching unit in the list.
    /** Return a rival unit that is not a money collector within 30 cells of the HQ, or 0. */
    findIntruderNearHq(): CCharacter | 0 {
      const objList = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
      let unit = objList.seek(LIST_OP.FIRST, 0);
      const hq = this.findRecruitBase();
      if (hq === 0) {
        return 0;
      }
      let intruder: CCharacter | 0 = 0;
      while (unit !== 0) {
        if (unit.isAlive() !== 0 && unit.getOwner() !== this && unit.getUnitType() !== UNIT_TYPE.COLLECTOR) {
          const distance = hq.getDistanceTo(unit);
          const distanceFp = fromDouble(distance);
          if (x87Lt(distanceFp, fromDouble(INTRUDER_DISTANCE))) {
            intruder = unit;
          }
        }
        unit = objList.seek(LIST_OP.NEXT, 0);
      }
      return intruder;
    }

    // Original: sub_4620d7 at 0x4620d7
    // Recomputes the AI plan flags (wantsRecruitBest .. isAttackingLocalPlayer) and the targets.
    /** Recompute AI plan flags and target unit/player from strength, cash and income. */
    updatePlan() {
      // isAttackingLocalPlayer is not cleared
      this.wantsRecruitBest = 0;
      this.wantsRecruitThug = 0;
      this.wantsOpenBusiness = 0;
      this.isOutgunned = 0;
      this.isAttackingIntruder = 0;
      this.isAttackingRival = 0;
      this.intruderTarget = 0;
      this.rivalTarget = 0;
      const { strength, thugCount, salaryTotal } = this.measureArmyStrength(this);
      let incomeGap = INCOME_GAP_START;
      const objList = this.world.getCategoryList(WORLD_LIST.PLAYERS);
      let player = objList.seek(LIST_OP.FIRST, 0);
      if (player !== 0) {
        const halfStrength = ((strength | 0) / 2) | 0;
        do {
          if (player !== this && player.isAlive() !== 0 && this.world.getLocalPlayer() === player) {
            const rivalStrength = this.measureArmyStrength(player).strength;
            if (((rivalStrength + 5) | 0) > (strength | 0)) {
              this.isOutgunned = 1;
            } else if (halfStrength > (rivalStrength | 0)) {
              this.rivalTarget = player;
            }
            const myIncome = this.getNetIncome();
            if (((myIncome - player.getNetIncome()) | 0) < incomeGap) {
              incomeGap = this.getNetIncome();
              incomeGap = (incomeGap - player.getNetIncome()) | 0;
            }
          }
          player = objList.seek(LIST_OP.NEXT, 0);
        } while (player !== 0);
      }
      this.intruderTarget = this.findIntruderNearHq();
      // cash left after the planned recruits
      let budget = this.getCash();
      if (this.chooseRecruitType() !== UNIT_TYPE.THUG) {
        if ((this.isOutgunned !== 0 && this.aiParams[AI_PARAM.RECRUIT_WHEN_OUTGUNNED] !== 0) ||
            this.aiParams[AI_PARAM.ATTACK_LOCAL_PLAYER] !== 0) {
          const minCash = this.aiParams[AI_PARAM.CASH_RESERVE];
          if ((minCash | 0) < (budget | 0) || ((budget | 0) > -RECRUIT_DEBT_LIMIT && this.intruderTarget !== 0)) {
            this.wantsRecruitBest = 1;
            budget = (budget - UNIT_TYPES[this.chooseRecruitType()].cost) | 0;
          }
        }
      }
      if (thugCount < (this.aiParams[AI_PARAM.THUG_TARGET] | 0) && (this.aiParams[AI_PARAM.CASH_RESERVE] | 0) < (budget | 0) &&
          this.wantsRecruitBest === 0) {
        this.wantsRecruitThug = 1;
        budget = (budget - UNIT_TYPES[UNIT_TYPE.THUG].cost) | 0;
      }
      if (this.wantsRecruitBest === 0 && this.wantsRecruitThug === 0 &&
          (this.aiParams[AI_PARAM.CASH_RESERVE] | 0) < (budget | 0)) {
        // Recruit while the salaries stay below AI_PARAM.SALARY_PERCENT percent of the gross income.
        const fraction = div(fromInt32(this.aiParams[AI_PARAM.SALARY_PERCENT]), fromDouble(PERCENT));
        const salaryBudget = mul(fraction, fromInt32(this.grossIncome));
        if (x87Lt(fromInt32(salaryTotal | 0), salaryBudget)) {
          this.wantsRecruitBest = 1;
          budget = (budget - UNIT_TYPES[this.chooseRecruitType()].cost) | 0;
        }
      }
      if (this.wantsRecruitBest === 0 && this.wantsRecruitThug === 0) {
        if ((this.getNetIncome() | 0) > RICH_NET_INCOME && (this.aiParams[AI_PARAM.CASH_RESERVE] | 0) < (budget | 0)) {
          if (((incomeGap / 2) | 0) > (salaryTotal | 0)) {
            this.wantsRecruitBest = 1;
            budget = (budget - UNIT_TYPES[this.chooseRecruitType()].cost) | 0;
          }
        }
      }
      if ((this.aiParams[AI_PARAM.CASH_RESERVE] | 0) < (budget | 0) && this.aiParams[AI_PARAM.OPEN_BUSINESSES] !== 0) {
        this.wantsOpenBusiness = 1;
      }
      if (this.intruderTarget !== 0) {
        this.isAttackingIntruder = 1;
      } else if (this.rivalTarget !== 0) {
        this.isAttackingRival = 1;
      }
      if (this.aiParams[AI_PARAM.ATTACK_LOCAL_PLAYER] !== 0) {
        const strengthWithoutThugs = (strength - thugCount) | 0;
        if (strengthWithoutThugs >= 0xc) {
          this.isAttackingLocalPlayer = 1;
        } else if (strengthWithoutThugs < 7) {
          this.isAttackingLocalPlayer = 0;
        }
      }
      // The original returns a leftover register value; the only caller ignores it.
    }

    // Original: sub_4623e4 at 0x4623e4
    // Builds a CBribeAllocationCommand from AI_PARAM.SAVINGS_SHARE..POLICE_SHARE (as float[5]) and posts it to the
    // world.
    /** Post a command setting the budget shares from AI_PARAM.SAVINGS_SHARE..POLICE_SHARE. */
    applyBribeAllocation() {
      const shares = new Float32Array(5);                 // float[5] stack local
      shares[0] = toFloat32(fromInt32(this.aiParams[AI_PARAM.SAVINGS_SHARE]));
      shares[1] = toFloat32(fromInt32(this.aiParams[AI_PARAM.ARMY_SHARE]));
      shares[2] = toFloat32(fromInt32(this.aiParams[AI_PARAM.FBI_SHARE]));
      shares[3] = toFloat32(fromInt32(this.aiParams[AI_PARAM.POLITICIAN_SHARE]));
      shares[4] = toFloat32(fromInt32(this.aiParams[AI_PARAM.POLICE_SHARE]));
      const cmd = new CBribeAllocationCommand().initBribeAllocationCommand(this.world, shares);
      const issuerId = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_462460 at 0x462460
    /** Set an AI tuning parameter (aiParams[index], index an AI_PARAM). */
    setAiParam(index: number, value: number) {
      // UNVERIFIED: no bounds check in the original; an index outside 0..12 writes past aiParams (all callers use 0..11).
      this.aiParams[index] = value | 0;
      return value;
    }

    // Original: sub_462480 at 0x462480
    // Calls the CPlayer base, then schedules ORDER_UNITS_EVENT .. APPLY_BRIBES_EVENT at world time +
    // 60/120/180/180.
    onAddedToWorld() {
      super.onAddedToWorld();
      let time = this.world.getGameTimeValue();
      let interval = getBaseTimeInterval();
      time = (time + interval) | 0;
      let dueTime = time >>> 0;
      this.world.scheduleEvent(this, ORDER_UNITS_EVENT, dueTime);
      time = this.world.getGameTimeValue();
      interval = getBaseTimeInterval();
      time = (time + Math.imul(2, interval)) | 0;
      dueTime = time >>> 0;
      this.world.scheduleEvent(this, EXECUTE_PLAN_EVENT, dueTime);
      time = this.world.getGameTimeValue();
      interval = getBaseTimeInterval();
      interval = Math.imul(3, interval);
      time = (time + interval) | 0;
      dueTime = time >>> 0;
      this.world.scheduleEvent(this, UPDATE_PLAN_EVENT, dueTime);
      time = this.world.getGameTimeValue();
      interval = getBaseTimeInterval();
      interval = Math.imul(3, interval);
      time = (time + interval) | 0;
      dueTime = time >>> 0;
      return this.world.scheduleEvent(this, APPLY_BRIBES_EVENT, dueTime);
    }

    // Original: sub_462590 at 0x462590
    // Events ORDER_UNITS_EVENT .. APPLY_BRIBES_EVENT run orderIdleUnits / executePlan / updatePlan /
    // applyBribeAllocation (the first three reschedule themselves); other codes go to the CPlayer base handler.
    onTimerEvent(eventCode: number) {
      const eventIdx = int16(eventCode) - ORDER_UNITS_EVENT;
      if (ugt(eventIdx, 3)) {
        return super.onTimerEvent(eventCode);
      }
      switch (eventIdx) {
        case 0: {                                // ORDER_UNITS_EVENT
          this.orderIdleUnits();
          let time = this.world.getGameTimeValue();
          let interval = getBaseTimeInterval();
          interval = Math.imul(3, interval);
          time = (time + interval) | 0;
          const dueTime = time >>> 0;
          this.world.scheduleEvent(this, ORDER_UNITS_EVENT, dueTime);
          break;
        }
        case 1: {                                // EXECUTE_PLAN_EVENT
          this.executePlan();
          let time = this.world.getGameTimeValue();
          let interval = getBaseTimeInterval();
          interval = Math.imul(3, interval);
          time = (time + interval) | 0;
          const dueTime = time >>> 0;
          this.world.scheduleEvent(this, EXECUTE_PLAN_EVENT, dueTime);
          break;
        }
        case 2: {                                // UPDATE_PLAN_EVENT
          this.updatePlan();
          let time = this.world.getGameTimeValue();
          let interval = getBaseTimeInterval();
          interval = Math.imul(3, interval);
          time = (time + interval) | 0;
          const dueTime = time >>> 0;
          this.world.scheduleEvent(this, UPDATE_PLAN_EVENT, dueTime);
          break;
        }
        case 3: {                                // APPLY_BRIBES_EVENT
          this.applyBribeAllocation();
          break;
        }
      }
      return 1;
    }

    // Original: sub_4626b5 at 0x4626b5
    // Only the low word of level is read. Overwrites AI parameters through setAiParam.
    /** Overwrite AI tuning parameters according to the difficulty level. */
    applyDifficulty(level: number) {
      const difficulty = uint16(level);
      if (difficulty === 1) {
        this.setAiParam(AI_PARAM.SAVINGS_SHARE, 0x64);
        this.setAiParam(AI_PARAM.ARMY_SHARE, 0);
        this.setAiParam(AI_PARAM.FBI_SHARE, 0);
        this.setAiParam(AI_PARAM.POLITICIAN_SHARE, 0);
        this.setAiParam(AI_PARAM.POLICE_SHARE, 0);
        this.setAiParam(AI_PARAM.OPEN_BUSINESSES, 0);
        this.setAiParam(AI_PARAM.THUG_TARGET, 2);
        this.setAiParam(AI_PARAM.RECRUIT_WHEN_OUTGUNNED, 0);
        return this.setAiParam(AI_PARAM.SALARY_PERCENT, 0xa);
      }
      if (difficulty === 2) {
        this.setAiParam(AI_PARAM.SAVINGS_SHARE, 0x46);
        this.setAiParam(AI_PARAM.ARMY_SHARE, 0x1e);
        this.setAiParam(AI_PARAM.FBI_SHARE, 0);
        this.setAiParam(AI_PARAM.POLITICIAN_SHARE, 0);
        this.setAiParam(AI_PARAM.POLICE_SHARE, 0);
        this.setAiParam(AI_PARAM.OPEN_BUSINESSES, 0);
        this.setAiParam(AI_PARAM.THUG_TARGET, 2);
        this.setAiParam(AI_PARAM.RECRUIT_WHEN_OUTGUNNED, 0);
        return this.setAiParam(AI_PARAM.SALARY_PERCENT, 0x14);
      }
      if (difficulty === 3) {
        this.setAiParam(AI_PARAM.SAVINGS_SHARE, 0x46);
        this.setAiParam(AI_PARAM.ARMY_SHARE, 0x1e);
        this.setAiParam(AI_PARAM.FBI_SHARE, 0);
        this.setAiParam(AI_PARAM.POLITICIAN_SHARE, 0);
        this.setAiParam(AI_PARAM.POLICE_SHARE, 0);
        this.setAiParam(AI_PARAM.OPEN_BUSINESSES, 1);
        this.setAiParam(AI_PARAM.THUG_TARGET, 5);
        this.setAiParam(AI_PARAM.RECRUIT_WHEN_OUTGUNNED, 1);
        return this.setAiParam(AI_PARAM.SALARY_PERCENT, 0x19);
      }
      if (difficulty === 5) {
        return this.setAiParam(AI_PARAM.CASH_RESERVE, -20000);
      }
      if (difficulty !== 6) {
        return;                                           // the original returns a stale value here
      }
      this.setAiParam(AI_PARAM.SAVINGS_SHARE, 0x46);
      this.setAiParam(AI_PARAM.ARMY_SHARE, 0x1e);
      this.setAiParam(AI_PARAM.FBI_SHARE, 0);
      this.setAiParam(AI_PARAM.POLITICIAN_SHARE, 0);
      this.setAiParam(AI_PARAM.POLICE_SHARE, 0);
      this.setAiParam(AI_PARAM.OPEN_BUSINESSES, 1);
      this.setAiParam(AI_PARAM.THUG_TARGET, 5);
      this.setAiParam(AI_PARAM.RECRUIT_WHEN_OUTGUNNED, 1);
      this.setAiParam(AI_PARAM.SALARY_PERCENT, 0x19);
      this.setAiParam(AI_PARAM.ATTACK_LOCAL_PLAYER, 1);
      return this.setAiParam(AI_PARAM.CASH_RESERVE, -20000);
    }

    // Original: sub_462940 at 0x462940
    // Returns player index + 1.
    getPlayerNumber() {
      // UNVERIFIED: the original computes only a 16-bit value; the upper half of the return register is stale.
      // The 16-bit value is returned; each caller extends it itself.
      return ((this.playerIndex + 1) << 16) >> 16;
    }

    // Original: sub_461510 at 0x461510
    // The arguments are forwarded to the CPlayer constructor.
    /** Constructor (CAIPlayer). */
    initAIPlayer(cash: number, world: CWorld, playerId: number): this {
      this.initPlayer(cash, world, playerId);
      setClass(this, CAIPlayer);
      this.wantsRecruitThug = 0;
      this.wantsRecruitBest = 0;
      this.isOutgunned = 0;
      this.wantsOpenBusiness = 0;
      // CRT clock(), not rand()
      const ticks = clock();
      this.businessPreference = (((ticks | 0) % 3) + 1) | 0;
      const ticks2 = clock();
      // AI LCG seed (see aiRand)
      G.aiRandomState = ((ticks2 | 0) % 0x270f) | 0;
      this.intruderTarget = 0;
      this.rivalTarget = 0;
      this.isAttackingIntruder = 0;
      this.isAttackingRival = 0;
      this.isAttackingLocalPlayer = 0;
      CPlayer.prototype.setBribeShare.call(this, 0, Math.fround(0.6));     // float32 bits 0x3f19999a = 0.6f
      CPlayer.prototype.setBribeShare.call(this, 1, Math.fround(0.2));     // float32 bits 0x3e4ccccd = 0.2f
      CPlayer.prototype.setBribeShare.call(this, 2, 0);
      CPlayer.prototype.setBribeShare.call(this, 3, 0);
      CPlayer.prototype.setBribeShare.call(this, 4, Math.fround(0.2));     // float32 bits 0x3e4ccccd = 0.2f
      let i = 0;
      do {
        this.aiParams[int16(i)] = 0;
        i = (i + 1) & 0xffff;
      } while (i < 0xd);
      this.aiParams[AI_PARAM.OPEN_BUSINESSES] = 1;
      this.aiParams[AI_PARAM.THUG_TARGET] = 5;
      this.aiParams[AI_PARAM.RECRUIT_WHEN_OUTGUNNED] = 1;
      this.aiParams[AI_PARAM.SALARY_PERCENT] = 0x19;
      this.aiParams[AI_PARAM.BUSINESS_HUNT_INCOME] = 0x61a80;
      this.aiParams[AI_PARAM.ATTACK_LOCAL_PLAYER] = 0;
      this.aiParams[AI_PARAM.CASH_RESERVE] = 0;
      this.aiParams[AI_PARAM.UNORDERED_UNIT_TYPE] = UNIT_TYPE.GODFATHER;
      this.aiParams[AI_PARAM.SAVINGS_SHARE] = 0x3c;
      this.aiParams[AI_PARAM.ARMY_SHARE] = 0x1e;
      this.aiParams[AI_PARAM.FBI_SHARE] = 0;
      this.aiParams[AI_PARAM.POLITICIAN_SHARE] = 0;
      this.aiParams[AI_PARAM.POLICE_SHARE] = 0xa;
      return this;
    }

}
