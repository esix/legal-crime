// A computer-controlled player: periodically recomputes a plan (recruit, open businesses, attack a rival or an
// intruder near its HQ) and gives orders to its idle units. Base CPlayer.
// aiParams holds 13 int32 tuning parameters, overwritten per difficulty by applyDifficulty.
// Original: vtable 0x4911bc, size 0x244.
// <imports>
import { G } from "../runtime/globals.js";
import { highInt16, int16, localRef, pack16, ugt, uint16 } from "../runtime/mem.js";
import { div, fcomSW, fromDouble, fromInt32, mul, toFloat32 } from "../runtime/x87.js";
import { CBribeAllocationCommand, CExtortCommand, CPlayer, CPtr, CRecruitCommand, CUnitOrderCommand, CUpgradeBusinessCommand, setClass } from "./classes.ts";
import { clock } from "./crt.js";
import { BUSINESS_TYPES, UNIT_TYPES } from "./gameData.js";
import { getBaseTimeInterval } from "./gameTime.js";
import { aiRand } from "./random.js";
// </imports>
import type { CCharacter, CWorld } from "./classes.ts";
import type { Ref } from "../runtime/types.ts";

// A unit closer than this to the HQ triggers the response (float32).
const HQ_ALERT_DISTANCE = 10;
// Initial "nearest so far" distance of openBusinessNearHq (float32).
const FAR_DISTANCE = 10000000;
// Intruder search radius around the HQ (float32).
const INTRUDER_DISTANCE = 30;
// aiParams[3] is a percentage (float32 100).
const PERCENT = 100;
// Army strength value per unit type 0..12 (int16 table at 0x491188).
const UNIT_STRENGTH = [1, 4, 16, 6, 5, 14, 0, 0, 8, 10, 0, 0, 0];

// vtable 0x4911bc
export class CAIPlayer extends CPlayer {
    // Original: sub_461690 at 0x461690
    // cell is packed (x | y<<16). If the cell holds a business (kind 0) owned by another player who is not an ally
    // (relation != 2), a 50% AI roll passes and the building's district class != 2: posts a CExtortCommand and
    // returns 1.
    /** If cell holds a non-allied rival business, 50% chance to send unit against it. */
    tryTargetBusinessAt(cell: number, unit: CCharacter) {
      if (this.world.isCellInMapBounds(cell) === 0) {
        return 0;
      }
      const objId = this.world.getCellObjectId(cell);
      const world_1 = this.world;
      const building = world_1.getObjectById(objId);
      if (building.getKind() !== 0) {
        return 0;
      }
      if (building.getOwner() === this) {
        return 0;
      }
      const owner = building.getOwner();
      if (this.getRelation(owner) === 2) {
        return 0;
      }
      const rnd = aiRand();               // AI LCG
      const cdq = rnd >> 31;
      const parity = cdq + ((rnd ^ cdq) & 1);
      if (parity !== 0) {
        return 0;
      }
      if (building.getDistrictClass() === 2) {
        return 0;
      }
      let cmd = new CExtortCommand().initExtortCommand(this.world, building, unit);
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
    // (all CUnitOrderCommand mode 3), or else, by net income vs aiParams[4], either a business search
    // (searchBusinessTargetNear) or a CUnitOrderCommand mode 2 on its own HQ when the HQ distance >= 10.0f.
    /** Order a unit to attack targets, hunt businesses, or return to the HQ. */
    assignUnitOrder(unit: CCharacter) {
      let cmd;
      let res = unit.isAiControlDisabled();
      if (uint16(res) !== 0) {
        return res;
      }
      res = unit.getUnitType();
      let toBusinessSearch = false;
      if (res === 0) {
        toBusinessSearch = true;
      } else {
        if (this.isAttackingIntruder !== 0) {
          cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, this.intruderTarget, unit, 3);
          const issuerId = this.getObjectId();
          cmd.setIssuingPlayerId(issuerId);
          return this.world.issueCommand(cmd);
        }
        if (this.isAttackingLocalPlayer !== 0) {
          const localPlayer = this.world.getLocalPlayer();
          if (this.getRelation(localPlayer) !== 2) {
            cmd = this.world.getLocalPlayer();
            const localHq = cmd.findHeadquarters();
            if (localHq === 0) {
              return localHq;
            }
            cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, localHq, unit, 3);
            const issuerId2 = this.getObjectId();
            cmd.setIssuingPlayerId(issuerId2);
            return this.world.issueCommand(cmd);
          }
        }
        if (this.isAttackingRival !== 0) {
          if (this.getRelation(this.rivalTarget) !== 2) {
            const p_1f0 = this.rivalTarget;
            const rivalHq = p_1f0.findHeadquarters();
            if (rivalHq === 0) {
              return rivalHq;
            }
            cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, rivalHq, unit, 3);
            const issuerId3 = this.getObjectId();
            cmd.setIssuingPlayerId(issuerId3);
            return this.world.issueCommand(cmd);
          }
        }
        if ((this.getNetIncome() | 0) < (this.aiParams[4] | 0)) {
          if (unit.getUnitType() !== 5) {
            toBusinessSearch = true;
          }
        }
      }
      if (toBusinessSearch) {
        return this.searchBusinessTargetNear(unit);
      }
      res = unit.getUnitType();
      if (res === 5) {
        return res;
      }
      const hq = this.findHeadquarters();
      if (hq === 0) {
        return hq;
      }
      // Float local written by the callee, which returns the same reference
      const distOut = localRef(0);
      const distPtr = hq.getDistanceTo(distOut, unit);
      const st0 = fromDouble(distPtr.get());
      const sw = fcomSW(st0, fromDouble(HQ_ALERT_DISTANCE));
      if ((sw & 0x400) === 0) {                 // PF = C2, unordered → create
        if ((sw & 0x100) !== 0) {               // CF = C0: value < 10.0
          // UNVERIFIED: the original returns the FPU status word here; its upper 16 bits are stale.
          return sw;
        }
      }
      cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, hq, unit, 2);
      const issuerId4 = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId4);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_461b05 at 0x461b05
    /** Return first owned active unit that is not a money collector with no current command. */
    findIdleUnit() {
      const objList = this.world.getCategoryList(1);
      let unit = objList.seek(4, 0);
      if (unit === 0) {
        return 0;
      }
      do {
        if (unit.isAlive() !== 0 && unit.getUnitType() !== 7 && unit.getOwner() === this &&
            unit.getCurrentCommand() === 0) {
          return unit;
        }
        unit = objList.seek(5, 0);
      } while (unit !== 0);
      return 0;
    }

    // Original: sub_461b80 at 0x461b80
    /** Post a recruit command for unit type 0 (thug) on the HQ. */
    recruitThug() {
      const hq = this.findHeadquarters();
      if (hq === 0) {
        return hq;
      }
      let cmd = new CRecruitCommand().initRecruitCommand(this.world, hq, 0);
      const issuerId = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_461bd7 at 0x461bd7
    // Favour category 6 -> type 2, 3 -> 9, 2 -> 8, else (hasFavoursFor(0) != 0).
    /** Choose the best recruitable unit type available from current favours. */
    chooseRecruitType() {
      if (this.hasFavoursFor(6) !== 0) {
        return 2;
      }
      if (this.hasFavoursFor(3) !== 0) {
        return 9;
      }
      if (this.hasFavoursFor(2) !== 0) {
        return 8;
      }
      const favours = this.hasFavoursFor(0);
      return favours === 0 ? 0 : 1;
    }

    // Original: sub_461c40 at 0x461c40
    /** Post a recruit command on the HQ for the type chosen by chooseRecruitType. */
    recruitBestUnit() {
      const hq = this.findHeadquarters();
      if (hq === 0) {
        return hq;
      }
      const unitType = this.chooseRecruitType();
      let cmd = new CRecruitCommand().initRecruitCommand(this.world, hq, unitType);
      const issuerId = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_461ca8 at 0x461ca8
    // Skips money collectors (type 7), units of type aiParams[12], busy units and units under attack.
    /** Give orders to every idle owned unit via assignUnitOrder. */
    orderIdleUnits() {
      const objList = this.world.getCategoryList(1);
      let unit = objList.seek(4, 0);
      if (unit !== 0) {
        do {
          if (unit.isAlive() !== 0 && unit.getUnitType() !== 7 &&
              unit.getUnitType() !== this.aiParams[12] && unit.getOwner() === this &&
              unit.getCurrentCommand() === 0 && unit.isUnderAttack() === 0) {
            this.assignUnitOrder(unit);
          }
          unit = objList.seek(5, 0);
        } while (unit !== 0);
      }
      return unit;
    }

    // Original: sub_461d40 at 0x461d40
    // Scans the 161 BUSINESS_TYPES and returns the index of the most expensive type (price) that matches the
    // building (districtClass == 3 or == the building's district class; tier equal to the building's current
    // type's tier), this AI's businessPreference (illegalKind), passes canOpenBusiness and is affordable
    // (cash + 100000 > price, unsigned); else 0.
    /** Pick the most expensive affordable business type fitting building and AI personality. */
    chooseBusinessType(building: any) {
      const curType = building.getBusinessType();
      let bestCost = 0;
      let bestType = 0;
      let bizType = 0;
      do {
        const bizEntry = BUSINESS_TYPES[int16(bizType)];
        const districtClass = bizEntry.districtClass;
        let match = true;
        if (districtClass !== 3) {
          if (building.getDistrictClass() !== districtClass) {
            match = false;
          }
        }
        if (match) {
          if (bizEntry.tier === BUSINESS_TYPES[curType].tier &&
              bizEntry.illegalKind === this.businessPreference &&
              this.canOpenBusiness(int16(bizType)) !== 0) {
            const budget = (this.getCash() + 0x186a0) | 0;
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
    // Among this player's idle legal businesses (list 0, kind 0), picks the one nearest to the HQ (start distance
    // 10000000.0f) for which chooseBusinessType returns nonzero, and posts a CUpgradeBusinessCommand on it with
    // that type.
    /** Open the best affordable business in the empty owned building nearest the HQ. */
    openBusinessNearHq() {
      let bestBuilding = 0;
      let bestDist = toFloat32(fromDouble(FAR_DISTANCE));
      let bestType = 0;
      const hq = this.findHeadquarters();
      if (hq === 0) {
        return hq;
      }
      const objList = this.world.getCategoryList(0);
      let building = objList.seek(4, 0);
      // Float local written by getDistanceTo, which returns the same reference
      const distOut = localRef(0);
      let dist = 0;                            // float32, always written before it is read
      while (building !== 0) {
        if (building.getOwner() === this && building.getKind() === 0 && building.getIllegalKind() === 0 &&
            building.getCurrentCommand() === 0) {
          const distPtr = building.getDistanceTo(distOut, hq);
          const st0 = fromDouble(distPtr.get());
          dist = toFloat32(st0);
          const sw = fcomSW(st0, fromDouble(bestDist));
          // C0 set (less than) and C2 clear (ordered)
          if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
            const bizType = this.chooseBusinessType(building);
            if (bizType !== 0) {
              bestType = bizType;
              bestDist = toFloat32(fromDouble(dist));
              bestBuilding = building;
            }
          }
        }
        building = objList.seek(5, 0);
      }
      if (bestBuilding === 0) {
        return building;
      }
      let p = new CUpgradeBusinessCommand().initUpgradeBusinessCommand(this.world, bestBuilding, bestType);
      const issuerId = this.getObjectId();
      p.setIssuingPlayerId(issuerId);
      return this.world.issueCommand(p);
    }

    // Original: sub_461f24 at 0x461f24
    // Executes the plan flags set by updatePlan.
    /** Carry out plan flags: recruit best/thug if HQ idle, then open a business. */
    executePlan() {
      let res = this.findHeadquarters();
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
    // Over the player's alive units: returns the sum of the int16 strength table 0x491188[unit type], sums the
    // salaries into salaryTotalOut and counts the thugs (type 0) into thugCountOut (int16).
    /** Sum unit strength weights for a player's units; output thug count and salaries. */
    measureArmyStrength(player: CPlayer, thugCountOut: Ref, salaryTotalOut: Ref) {
      let strength = 0;
      const objList = this.world.getCategoryList(1);
      let unit = objList.seek(4, 0);
      thugCountOut.set(0);
      salaryTotalOut.set(0);
      while (unit !== 0) {
        if (unit.isAlive() !== 0 && unit.getOwner() === player) {
          const unitType = unit.getUnitType();
          strength = (strength + UNIT_STRENGTH[unitType]) | 0;
          const salary = unit.getSalary();
          salaryTotalOut.set((salaryTotalOut.get() + salary) | 0);
          if (unit.getUnitType() === 0) {
            thugCountOut.set(int16(thugCountOut.get() + 1));
          }
        }
        unit = objList.seek(5, 0);
      }
      return strength;
    }

    // Original: sub_462028 at 0x462028
    // Returns the last matching unit in the list.
    /** Return a rival unit that is not a money collector within 30 cells of the HQ, or null. */
    findIntruderNearHq() {
      const objList = this.world.getCategoryList(1);
      let unit = objList.seek(4, 0);
      const hq = this.findHeadquarters();
      if (hq === 0) {
        return 0;
      }
      let intruder = 0;
      // Float local written by getDistanceTo, which returns the same reference
      const distOut = localRef(0);
      while (unit !== 0) {
        if (unit.isAlive() !== 0 && unit.getOwner() !== this && unit.getUnitType() !== 7) {
          const distPtr = hq.getDistanceTo(distOut, unit);
          const st0 = fromDouble(distPtr.get());
          const sw = fcomSW(st0, fromDouble(INTRUDER_DISTANCE));
          // C0 set (less than) and C2 clear (ordered)
          if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
            intruder = unit;
          }
        }
        unit = objList.seek(5, 0);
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
      // The callee writes only the low word of thugCount; salaryTotal is a dword.
      const thugCount = localRef(0);
      const salaryTotal = localRef(0);
      const strength = this.measureArmyStrength(this, thugCount, salaryTotal);
      let incomeGap = 0x540be400;
      const objList = this.world.getCategoryList(2);
      let esi = objList.seek(4, 0);
      if (esi !== 0) {
        const halfStrength = ((strength | 0) / 2) | 0;
        const rivalThugs = localRef(0);                       // out-param (word)
        const rivalSalary = localRef(0);                       // out-param (dword)
        do {
          if (esi !== this && esi.isAlive() !== 0 && this.world.getLocalPlayer() === esi) {
            const rivalStrength = this.measureArmyStrength(esi, rivalThugs, rivalSalary);
            if (((rivalStrength + 5) | 0) > (strength | 0)) {
              this.isOutgunned = 1;
            } else if ((halfStrength) > (rivalStrength | 0)) {
              this.rivalTarget = esi;
            }
            const myIncome = this.getNetIncome();
            if (((myIncome - esi.getNetIncome()) | 0) < incomeGap) {
              incomeGap = this.getNetIncome();
              incomeGap = (incomeGap - esi.getNetIncome()) | 0;
            }
          }
          esi = objList.seek(5, 0);
        } while (esi !== 0);
      }
      this.intruderTarget = this.findIntruderNearHq();
      esi = this.getCash();
      let res = this.chooseRecruitType();
      if (res !== 0) {
        if ((this.isOutgunned !== 0 && this.aiParams[2] !== 0) || this.aiParams[10] !== 0) {
          const minCash = this.aiParams[11];
          if ((minCash | 0) < (esi | 0) || ((esi | 0) > -60000 && this.intruderTarget !== 0)) {
            this.wantsRecruitBest = 1;
            res = this.chooseRecruitType();
            esi = (esi - UNIT_TYPES[res].cost) | 0;
          }
        }
      }
      if (int16(thugCount.get()) < (this.aiParams[1] | 0) && (this.aiParams[11] | 0) < (esi | 0) && this.wantsRecruitBest === 0) {
        this.wantsRecruitThug = 1;
        esi = (esi - UNIT_TYPES[0].cost) | 0;
      }
      if (this.wantsRecruitBest === 0 && this.wantsRecruitThug === 0 && (this.aiParams[11] | 0) < (esi | 0)) {
        const st1 = div(fromInt32(this.aiParams[3]), fromDouble(PERCENT));
        const st0p = mul(st1, fromInt32(this.grossIncome));
        // salaryTotal vs product
        const sw = fcomSW(fromInt32(salaryTotal.get() | 0), st0p);
        // This value of res is dead: both outcomes overwrite it before the return.
        res =(res & 0xffff0000) | (sw & 0xffff);
        // C0 set (less than) and C2 clear (ordered)
        if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
          this.wantsRecruitBest = 1;
          res = this.chooseRecruitType();
          esi = (esi - UNIT_TYPES[res].cost) | 0;
        }
      }
      if (this.wantsRecruitBest === 0 && this.wantsRecruitThug === 0) {
        res = this.getNetIncome();
        if ((res | 0) > 0x1e8480 && (this.aiParams[11] | 0) < (esi | 0)) {
          res = (incomeGap / 2) | 0;
          if (res > (salaryTotal.get() | 0)) {
            this.wantsRecruitBest = 1;
            res = this.chooseRecruitType();
            esi = (esi - UNIT_TYPES[res].cost) | 0;
          }
        }
      }
      if ((this.aiParams[11] | 0) < (esi | 0) && this.aiParams[0] !== 0) {
        this.wantsOpenBusiness = 1;
      }
      if (this.intruderTarget !== 0) {
        this.isAttackingIntruder = 1;
      } else if (this.rivalTarget !== 0) {
        this.isAttackingRival = 1;
      }
      let took = false;
      if (this.aiParams[10] !== 0) {
        res = (strength - int16(thugCount.get())) | 0;
        if (res >= 0xc) {
          this.isAttackingLocalPlayer = 1;
          took = true;
        }
      }
      if (!took) {
        if (this.aiParams[10] !== 0) {
          res = (strength - int16(thugCount.get())) | 0;
          if (res < 7) {
            this.isAttackingLocalPlayer = 0;
          }
        }
      }
      // the only caller ignores the result
      return res;
    }

    // Original: sub_4623e4 at 0x4623e4
    // Builds a CBribeAllocationCommand from AI params 5..9 (as float[5]) and posts it to the world.
    /** Post a command setting bribe shares from AI parameters 5..9. */
    applyBribeAllocation() {
      const shares = new Float32Array(5);                 // float[5] stack local
      shares[0] = toFloat32(fromInt32(this.aiParams[5]));
      shares[1] = toFloat32(fromInt32(this.aiParams[6]));
      shares[2] = toFloat32(fromInt32(this.aiParams[7]));
      shares[3] = toFloat32(fromInt32(this.aiParams[8]));
      shares[4] = toFloat32(fromInt32(this.aiParams[9]));
      let cmd = new CBribeAllocationCommand().initBribeAllocationCommand(this.world, shares);
      const issuerId = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_462460 at 0x462460
    /** Set an AI tuning parameter (aiParams[index]). */
    setAiParam(index: number, value: number) {
      // UNVERIFIED: no bounds check in the original; an index outside 0..12 writes past aiParams (all callers use 0..11).
      this.aiParams[index] = value | 0;
      return value;
    }

    // Original: sub_462480 at 0x462480
    // Calls the CPlayer base, then schedules events 0x44d..0x450 at world time + 60/120/180/180.
    onAddedToWorld() {
      const timeA = new CPtr();                // stack CPtr temporaries
      const dueA = new CPtr();
      const timeB = new CPtr();
      const dueB = new CPtr();
      const timeC = new CPtr();
      const dueC = new CPtr();
      const timeD = new CPtr();
      const dueD = new CPtr();
      super.onAddedToWorld();
      let time = this.world.copyGameTimeTo(timeA).getValue();
      let interval = getBaseTimeInterval();
      time = (time + interval) | 0;
      let dueTime = dueA.setValue(time).value;
      this.world.scheduleEvent(this, 0x44d, dueTime);
      time = this.world.copyGameTimeTo(timeB).getValue();
      interval = getBaseTimeInterval();
      time = (time + Math.imul(2, interval)) | 0;
      dueTime = dueB.setValue(time).value;
      this.world.scheduleEvent(this, 0x44e, dueTime);
      time = this.world.copyGameTimeTo(timeC).getValue();
      interval = getBaseTimeInterval();
      interval = Math.imul(3, interval);
      time = (time + interval) | 0;
      dueTime = dueC.setValue(time).value;
      this.world.scheduleEvent(this, 0x44f, dueTime);
      time = this.world.copyGameTimeTo(timeD).getValue();
      interval = getBaseTimeInterval();
      interval = Math.imul(3, interval);
      time = (time + interval) | 0;
      dueTime = dueD.setValue(time).value;
      return this.world.scheduleEvent(this, 0x450, dueTime);
    }

    // Original: sub_462590 at 0x462590
    // Events 0x44d..0x450 run orderIdleUnits / executePlan / updatePlan / applyBribeAllocation (the first three
    // reschedule themselves); other codes go to the CPlayer base handler.
    onTimerEvent(eventCode: number) {
      const timeA = new CPtr();                // stack CPtr temporaries
      const dueA = new CPtr();
      const timeB = new CPtr();
      const dueB = new CPtr();
      const timeC = new CPtr();
      const dueC = new CPtr();
      const eventIdx = int16(eventCode) - 0x44d;
      if (ugt(eventIdx, 3)) {
        return super.onTimerEvent(eventCode);
      }
      switch (eventIdx) {
        case 0: {
          this.orderIdleUnits();
          let time = this.world.copyGameTimeTo(timeA).getValue();
          let interval = getBaseTimeInterval();
          interval = Math.imul(3, interval);
          time = (time + interval) | 0;
          const dueTime = dueA.setValue(time).value;
          this.world.scheduleEvent(this, 0x44d, dueTime);
          break;
        }
        case 1: {
          this.executePlan();
          let time = this.world.copyGameTimeTo(timeB).getValue();
          let interval = getBaseTimeInterval();
          interval = Math.imul(3, interval);
          time = (time + interval) | 0;
          const dueTime = dueB.setValue(time).value;
          this.world.scheduleEvent(this, 0x44e, dueTime);
          break;
        }
        case 2: {
          this.updatePlan();
          let time = this.world.copyGameTimeTo(timeC).getValue();
          let interval = getBaseTimeInterval();
          interval = Math.imul(3, interval);
          time = (time + interval) | 0;
          const dueTime = dueC.setValue(time).value;
          this.world.scheduleEvent(this, 0x44f, dueTime);
          break;
        }
        case 3: {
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
        this.setAiParam(5, 0x64);
        this.setAiParam(6, 0);
        this.setAiParam(7, 0);
        this.setAiParam(8, 0);
        this.setAiParam(9, 0);
        this.setAiParam(0, 0);
        this.setAiParam(1, 2);
        this.setAiParam(2, 0);
        return this.setAiParam(3, 0xa);
      }
      if (difficulty === 2) {
        this.setAiParam(5, 0x46);
        this.setAiParam(6, 0x1e);
        this.setAiParam(7, 0);
        this.setAiParam(8, 0);
        this.setAiParam(9, 0);
        this.setAiParam(0, 0);
        this.setAiParam(1, 2);
        this.setAiParam(2, 0);
        return this.setAiParam(3, 0x14);
      }
      if (difficulty === 3) {
        this.setAiParam(5, 0x46);
        this.setAiParam(6, 0x1e);
        this.setAiParam(7, 0);
        this.setAiParam(8, 0);
        this.setAiParam(9, 0);
        this.setAiParam(0, 1);
        this.setAiParam(1, 5);
        this.setAiParam(2, 1);
        return this.setAiParam(3, 0x19);
      }
      if (difficulty === 5) {
        return this.setAiParam(0xb, -20000);
      }
      if (difficulty !== 6) {
        return;                                           // the original returns a stale value here
      }
      this.setAiParam(5, 0x46);
      this.setAiParam(6, 0x1e);
      this.setAiParam(7, 0);
      this.setAiParam(8, 0);
      this.setAiParam(9, 0);
      this.setAiParam(0, 1);
      this.setAiParam(1, 5);
      this.setAiParam(2, 1);
      this.setAiParam(3, 0x19);
      this.setAiParam(0xa, 1);
      return this.setAiParam(0xb, -20000);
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
    initAIPlayer(cash: number, world: CWorld, playerId: number): any {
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
      G.data_491178 = ((ticks2 | 0) % 0x270f) | 0;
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
      this.aiParams[0] = 1;
      this.aiParams[1] = 5;
      this.aiParams[2] = 1;
      this.aiParams[3] = 0x19;
      this.aiParams[4] = 0x61a80;
      this.aiParams[10] = 0;
      this.aiParams[11] = 0;
      this.aiParams[12] = 0xc;
      this.aiParams[5] = 0x3c;
      this.aiParams[6] = 0x1e;
      this.aiParams[7] = 0;
      this.aiParams[8] = 0;
      this.aiParams[9] = 0xa;
      return this;
    }

}
