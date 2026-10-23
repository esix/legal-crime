// A player of the game (base CGameObject): cash, income and expenses, bribe shares and totals and favour
// points per body (army/FBI/senate/police), scheduled economy events, relations to other players, the recruit
// menu and the favour-paid effects other players can trigger on it (FBI raid, investigation, rumour, ...).
// Original: vtable 0x488858, size 0x1d4.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_f64, ro_i16, ro_i32, ro_u32 } from "../runtime/image.js";
import { int16, localRef, setLo16, ugt, uint16, ult, urem32 } from "../runtime/mem.js";
import { add, div, fcomSW, fromDouble, fromInt32, mul, sub, toDouble, toFloat32 } from "../runtime/x87.js";
import { clearGameHudButton, hideBannerText, playGameSound, postGameMessage, setGameHudButton, showBannerText } from "./app.js";
import { getBusinessValueTier } from "./cityMap.js";
import { CGameObject, CPtr, CRecruitCommand, randomBelow, setClass } from "./classes.ts";
import { clock, crtFtol, crtLoadDouble, crtUint32ToDouble, crtVecCtor, sprintf, strcpy, strncpy } from "./crt.js";
import { addGameTime, getBaseTimeInterval, getMinutesPerDay, getMinutesPerWeek, isGameTimeEqual, readTickCount } from "./gameTime.js";
import { isUnsignedLess, lookupStepTable } from "./math.js";
import { formatNumberWithSpaces } from "./text.js";
// </imports>
import type { CTileSet, CWorld } from "./classes.ts";
import type { Ref } from "../runtime/types.ts";

// vtable 0x488858
export class CPlayer extends CGameObject {
    // Original: sub_430790 at 0x430790
    // Returns the adjusted amount.
    /** Add income to cash after diverting bribe shares into per-body bribe totals and favour points. */
    addIncome(amount: number) {
      let arg = amount | 0;
      const net = this.netIncome;
      if (net > 0) {
        const bribePool = crtFtol(mul(div(fromInt32(net), fromInt32(this.grossIncome)), fromInt32(arg)));
        let remaining = bribePool;
        let category = 1;                                      // the loop starts at category 1
        const poolF32 = toFloat32(fromInt32(bribePool));
        let leftover;
        do {
          const i = int16(category);
          this.bribeTotals[i] = crtFtol(add(div(mul(fromDouble(this.bribeShares[i]), fromDouble(poolF32)),
            fromDouble(ro_f32(0x48879c))), fromInt32(this.bribeTotals[i])));
          this.favourPoints[i] = toFloat32(add(div(div(mul(fromDouble(this.bribeShares[i]), fromDouble(poolF32)),
            fromDouble(ro_f32(0x48879c))), fromInt32(ro_i32(0x488254 + (i << 2)))), fromDouble(this.favourPoints[i])));
          leftover = crtFtol(sub(fromInt32(remaining), div(mul(fromDouble(this.bribeShares[i]), fromDouble(poolF32)),
            fromDouble(ro_f32(0x48879c)))));
          remaining = leftover;
          category = (category + 1) & 0xffff;
        } while (category < 5);
        arg = (arg - bribePool) | 0;
        arg = (arg + leftover) | 0;
      }
      this.cash = (this.cash + arg) | 0;
      return arg;
    }

    // Original: sub_430860 at 0x430860
    // Returns old cash - new cash.
    /** Deduct money from cash; triggers bankruptcy elimination when unaffordable; returns amount spent. */
    spendMoney(amount: number) {
      const oldCash = this.cash;
      const msgPos = ro_i32(0x4887a4);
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
        if (this.world.getLocalPlayer() === this) {
          playGameSound(0x18, 0);
          const msg = G.data_4a0cc0.getString(0x14, 0);
          postGameMessage(1, msgPos, msg);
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
    /** True if the player owns any unit that is not a money collector (type 7). */
    hasGangsters() {
      const list = this.world.getCategoryList(1);
      let unit = list.seek(4, 0);
      if (unit === 0) {
        return 0;
      }
      do {
        if (unit.getOwner() === this) {
          if (unit.getUnitType() !== 7) {
            return 1;
          }
        }
        unit = list.seek(5, 0);
      } while (unit !== 0);
      return 0;
    }

    // Original: sub_430951 at 0x430951
    /** True if cash minus amount stays at or above -200000. */
    canAfford(amount: number) {
      let balance = (this.cash - amount) | 0;
      if (balance >= 0) {
        return 1;
      }
      balance = (balance + 0x30d40) | 0;
      if (balance < 0) {
        return 0;
      }
      return 1;
    }

    // Original: sub_430980 at 0x430980
    // Schedules events 0x64, 0x66, 0x67.
    onAddedToWorld() {
      this.world.addToCategoryList(this, 2);
      const timePtr1 = new CPtr();
      const duePtr1 = new CPtr();
      const timePtr2 = new CPtr();
      const duePtr2 = new CPtr();
      const timePtr3 = new CPtr();
      const duePtr3 = new CPtr();
      const gameTime1 = this.world.copyGameTimeTo(timePtr1);
      const time1 = gameTime1.getValue();
      const due1 = duePtr1.setValue((time1 + 1) | 0);
      this.world.scheduleEvent(this, 0x64, due1.value);
      const gameTime2 = this.world.copyGameTimeTo(timePtr2);
      const time2 = gameTime2.getValue();
      const due2 = duePtr2.setValue((time2 + 1) | 0);
      this.world.scheduleEvent(this, 0x66, due2.value);
      const gameTime3 = this.world.copyGameTimeTo(timePtr3);
      const now = gameTime3.getValue();
      const tick = readTickCount();
      const weekMinutes = getMinutesPerWeek();
      const jitter = urem32(tick, weekMinutes, 0x430a1b);
      const dueTime = (now + jitter) | 0;
      const due3 = duePtr3.setValue(dueTime);
      return this.world.scheduleEvent(this, 0x67, due3.value);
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
      if (code === 0x66) {
        let debt = this.cash;
        if (debt < 0) {
          debt = (-debt) | 0;
          const payment = crtFtol(div(fromInt32(debt), fromDouble(ro_f32(0x4887a8))));
          this.spendMoney(payment);
        }
        const intervalPtr = new CPtr();
        const nowPtr = new CPtr();
        const duePtr = new CPtr();
        const minutesPerWeek = getMinutesPerWeek();
        const q = ((minutesPerWeek >>> 0) / 0xa) >>> 0;
        const intervalRef = intervalPtr.setValue(q);
        const interval = intervalRef.value;
        const nowRef = this.world.copyGameTimeTo(nowPtr);
        const due = addGameTime(nowRef.value, interval);
        const dueRef = duePtr.setValue(due);
        this.world.scheduleEvent(this, 0x66, dueRef.value);
        return 1;
      }
      if (code === 0x64) {
        this.recomputeEconomy();
        if (this.world.getLocalPlayer() === this) {
          if (this.isFbiRaidActive() !== 0) {
            showBannerText(G.data_4a0cc0.getString(0x14, 2));
          } else {
            hideBannerText();
          }
        }
        const intervalPtr2 = new CPtr();
        const nowPtr2 = new CPtr();
        const duePtr2 = new CPtr();
        const baseInterval = getBaseTimeInterval();
        const intervalRef2 = intervalPtr2.setValue(baseInterval);
        const interval = intervalRef2.value;
        const nowRef2 = this.world.copyGameTimeTo(nowPtr2);
        const due2 = addGameTime(nowRef2.value, interval);
        const dueRef2 = duePtr2.setValue(due2);
        this.world.scheduleEvent(this, 0x64, dueRef2.value);
        return 1;
      }
      if (code === 0x67) {
        if (this.world.getLocalPlayer() === this) {
          this.runTimedSkillEffects();                          // timed tech events
          const intervalPtr3 = new CPtr();
          const nowPtr3 = new CPtr();
          const duePtr3 = new CPtr();
          const minutesPerDay = getMinutesPerDay();
          const intervalRef3 = intervalPtr3.setValue(minutesPerDay);
          const interval = intervalRef3.value;
          const nowRef3 = this.world.copyGameTimeTo(nowPtr3);
          const due3 = addGameTime(nowRef3.value, interval);
          const dueRef3 = duePtr3.setValue(due3);
          this.world.scheduleEvent(this, 0x67, dueRef3.value);
        }
      }
      return 1;
    }

    // Original: sub_430bd0 at 0x430bd0
    // No-op in the original; the arguments are not read.
    /** Owner hook from a unit; local player refreshes target's relation cache for codes 1/2. */
    onUnitNotify(unit: any, code: any, target: any) {
      return; // the original returns a stale value here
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
      let list = this.world.getCategoryList(1);
      let item = list.seek(4, 0);
      if (item !== 0) {
        do {
          if (item.getOwner() === this) {
            net = (net - item.getSalary()) | 0;
            this.salaryExpenses = (this.salaryExpenses + item.getSalary()) | 0;
          }
          item = list.seek(5, 0);
        } while (item !== 0);
      }
      this.totalPropertyValue = 0;
      list = this.world.getCategoryList(0);
      item = list.seek(4, 0);
      if (item !== 0) {
        do {
          if (item.getOwner() === this && item.getKind() === 0) {
            if (item.getCollectorStatus() !== 0) {
              const block = item.getParentBlock();
              if (block.isBlockTimerExpired() !== 0) {
                if (item.getCurrentCommand() === 0) {
                  net = (net + item.computeIncome()) | 0;
                  this.grossIncome = (this.grossIncome + item.computeIncome()) | 0;
                  const baseIncome = item.computeIncomeWithoutOwnerBonus();
                  const cat = item.getIllegalKind();
                  // UNVERIFIED: the index comes from getIllegalKind(); no range check in the original
                  this.categoryIncome[cat] = (this.categoryIncome[cat] + baseIncome) | 0;
                  const kind = item.getIllegalKind();
                  this.categoryBuildingCount[kind] = (this.categoryBuildingCount[kind] + 1) | 0;
                }
              }
            }
            this.totalPropertyValue = (this.totalPropertyValue + item.getPropertyValue()) | 0;
          }
          item = list.seek(5, 0);
        } while (item !== 0);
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
      const players = this.world.getCategoryList(2);
      item = players.seek(4, 0);
      if (item !== 0) {
        do {
          idx = 0;
          do {
            const cat = int16(idx);
            totals[cat] = (totals[cat] + item.getCategoryIncome(cat)) | 0;
            idx = (idx + 1) & 0xffff;
          } while (idx < 5);
          item = players.seek(5, 0);
        } while (item !== 0);
      }
      idx = 0;
      do {
        const i = int16(idx);
        if (totals[i] < 0x4c4b40) {
          totals[i] = 0x4c4b40;
        }
        const total = totals[i];
        if (total !== 0) {
          this.categoryMarketShare[i] = toFloat32(div(fromInt32(this.categoryIncome[i]), fromInt32(total)));
        } else {
          this.categoryMarketShare[int16(idx)] = toFloat32(fromInt32(0));
        }
        const st0_a = lookupStepTable(0x4881cc, this.categoryBuildingCount[i]);
        const sharePct = crtFtol(mul(fromDouble(this.categoryMarketShare[i]), fromDouble(ro_f32(0x48879c))));
        // st0_a is kept at full x87 precision
        const st0_b = lookupStepTable(0x4881f4, sharePct);
        this.categoryIncomeMultiplier[i] = toFloat32(mul(st0_b, st0_a));
        idx = (idx + 1) & 0xffff;
      } while (idx < 5);
      this.categoryIncomeMultiplier[0] = toFloat32(fromInt32(1));
      this.categoryIncomeMultiplier[4] = toFloat32(fromInt32(1));
      idx = 1;
      let level = 0;
      do {
        if (this.isRumourActive() !== 0) {
          this.categoryIncomeMultiplier[int16(idx)] = toFloat32(mul(fromDouble(ro_f32(0x4887ac)), fromDouble(this.categoryIncomeMultiplier[int16(idx)])));
        }
        if (this.isInvestigationActive() !== 0) {
          this.categoryIncomeMultiplier[int16(idx)] = toFloat32(mul(fromDouble(ro_f32(0x4887b0)), fromDouble(this.categoryIncomeMultiplier[int16(idx)])));
        }
        const catIdx = int16(idx);
        level = int16(this.world.getCategoryLevel(catIdx));
        this.categoryIncomeMultiplier[catIdx] = toFloat32(mul(fromDouble(ro_f32(0x485b7c + (level << 2))), fromDouble(this.categoryIncomeMultiplier[catIdx])));
        idx = (idx + 1) & 0xffff;
      } while (idx < 5);
      return level;
    }

    // Original: sub_430fc6 at 0x430fc6
    // Two piecewise lookups: table 0x48814c (8-byte {int32, float}) on grossIncome, table 0x48817c on
    // bribeTotals[4]. Both outputs are float out-params (refs). Returns the last table base value.
    /** Piecewise-linear lookups: heat from gross income and relief from police bribes total. */
    getHeatFactors(incomeHeatOut: any, policeReliefOut: any) {
      let tier = 0;
      let ecx = this.grossIncome;
      if (ecx > ro_i32(0x488154)) {
        do {
          tier = int16(tier + 1);
          ecx = ro_i32(0x488154 + (tier << 3));
        } while (ecx < this.grossIncome);
      }
      ecx = tier << 3;
      let tierBase = ro_i32(0x48814c + ecx);
      let diff = (this.grossIncome - tierBase) | 0;
      let st0 = mul(fromDouble(ro_f32(0x488158 + ecx)), fromInt32(diff));
      diff = (ro_i32(0x488154 + ecx) - tierBase) | 0;
      st0 = div(st0, fromInt32(diff));
      st0 = add(st0, fromDouble(ro_f32(0x488150 + ecx)));
      incomeHeatOut.set(toFloat32(st0));
      tier = 0;
      ecx = this.bribeTotals[4];
      if (ecx > ro_i32(0x488184)) {
        do {
          tier = int16(tier + 1);
          ecx = ro_i32(0x488184 + (tier << 3));
        } while (ecx < this.bribeTotals[4]);
      }
      ecx = tier << 3;
      tierBase = ro_i32(0x48817c + ecx);
      diff = (this.bribeTotals[4] - tierBase) | 0;
      st0 = mul(fromDouble(ro_f32(0x488188 + ecx)), fromInt32(diff));
      diff = (ro_i32(0x488184 + ecx) - tierBase) | 0;
      st0 = div(st0, fromInt32(diff));
      st0 = add(st0, fromDouble(ro_f32(0x488180 + ecx)));
      policeReliefOut.set(toFloat32(st0));
      return tierBase;
    }

    // Original: sub_4310a0 at 0x4310a0
    // Table 0x488268: 12-byte entries {+0 int16 category, +4 int32 min level, +8 float min points}.
    /** True if bribe total and favour points for the action's body meet table 0x488268. */
    hasFavoursFor(actionId: number) {
      const rowOffset = Math.imul(actionId, 0xc);
      const minTotal = ro_i32(0x48826c + rowOffset);
      const category = ro_i16(0x488268 + rowOffset);
      // UNVERIFIED: no range check in the original. Rows 0..0x35 of 0x488268 all hold category 1..4, inside the
      // 5-element arrays; only an actionId > 0x35 (the bytes after the table are other data) would index past
      // bribeTotals / favourPoints.
      let result;
      if (minTotal > this.bribeTotals[category]) {
        result = 0;
      } else {
        // favour points >= table minimum (C0 clear)
        const sw = fcomSW(fromDouble(this.favourPoints[category]), fromDouble(ro_f32(0x488270 + rowOffset)));
        if ((sw & 0x100) === 0) {
          result = 1;
        } else {
          result = 0;
        }
      }
      const cf = (result < 1) ? 1 : 0;
      result = (0 - cf) + 1;
      return result;
    }

    // Original: sub_4310f6 at 0x4310f6
    /** If requirements met, subtract the action's favour-point cost and return 1; else 0. */
    spendFavoursFor(actionId: any) {
      if (this.hasFavoursFor(actionId) !== 0) {
        const rowOff = Math.imul(actionId, 0xc);
        const st0 = fromDouble(ro_f32(0x488270 + rowOff));
        const catIdx = ro_i16(0x488268 + rowOff);
        // UNVERIFIED: no range check in the original. Rows 0..0x35 of 0x488268 all hold category
        // 1..4 (inside the 5-element favourPoints); only an actionId > 0x35 would index past it.
        this.favourPoints[catIdx] = toFloat32(sub(fromDouble(this.favourPoints[catIdx]), st0));
        return 1;
      }
      return 0;
    }

    // Original: sub_431142 at 0x431142
    // relationTable: 16 entries {int16 id, int32 value}, keyed by the other player's object id.
    // Returns the other player's id (a stale value on the NULL path in the original).
    /** Store the relation value toward another player in the 16-entry table. */
    setRelation(otherPlayer: any, relation: any) {
      let idx = 0;
      if (otherPlayer === 0) {
        return; // the original returns a stale value here
      }
      const otherId = otherPlayer.getObjectId();
      if (uint16(this.relationTable[0].field_0x0) !== 0) {
        for (;;) {
          if (uint16(this.relationTable[int16(idx)].field_0x0) === uint16(otherId)) {
            this.relationTable[int16(idx)].field_0x4 = relation | 0;
            return otherId;
          }
          idx = (idx + 1) & 0xffff;
          // UNVERIFIED: the original reads past the end of relationTable here when idx == 0x10: the low word of
          // skillEffectTimes[0], which follows it. Both outcomes of that compare lead to the same place, so only
          // the read itself is modelled.
          const w = (idx === 0x10) ? uint16(this.skillEffectTimes[0].field_0x0) : uint16(this.relationTable[int16(idx)].field_0x0);
          if (w === 0) break;
          if (!(idx < 0x10)) break;
        }
      }
      if (idx < 0x10) {
        this.relationTable[int16(idx)].field_0x0 = int16(otherId);
        this.relationTable[int16(idx)].field_0x4 = relation | 0;
      }
      return otherId;
    }

    // Original: sub_4311c3 at 0x4311c3
    // Returns 3 for NULL, 0 for self, the stored value if present, 1 if absent.
    /** Return relation toward another player: 3 for none, 0 for self, stored or 1. */
    getRelation(otherPlayer: CPlayer | 0) {
      let idx = 0;
      if (otherPlayer === 0) {
        return 3;
      }
      if (otherPlayer === this) {
        return 0;
      }
      const otherId = otherPlayer.getObjectId();
      if (uint16(this.relationTable[0].field_0x0) === 0) {
        return 1;
      }
      for (;;) {
        if (uint16(this.relationTable[int16(idx)].field_0x0) === uint16(otherId)) {
          return this.relationTable[int16(idx)].field_0x4;
        }
        idx = (idx + 1) & 0xffff;
        // UNVERIFIED: the original reads past the end of relationTable here when idx == 0x10: the low word of
        // skillEffectTimes[0], which follows it. Both outcomes of that compare return 1, so only the read itself
        // is modelled.
        const w = (idx === 0x10) ? uint16(this.skillEffectTimes[0].field_0x0) : uint16(this.relationTable[int16(idx)].field_0x0);
        if (w === 0) {
          return 1;
        }
        if (!(idx < 0x10)) {
          return 1;
        }
      }
    }

    // Original: sub_431244 at 0x431244
    /** True if the player's favours allow opening this business type at its wealth level. */
    canOpenBusiness(businessType: any) {
      const rowOffset = Math.imul(businessType, 0x30);
      const rowAddr = (rowOffset + 0x4862dc) | 0;     // address of the read-only business-table dword
      let allowed;
      L: {
        if (ro_i32(rowAddr) === 0) {
          if (getBusinessValueTier(businessType) === 0) { allowed = 1; break L; }
        }
        if (ro_i32(rowAddr) === 0 && getBusinessValueTier(businessType) === 1 && this.hasFavoursFor(0x23) !== 0) { allowed = 1; break L; }
        if (ro_i32(rowAddr) === 0 && getBusinessValueTier(businessType) === 2 && this.hasFavoursFor(0x28) !== 0) { allowed = 1; break L; }
        if (ro_i32(rowAddr) === 1 && getBusinessValueTier(businessType) === 0 && this.hasFavoursFor(0x25) !== 0) { allowed = 1; break L; }
        if (ro_i32(rowAddr) === 1 && getBusinessValueTier(businessType) === 1 && this.hasFavoursFor(0x2a) !== 0) { allowed = 1; break L; }
        if (ro_i32(rowAddr) === 1 && getBusinessValueTier(businessType) === 2 && this.hasFavoursFor(0x30) !== 0) { allowed = 1; break L; }
        if (ro_i32(rowAddr) === 2 && getBusinessValueTier(businessType) === 0 && this.hasFavoursFor(0x2e) !== 0) { allowed = 1; break L; }
        if (ro_i32(rowAddr) === 2 && getBusinessValueTier(businessType) === 1 && this.hasFavoursFor(0x33) !== 0) { allowed = 1; break L; }
        if (ro_i32(rowAddr) === 2 && getBusinessValueTier(businessType) === 2 && this.hasFavoursFor(0x1f) !== 0) { allowed = 1; break L; }
        if (ro_i32(0x4862c8 + rowOffset) === 5) { allowed = 1; break L; }
        allowed = 0;
      }
      return (allowed < 1) ? 0 : 1;
    }

    // Original: sub_4313c6 at 0x4313c6
    /** Return the favour-point constant required for a business type and level. */
    getBusinessPolicePoints(businessType: any) {
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 0 && getBusinessValueTier(businessType) === 1) {
        return crtFtol(fromDouble(ro_f32(0x488414)));
      }
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 0 && getBusinessValueTier(businessType) === 2) {
        return crtFtol(fromDouble(ro_f32(0x488450)));
      }
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 1 && getBusinessValueTier(businessType) === 0) {
        return crtFtol(fromDouble(ro_f32(0x48842c)));
      }
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 1 && getBusinessValueTier(businessType) === 1) {
        return crtFtol(fromDouble(ro_f32(0x488468)));
      }
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 1 && getBusinessValueTier(businessType) === 2) {
        return crtFtol(fromDouble(ro_f32(0x4884b0)));
      }
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 2 && getBusinessValueTier(businessType) === 0) {
        return crtFtol(fromDouble(ro_f32(0x488498)));
      }
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 2 && getBusinessValueTier(businessType) === 1) {
        return crtFtol(fromDouble(ro_f32(0x4884d4)));
      }
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 2 && getBusinessValueTier(businessType) === 2) {
        return crtFtol(fromDouble(ro_f32(0x4883e4)));
      }
      return 0;
    }

    // Original: sub_431542
    // Slot i fires event code int32[8] 0x4887b4 = [7, 8, 9, 10, 11, 12, 13, 15] every int16[8] 0x4887d4 =
    // [28, 7, 7, 7, 7, 7, 7, 7] days, if the player has the favours for it. The case bodies of the original's
    // jump table (0x4887f4, indexed by code - 7) are ported inline.
    /** Fire periodic favour-unlocked effects (intel reports, conversions) whose intervals have elapsed. */
    runTimedSkillEffects() {
      // stack CPtr temporaries
      const neverTime = new CPtr();
      const delayTime = new CPtr();
      const nowTime = new CPtr();
      const dueTime = new CPtr();
      const nowTime2 = new CPtr();
      const storedTime = new CPtr();
      const nowTime3 = new CPtr();
      const exposeDelay = new CPtr();
      // char[0x100] stack buffers
      // UNVERIFIED: the original can overflow these 0x100-byte buffers (unbounded sprintf with names).
      const msgBuf7 = new Int8Array(0x100);
      const msgBuf8 = new Int8Array(0x100);
      const msgBuf9 = new Int8Array(0x100);
      const msgBuf10 = new Int8Array(0x100);
      const msgBuf11 = new Int8Array(0x100);
      const msgBuf13 = new Int8Array(0x100);
      const shareOut = localRef(0);          // float out-param of getMarketShare
      // int16 loop counter
      let slot = 7;
      do {
        const slotIdx = slot;
        const byteOff = slotIdx << 2;
        const codeAddr = 0x4887b4 + byteOff;     // address of the event-code entry
        if (this.hasFavoursFor(ro_i32(codeAddr)) !== 0) {
          let fire;
          const never = neverTime.setValue(-1).field_0x0;
          const lastTime = this.skillEffectTimes[slotIdx];
          if (isGameTimeEqual(lastTime.field_0x0, never) !== 0) {
            fire = true;
          } else {
            const now = this.world.copyGameTimeTo(nowTime).field_0x0;
            let t = getMinutesPerDay();
            const days = ro_i16(0x4887d4 + 2 * slotIdx);
            t = Math.imul(t, days) >>> 0;  // low dword of the unsigned product
            const delay = delayTime.setValue(t).field_0x0;
            t = addGameTime(lastTime.field_0x0, delay);
            const due = dueTime.setValue(t).field_0x0;
            fire = isUnsignedLess(due, now) !== 0;
          }
          if (fire) {
            const nowVal = this.world.copyGameTimeTo(nowTime2).field_0x0;
            this.skillEffectTimes[slotIdx].setValueAndCopyTo(storedTime, nowVal);
            const caseIdx = (ro_i32(codeAddr) - 7) | 0;
            if (ugt(caseIdx, 8)) {
              return;                       // the original returns a stale value here
            }
            // read-only jump table indexed by code - 7
            switch (ro_u32(0x4887f4 + 4 * caseIdx)) {
              case 0x431652: {
                // ---- code 7: update the relation of an illegal business of a random rival and report it ----
                const players = this.world.getCategoryList(2);
                if (uint16(players.field_0x4.getCount()) === 1) {
                  return;                   // the original returns a stale value here
                }
                let count = 0;
                let edi: any = 0;
                const rnd = ((clock() | 0) % 0x14 + 0x14) | 0;
                const skipCount = int16(rnd);
                if (skipCount > 0) {
                  do {
                    if (edi === 0) {
                      edi = players.seek(4, 0);
                    } else {
                      edi = players.seek(5, 0);
                    }
                    if (edi !== 0 && edi !== this) {
                      count = int16(count + 1);
                    }
                  } while (count < skipCount);
                }
                const buildings = this.world.getCategoryList(0);
                let item = buildings.seek(4, 0);
                if (item === 0) {
                  return;                   // the original returns a stale value here
                }
                for (;;) {
                  if (item.getKind() === 0 && item.getIllegalKind() !== 0 && item.getOwner() === edi) {
                    const o = item.getOwner();
                    if (o.isAlive() !== 0 && item.getRelation() !== 1) {
                      if (this.getRelation(item.getOwner()) === 1) {
                        playGameSound(0x15, 0);
                        item.updateRelation();
                        const owner = item.getOwner();
                        const name = owner.getName();
                        const fmt = G.data_4a0cc0.getString(0x14, 9);
                        sprintf(msgBuf7, fmt, name);
                        const pos = item.getPosition();
                        // the extra arguments are stale stack slots left by sprintf and playGameSound; postGameMessage
                        // reads only the first three
                        postGameMessage(0, pos, msgBuf7, msgBuf7, fmt, name, 0x15, 0);
                        return;             // the original returns a stale value here
                      }
                    }
                  }
                  item = buildings.seek(5, 0);
                  if (item === 0) {
                    return;                 // the original returns a stale value here
                  }
                }
              }
              case 0x431744: {
                // ---- code 8: report every rival's cash ----
                const edi = this.world.getCategoryList(2);
                let item = edi.seek(4, 0);
                playGameSound(0x15, 0);
                if (item === 0) {
                  return;                   // the original returns a stale value here
                }
                for (;;) {
                  if (item !== this && item.isAlive() !== 0) {
                    // read-only dword 0xffffffff
                    const noPos8 = ro_i32(0x4887e4);
                    const numStr = formatNumberWithSpaces(item.getCash());
                    const name = item.getName();
                    const fmt = G.data_4a0cc0.getString(0x14, 0xa);
                    sprintf(msgBuf8, fmt, name, numStr);
                    // the extra arguments are stale stack slots left by sprintf; postGameMessage reads only the first three
                    postGameMessage(0, noPos8, msgBuf8, msgBuf8, fmt, name, numStr);
                  }
                  item = edi.seek(5, 0);
                  if (item === 0) {
                    return;                 // the original returns a stale value here
                  }
                }
              }
              case 0x4317ec: {
                // ---- code 9: report every rival's net income ----
                const edi = this.world.getCategoryList(2);
                let item = edi.seek(4, 0);
                playGameSound(0x15, 0);
                if (item === 0) {
                  return;                   // the original returns a stale value here
                }
                for (;;) {
                  if (item !== this && item.isAlive() !== 0) {
                    // read-only dword 0xffffffff
                    const noPos9 = ro_i32(0x4887e8);
                    const numStr = formatNumberWithSpaces(item.getNetIncome());
                    const name = item.getName();
                    const fmt = G.data_4a0cc0.getString(0x14, 0xb);
                    sprintf(msgBuf9, fmt, name, numStr);
                    // the extra arguments are stale stack slots left by sprintf; postGameMessage reads only the first three
                    postGameMessage(0, noPos9, msgBuf9, msgBuf9, fmt, name, numStr);
                  }
                  item = edi.seek(5, 0);
                  if (item === 0) {
                    return;                 // the original returns a stale value here
                  }
                }
              }
              case 0x431894: {
                // ---- code 10: report every rival's gang size ----
                const playerList = this.world.getCategoryList(2);
                let rival = playerList.seek(4, 0);
                playGameSound(0x15, 0);
                if (rival === 0) {
                  return;                   // the original returns a stale value here
                }
                for (;;) {
                  const player = rival;
                  if (player !== this && player.isAlive() !== 0) {
                    let gangSize = 0;
                    const edi = this.world.getCategoryList(1);
                    let item = edi.seek(4, 0);
                    if (item !== 0) {
                      do {
                        if (item.isAlive() !== 0 && item.getUnitType() !== 7 &&
                            item.getOwner() === rival) {
                          gangSize = int16(gangSize + 1);
                        }
                        item = edi.seek(5, 0);
                      } while (item !== 0);
                    }
                    // read-only dword 0xffffffff
                    const noPos10 = ro_i32(0x4887ec);
                    const gangCount = gangSize;
                    const name = rival.getName();
                    const fmt = G.data_4a0cc0.getString(0x14, 0xc);
                    sprintf(msgBuf10, fmt, name, gangCount);
                    // the extra arguments are stale stack slots left by sprintf; postGameMessage reads only the first three
                    postGameMessage(0, noPos10, msgBuf10, msgBuf10, fmt, name, gangCount);
                  }
                  rival = playerList.seek(5, 0);
                  if (rival === 0) {
                    return;                 // the original returns a stale value here
                  }
                }
              }
              case 0x431989: {
                // ---- code 11: report every rival's market share in a random category ----
                const edi = this.world.getCategoryList(2);
                let item = edi.seek(4, 0);
                playGameSound(0x15, 0);
                const category = ((clock() | 0) % 4 + 1) | 0;
                if (item === 0) {
                  return;                   // the original returns a stale value here
                }
                const catNameIdx = int16(category);
                for (;;) {
                  if (item !== this && item.isAlive() !== 0) {
                    // read-only dword 0xffffffff
                    const noPos11 = ro_i32(0x4887f0);
                    const p = item.getMarketShare(shareOut, category);
                    const dbl = toDouble(mul(fromDouble(p.get()), fromDouble(ro_f32(0x48879c))));
                    const name = item.getName();
                    const str = G.data_4a139c[catNameIdx];
                    const fmt = G.data_4a0cc0.getString(0x14, 0xd);
                    sprintf(msgBuf11, fmt, str, name, dbl);
                    // the extra arguments are stale stack slots left by sprintf (the double is one argument);
                    // postGameMessage reads only the first three
                    postGameMessage(0, noPos11, msgBuf11, msgBuf11, fmt, str, name, dbl);
                  }
                  item = edi.seek(5, 0);
                  if (item === 0) {
                    return;                 // the original returns a stale value here
                  }
                }
              }
              case 0x431a73: {
                // ---- code 13: expose a gangster of a random rival ----
                const players = this.world.getCategoryList(2);
                if (uint16(players.field_0x4.getCount()) === 1) {
                  return;                   // the original returns a stale value here
                }
                let count13 = 0;
                let edi: any = 0;
                const rnd = ((clock() | 0) % 0x14 + 0x14) | 0;
                const skip13 = int16(rnd);
                if (skip13 > 0) {
                  do {
                    if (edi === 0) {
                      edi = players.seek(4, 0);
                    } else {
                      edi = players.seek(5, 0);
                    }
                    if (edi !== 0 && edi !== this) {
                      count13 = int16(count13 + 1);
                    }
                  } while (count13 < skip13);
                }
                const units = this.world.getCategoryList(1);
                let item = units.seek(4, 0);
                if (item === 0) {
                  return;                   // the original returns a stale value here
                }
                for (;;) {
                  if (item.getKind() === 5 && item.getUnitType() !== 7 && item.isAlive() !== 0 &&
                      item.getHostObject() !== 0 && item.getOwner() === edi) {
                    const o = item.getOwner();
                    if (o.isAlive() !== 0 && item.getRelation() !== 1) {
                      if (this.getRelation(item.getOwner()) === 1) {
                        playGameSound(0x15, 0);
                        const delayMin = Math.imul(getBaseTimeInterval(), 0x1e);
                        const delayVal = exposeDelay.setValue(delayMin).field_0x0;
                        const nowVal13 = this.world.copyGameTimeTo(nowTime3).field_0x0;
                        const exposeUntil = addGameTime(nowVal13, delayVal);
                        item.setExposedTime(exposeUntil);
                        const unitOwner = item.getOwner();
                        const name = unitOwner.getName();
                        const fmt = G.data_4a0cc0.getString(0x14, 0xe);
                        sprintf(msgBuf13, fmt, name);
                        const pos = item.getPosition();
                        // the extra arguments are stale stack slots left by sprintf and playGameSound; postGameMessage
                        // reads only the first three
                        postGameMessage(0, pos, msgBuf13, msgBuf13, fmt, name, 0x15, 0);
                        return;             // the original returns a stale value here
                      }
                    }
                  }
                  item = units.seek(5, 0);
                  if (item === 0) {
                    return;                 // the original returns a stale value here
                  }
                }
              }
              case 0x431b80: {
                // ---- code 15: update the relation of a rival HQ and report it ----
                const edi = this.world.getCategoryList(0);
                let item = edi.seek(4, 0);
                while (item !== 0) {
                  if (item.getKind() === 9 && item.getRelation() !== 1 &&
                      this.getRelation(item.getOwner()) === 1) {
                    playGameSound(0x15, 0);
                    item.updateRelation();
                    const fmt = G.data_4a0cc0.getString(0x14, 0x10);
                    const pos = item.getPosition();
                    // the extra arguments are stale stack slots left by playGameSound; postGameMessage reads only the
                    // first three
                    postGameMessage(0, pos, fmt, 0x15, 0);
                    return;                 // the original returns a stale value here
                  }
                  item = edi.seek(5, 0);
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
    // The count is incremented as a 16-bit value.
    /** Return 1 plus number of owned buildings of business kind 4 (HQ-capable). */
    countBases() {
      let count = 1;
      const list = this.world.getCategoryList(0);
      let entry = list.seek(4, 0);
      while (entry !== 0) {
        if (entry.getKind() === 0 && entry.getBusinessCategory() === 4 && entry.getOwner() === this) {
          count = setLo16(count, count + 1);      // 16-bit; upper half kept
        }
        entry = list.seek(5, 0);
      }
      return count;
    }

    // Original: sub_431e63 at 0x431e63
    /** Return the player's HQ building, using and refreshing the cached HQ id. */
    findHeadquarters() {
      // getObjectById reads only the low 16 bits of the id
      const world = this.world;
      let hq = world.getObjectById(this.cachedHqId);
      if (hq !== 0 && hq.isAlive() !== 0 && hq.getOwner() === this) {
        if (hq.getCurrentCommand() === 0) {
          return hq;
        }
        const esi = hq.getCurrentCommand();
        if ((esi.getFactoryId() & 0xff) === 0x16) {
          return hq;
        }
      }
      const esi = this.world.getCategoryList(0);
      hq = esi.seek(4, 0);
      let found = false;
      while (hq !== 0) {
        if (hq.getOwner() === this && hq.getKind() === 9) {
          if (hq.getCurrentCommand() === 0) { found = true; break; }
          const o = hq.getCurrentCommand();
          if ((o.getFactoryId() & 0xff) === 0x16) { found = true; break; }
        }
        hq = esi.seek(5, 0);
      }
      if (!found) {
        hq = esi.seek(4, 0);
        while (hq !== 0) {
          if (hq.getOwner() === this && hq.getKind() === 0 && hq.getBusinessCategory() === 4) {
            if (hq.getCurrentCommand() === 0) { found = true; break; }
            const o = hq.getCurrentCommand();
            if ((o.getFactoryId() & 0xff) === 0x16) { found = true; break; }
          }
          hq = esi.seek(5, 0);
        }
        if (!found) {
          return 0;
        }
      }
      this.cachedHqId = hq.getObjectId() & 0xffff;
      return hq;
    }

    // Original: sub_431fb4 at 0x431fb4
    // Returns the building's object id.
    /** Cache the given building's id as the player's HQ. */
    setHeadquarters(building: any) {
      const hqId = building.getObjectId();
      this.cachedHqId = hqId & 0xffff;
      return hqId;
    }

    // Original: sub_431fd3 at 0x431fd3
    // menu and reserved are not read.
    /** Populate HQ recruit buttons with affordable unit types and price labels. */
    fillRecruitMenu(menu: CTileSet, reserved: number) {
      // UNVERIFIED: the original can overflow this 0x98-byte stack buffer (unbounded sprintf).
      const msgBuffer = new Int8Array(0x98);
      const progressRef = localRef(0);            // float out-param of getRecruitProgress
      let button = 6;
      do {
        clearGameHudButton(button);
        button = (button + 1) | 0;
      } while (ult(button, 0x12));
      if (this.findHeadquarters() === 0) {
        return;                             // the original returns a stale value here
      }
      const p = this.getRecruitProgress(progressRef);
      const sw = fcomSW(fromDouble(p.get()), fromInt32(0));
      if ((sw & 0x100) === 0) {             // C0 clear: not below 0
        return;                             // the original returns a stale value here
      }
      if ((sw & 0x400) !== 0) {             // C2 set: unordered
        return;                             // the original returns a stale value here
      }
      let priceText = formatNumberWithSpaces(ro_i32(0x48850c));
      let fmt = G.data_4a0cc0.getString(0x14, 0x11);
      sprintf(msgBuffer, fmt, priceText);
      setGameHudButton(0, 6, 0x3a, msgBuffer, 0x62);
      if (this.hasFavoursFor(0) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x488270)));
        priceText = formatNumberWithSpaces(ro_i32(0x488540));
        fmt = G.data_4a0cc0.getString(0x14, 0x12);
        sprintf(msgBuffer, fmt, priceText, dbl);
        setGameHudButton(1, 7, 0x3c, msgBuffer, 0x67);
      }
      if (this.hasFavoursFor(6) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x4882b8)));
        priceText = formatNumberWithSpaces(ro_i32(0x488574));
        fmt = G.data_4a0cc0.getString(0x14, 0x13);
        sprintf(msgBuffer, fmt, priceText, dbl);
        setGameHudButton(2, 8, 0x3e, msgBuffer, 0x74);
      }
      if (this.hasFavoursFor(4) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x4882a0)));
        priceText = formatNumberWithSpaces(ro_i32(0x4885a8));
        fmt = G.data_4a0cc0.getString(0x14, 0x14);
        sprintf(msgBuffer, fmt, priceText, dbl);
        setGameHudButton(3, 9, 0x34, msgBuffer, 0x72);
      }
      if (this.hasFavoursFor(1) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x48827c)));
        priceText = formatNumberWithSpaces(ro_i32(0x4885dc));
        fmt = G.data_4a0cc0.getString(0x14, 0x15);
        sprintf(msgBuffer, fmt, priceText, dbl);
        setGameHudButton(4, 0xa, 0x40, msgBuffer, 0x73);
      }
      if (this.hasFavoursFor(2) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x488288)));
        priceText = formatNumberWithSpaces(ro_i32(0x4886ac));
        fmt = G.data_4a0cc0.getString(0x14, 0x16);
        sprintf(msgBuffer, fmt, priceText, dbl);
        setGameHudButton(5, 0xb, 0x9b6, msgBuffer, 0x6c);
      }
      if (this.hasFavoursFor(3) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x488294)));
        priceText = formatNumberWithSpaces(ro_i32(0x4886e0));
        fmt = G.data_4a0cc0.getString(0x14, 0x17);
        sprintf(msgBuffer, fmt, priceText, dbl);
        setGameHudButton(6, 0xc, 0xab2, msgBuffer, 0x6b);
      }
      if (this.hasFavoursFor(5) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x4882ac)));
        priceText = formatNumberWithSpaces(ro_i32(0x488610));
        fmt = G.data_4a0cc0.getString(0x14, 0x18);
        sprintf(msgBuffer, fmt, priceText, dbl);
        setGameHudButton(7, 0xd, 0xae7, msgBuffer, 0x63);
      }
      if (this.hasFavoursFor(0x13) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x488354)));
        priceText = formatNumberWithSpaces(ro_i32(0x488748));
        fmt = G.data_4a0cc0.getString(0x14, 0x19);
        sprintf(msgBuffer, fmt, priceText, dbl);
        setGameHudButton(8, 0xe, 0xd8b, msgBuffer, 0x69);
      }
      return;                               // the original returns a stale value here
    }

    // Original: sub_432384 at 0x432384
    // -1.0f is the read-only float at 0x488818.
    /** Write HQ's current recruit command progress to out, or -1 if none; return out. */
    getRecruitProgress(out: Ref) {
      const progressRef = localRef(0);            // float out-param of getProgress
      const hq = this.findHeadquarters();
      if (hq !== 0) {
        const command = hq.getCurrentCommand();
        if (command !== 0) {
          if ((command.getFactoryId() & 0xff) === 0x16) {
            const p = command.getProgress(progressRef);
            out.set(toFloat32(fromDouble(p.get())));
            return out;
          }
        }
      }
      out.set(toFloat32(fromDouble(ro_f32(0x488818))));
      return out;
    }

    // Original: sub_4323f0
    // slot is read as int16. The case bodies of the original's jump table (0x48881c) are ported inline.
    /** Post a recruit command on the HQ for the unit type of recruit-menu slot 0..8. */
    orderRecruit(slot: any) {
      let res = this.isAlive();
      if (res === 0) {
        return res;
      }
      res = this.findHeadquarters();
      if (res === 0) {
        return res;
      }
      const hq = this.findHeadquarters();
      const slotIdx = int16(slot);
      if (ugt(slotIdx, 8)) {
        return hq;
      }
      // read-only jump table; every case issues a CRecruitCommand for one unit type id
      let id;
      switch (ro_u32(0x48881c + 4 * slotIdx)) {
        case 0x432439: id = 0; break;
        case 0x432466: id = 1; break;
        case 0x432493: id = 2; break;
        case 0x4324c0: id = 3; break;
        case 0x4324ed: id = 4; break;
        case 0x43251a: id = 8; break;
        case 0x432544: id = 9; break;
        case 0x43256e: id = 5; break;
        case 0x432598: id = 0xb; break;
      }
      let cmd = new CRecruitCommand().initRecruitCommand(this.world, hq, id);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_4325c7 at 0x4325c7
    // now < rumourStartTime + 2 weeks (signed).
    /** True while the blackmail rumour (income x0.7) is within its duration. */
    isRumourActive() {
      const timePtr = new CPtr();
      const gameTime = this.world.copyGameTimeTo(timePtr);
      const now = gameTime.getValue();
      const weekMinutes = getMinutesPerWeek();
      const endTime = (this.rumourStartTime + 2 * weekMinutes) | 0;
      return ((now | 0) < endTime) ? 1 : 0;
    }

    // Original: sub_432608 at 0x432608
    // now < investigationStartTime + 2 weeks (signed).
    /** True while the mayor's investigation (income x0.85) is within its duration. */
    isInvestigationActive() {
      const timePtr = new CPtr();
      const gameTime = this.world.copyGameTimeTo(timePtr);
      const now = gameTime.getValue();
      const weekMinutes = getMinutesPerWeek();
      const endTime = (this.investigationStartTime + 2 * weekMinutes) | 0;
      return ((now | 0) < endTime) ? 1 : 0;
    }

    // Original: sub_432650 at 0x432650
    // now < fbiRaidStartTime + 30 base time intervals (signed).
    /** True while the FBI raid period (1800 ticks) has not expired. */
    isFbiRaidActive() {
      const timePtr = new CPtr();
      const gameTime = this.world.copyGameTimeTo(timePtr);
      const now = gameTime.getValue();
      let raidEnd = Math.imul(getBaseTimeInterval(), 0x1e);
      raidEnd = (raidEnd + this.fbiRaidStartTime) | 0;
      return ((now | 0) < raidEnd) ? 1 : 0;
    }

    // Original: sub_432691 at 0x432691
    // *out = clamp((double)(uint32)(now - fbiRaidStartTime) / (double)(uint32)(30 base time intervals), 0, 1).
    /** Write fraction (0..1) of the FBI raid period elapsed to out; return out. */
    getFbiRaidProgress(out: any) {
      const timePtr = new CPtr();
      const gameTime = this.world.copyGameTimeTo(timePtr);
      let elapsed = gameTime.getValue();
      elapsed = (elapsed - this.fbiRaidStartTime) | 0;
      // (double)(uint32)elapsed
      let st0 = crtLoadDouble(crtUint32ToDouble(elapsed));
      let ratio = toDouble(st0);
      const sw1 = fcomSW(st0, fromInt32(0));
      if (!((sw1 & 0x100) === 0) && !((sw1 & 0x400) !== 0)) {
        out.set(toDouble(fromInt32(0)));
        return out;
      }
      const raidDuration = Math.imul(getBaseTimeInterval(), 0x1e);
      st0 = crtLoadDouble(crtUint32ToDouble(raidDuration));
      st0 = div(fromDouble(ratio), st0);
      ratio = toDouble(st0);
      // 1.0 vs ratio
      const sw2 = fcomSW(fromInt32(1), fromDouble(ratio));
      if (!((sw2 & 0x100) === 0) && !((sw2 & 0x400) !== 0)) {
        out.set(toDouble(fromInt32(1)));
        return out;
      }
      out.set(toDouble(fromDouble(ratio)));
      return out;
    }

    // Original: sub_432723 at 0x432723
    // Shows a message, then rumourStartTime = now; returns now.
    /** Announce blackmail rumour about this player and timestamp its start. */
    startBlackmailRumour() {
      // UNVERIFIED: the original can overflow this 0x100-byte stack buffer (unbounded sprintf).
      const msgBuf = new Int8Array(0x100);
      const nowPtr = new CPtr();
      playGameSound(0x15, 0);
      const msgPos = ro_i32(0x488840);         // read-only dword 0xffffffff
      const name = this.getName();
      const fmt = G.data_4a0cc0.getString(0x14, 0x1a);
      sprintf(msgBuf, fmt, name);
      // the extra arguments are stale stack slots left by sprintf and playGameSound; postGameMessage reads only
      // the first three
      postGameMessage(0, msgPos, msgBuf, msgBuf, fmt, name, 0x15, 0);
      const nowRef = this.world.copyGameTimeTo(nowPtr);
      const now = nowRef.getValue();
      this.rumourStartTime = now | 0;
      return now;
    }

    // Original: sub_432793 at 0x432793
    // Posts message 0x14/0x1b, then investigationStartTime = now.
    /** Announce mayor's investigation of this player and timestamp its start. */
    startInvestigation() {
      const msgPos = ro_u32(0x488844);
      const msgBuf = new Int8Array(0x100);   // stack char buffer
      const nowPtr = new CPtr();
      const name = this.getName();
      const fmt = G.data_4a0cc0.getString(0x14, 0x1b);
      sprintf(msgBuf, fmt, name);
      postGameMessage(0, msgPos, msgBuf);
      const nowRef = this.world.copyGameTimeTo(nowPtr);
      const now = nowRef.getValue();
      this.investigationStartTime = now | 0;
      return now;
    }

    // Original: sub_432800 at 0x432800
    // Posts message 0x14/0x1c, then every living unit except money collectors (type 7) of this player loses its owner with a 30% roll
    // (sound 0x2c first if this is the local player).
    /** Announce player was a snitch; each owned gangster defects with 30% chance. */
    exposeAsSnitch() {
      const msgParam = ro_u32(0x488848);
      const msgBuffer = new Int8Array(0x100);   // stack char buffer
      const name = this.getName();
      const fmt = G.data_4a0cc0.getString(0x14, 0x1c);
      sprintf(msgBuffer, fmt, name);
      postGameMessage(0, msgParam, msgBuffer);
      const list = this.world.getCategoryList(1);
      let entry = list.seek(4, 0);
      if (entry !== 0) {
        do {
          if (entry.isAlive() !== 0 && entry.getUnitType() !== 7 && entry.getOwner() === this) {
            if (int16(randomBelow(0x64)) < 0x1e) {
              if (this.world.getLocalPlayer() === this) {
                playGameSound(0x2c, 0);
              }
              entry.setOwner(0);
            }
          }
          entry = list.seek(5, 0);
        } while (entry !== 0);
      }
      return entry;
    }

    // Original: sub_4328e7 at 0x4328e7
    // Posts message 0x14/0x1d. Units: like exposeAsSnitch with a 50% roll and sound 0x2d. Buildings: every
    // business (getKind() == 0) of this player loses its owner with a 25% roll.
    /** Announce player's death; gangsters defect 50%, businesses lost 25% each. */
    announceDeath() {
      const msgParam = ro_u32(0x48884c);
      const msgBuffer = new Int8Array(0x100);   // stack char buffer
      const name = this.getName();
      const fmt = G.data_4a0cc0.getString(0x14, 0x1d);
      sprintf(msgBuffer, fmt, name);
      postGameMessage(0, msgParam, msgBuffer);
      let list = this.world.getCategoryList(1);
      let entry = list.seek(4, 0);
      if (entry !== 0) {
        do {
          if (entry.isAlive() !== 0 && entry.getUnitType() !== 7 && entry.getOwner() === this) {
            if (int16(randomBelow(0x64)) < 0x32) {
              if (this.world.getLocalPlayer() === this) {
                playGameSound(0x2d, 0);
              }
              entry.setOwner(0);
            }
          }
          entry = list.seek(5, 0);
        } while (entry !== 0);
      }
      list = this.world.getCategoryList(0);
      entry = list.seek(4, 0);
      if (entry !== 0) {
        do {
          if (entry.getKind() === 0 && entry.getOwner() === this) {
            if (int16(randomBelow(0x64)) < 0x19) {
              entry.setOwner(0);
            }
          }
          entry = list.seek(5, 0);
        } while (entry !== 0);
      }
      return entry;
    }

    // Original: sub_432a35 at 0x432a35
    /** Timestamp the start of an FBI raid on this player. */
    startFbiRaid() {
      const nowPtr = new CPtr();
      const nowRef = this.world.copyGameTimeTo(nowPtr);
      const now = nowRef.getValue();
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
          result = crtFtol(mul(fromInt32(totals[idx]), fromDouble(ro_f64(0x488850))));
          totals[idx] = result;
        }
        category = (category + 1) & 0xffff;
      } while (category < 5);
      // the original returns the last crtFtol result (i = 4)
      return result;
    }

    // Original: sub_432b50 at 0x432b50
    getKind() {
      return 6;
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
    // The name is a char[0x64].
    /** Return pointer to the player's name string. */
    getName() {
      return this.playerName;
    }

    // Original: sub_432bc0 at 0x432bc0
    /** Copy up to 100 chars into the player's name. */
    setName(name: Int8Array) {
      const copied = strncpy(this.playerName, name, 0x64);
      return copied;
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
    /** Write the player's market share for a business category to out; return out. */
    getMarketShare(out: Ref, category: number) {
      const st0 = fromDouble(this.categoryMarketShare[category]);
      out.set(toFloat32(st0));
      return out;
    }

    // Original: sub_432cc0 at 0x432cc0
    /** Return the player's income for a business category. */
    getCategoryIncome(category: number) {
      return this.categoryIncome[category];
    }

    // Original: sub_432ce0 at 0x432ce0
    /** Write the income multiplier for a business category to out; return out. */
    getCategoryMultiplier(out: Ref, category: number) {
      const st0 = fromDouble(this.categoryIncomeMultiplier[category]);
      out.set(toFloat32(st0));
      return out;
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
    /** Write the favour points accumulated with a body to out; return out. */
    getFavourPoints(out: Ref, body: number) {
      const st0 = fromDouble(this.favourPoints[body]);
      out.set(toFloat32(st0));
      return out;
    }

    // Original: sub_432d40 at 0x432d40
    /** Set the favour points accumulated with a body. */
    setFavourPoints(body: any, points: any) {
      const st0 = fromDouble(points);           // a float32 value; exact
      this.favourPoints[body] = toFloat32(st0);
      return body;
    }

    // Original: sub_432d60 at 0x432d60
    /** Set the cumulative money bribed to a body. */
    setBribeTotal(body: any, amount: any) {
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
    setMessageGroup(group: any) {
      const group16 = int16(group);
      this.messageGroup = group16;
      return group16;                              // the original returns only 16 defined bits
    }

    // Original: sub_4305a0 at 0x4305a0
    // index is read as int16.
    /** Constructor (CPlayer). */
    initPlayer(cash: number, CWorld: CWorld, index: number): any {
      this.initGameObjectDefault();                                    // CGameObject ctor
      this.cash = cash | 0;
      this.netIncome = 0;
      this.grossIncome = 0;
      this.salaryExpenses = 0;
      this.totalPropertyValue = 0;
      // construct the 8 CPtr skill-effect timestamps
      crtVecCtor(this.skillEffectTimes, 4, 8, 0x4208f0, 0);
      setClass(this, CPlayer);
      // six string-table lookups (group 0x14, idx 3..8) into the char*[6] global 0x4a139c
      G.data_4a139c[0] = G.data_4a0cc0.getString(0x14, 3);
      G.data_4a139c[1] = G.data_4a0cc0.getString(0x14, 4);
      G.data_4a139c[2] = G.data_4a0cc0.getString(0x14, 5);
      G.data_4a139c[3] = G.data_4a0cc0.getString(0x14, 6);
      G.data_4a139c[4] = G.data_4a0cc0.getString(0x14, 7);
      G.data_4a139c[5] = G.data_4a0cc0.getString(0x14, 8);
      strcpy(this.playerName, 0x488794);
      this.world = CWorld;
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
      this.bribeShares[0] = toFloat32(fromDouble(ro_f32(0x48879c)));
      i = 0;
      do {
        this.relationTable[int16(i)].field_0x0 = 0;
        i = (i + 1) & 0xffff;
      } while (i < 0x10);
      i = 0;
      const initPtr = new CPtr();
      const outPtr = new CPtr();
      do {
        const minusOne = initPtr.setValue(-1);
        this.skillEffectTimes[int16(i)].setValueAndCopyTo(outPtr, minusOne.value);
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
      this.cachedHqId = 0xea61;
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

