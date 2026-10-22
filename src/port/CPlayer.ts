// CPlayer — vtable 0x488858, size 0x1d4, base CGameObject.
// Part 1: ctor, finances, scheduled events, recompute, requirement tables, relation table
// (sub_4305a0 .. sub_4311c3). Faithful port; see docs/specs/structs/_conventions.md.
//
//
// Iterator idiom (§7a stack-sharing): `push 0; push 4; push N; ecx = world; call sub_43aef0` — sub_43aef0
// pops only N (ret 4); the dwords 4 and 0 stay on the stack and are the stack args of the list call
// [vt+0] that follows (_abi.md §8 proven: sub_4308f0 0x43090c). Ported as it.vtable[0x0](it, 4, 0).
//
// CPlayer (part 2) — vtable 0x488858, base CGameObject, size 0x1d4.
// Strict port of: sub_431244, sub_4313c6, sub_431542, sub_431df3, sub_431e63, sub_431fb4,
// sub_431fd3, sub_432384, sub_4323f0 (with its jump-table fragments sub_432439, sub_432466, sub_432493,
// sub_4324c0, sub_4324ed, sub_43251a, sub_432544, sub_43256e, sub_432598 ported inline), sub_4325c7,
// sub_432608, sub_432650, sub_432691, sub_432723.
//
// Layout used: world (+0x8) world (CWorld), cachedHqId (+0xce) u16 cached HQ id,
// fbiRaidStartTime (+0x120) / investigationStartTime (+0x124) / rumourStartTime (+0x128) i32 game-time stamps, skillEffectTimes (+0x1b0) CPtr[8] ({ field_0x0 }, X3).
// Read-only image data (_globals.md, mutable: false), verified against Capone.EXE:
//   0x4862c8 / 0x4862dc  business table, stride 0x30 (dwords at +0x0 and +0x14 of each entry)
//   0x4887b4  int32[8] event codes = [7, 8, 9, 10, 11, 12, 13, 15]
//   0x4887d4  int16[8] intervals   = [28, 7, 7, 7, 7, 7, 7, 7]
//   0x4887e4 / 0x4887e8 / 0x4887ec / 0x4887f0 / 0x488840  dword 0xffffffff (message colour/position arg)
// Jump tables (image dwords, verified against Capone.EXE):
//   0x4887f4 (sub_431542, index = code - 7, 9 entries) = [0x431652, 0x431744, 0x4317ec, 0x431894, 0x431989,
//            0x431c00, 0x431a73, 0x431c00, 0x431b80]
//   0x48881c (sub_4323f0, index = (int16)s0, 9 entries) = [0x432439, 0x432466, 0x432493, 0x4324c0, 0x4324ed,
//            0x43251a, 0x432544, 0x43256e, 0x432598]
// Mutable globals: G.data_4a0cc0 (CStringTable, `mov ecx, 0x4a0cc0`), G.data_4a139c (char*[6], set by the ctor).
// sub_43aef0(world, n) returns the CObList world+0x1a+n*0x14; its slot 0 is the list walk (4 = first,
// 5 = next). Its callers push 0 and 4 before the list index; sub_43aef0 pops only the index, so 4 and 0
// are the stack args of the following `call [edx]` (§7a stack-sharing, _abi.md §8).
//
// CPlayer — vtable 0x488858, base CGameObject, size 0x1d4 (Players.md §1 "CPlayer"), part 3:
// slots 0x10c..0x11c and the small getters/setters 0x432b50..0x432da0.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_f64, ro_i16, ro_i32, ro_u32 } from "../runtime/image.js";
import { i16, lo16s, lo16u, localRef, setLo16, ugt, ult, unported, urem32 } from "../runtime/mem.js";
import { add, div, fcomSW, fromDouble, fromInt32, mul, sub, toDouble, toFloat32 } from "../runtime/x87.js";
import { CCommand_Id22, CGameObject, CPtr, randomBelow, setClass } from "./classes.ts";
import { clock, crtFtol, crtLoadDouble, crtUint32ToDouble, crtVecCtor, sprintf, strcpy, strncpy } from "./crt.js";
import { getMinutesPerWeek } from "./free_402000.js";
import { addGameTime } from "./free_402d20.js";
import { formatNumberWithSpaces, hideBannerText, playGameSound, postGameMessage, readTickCount, showBannerText } from "./free_407e51.js";
import { getBaseTimeInterval } from "./free_40f126.js";
import { getBusinessValueTier, getMinutesPerDay, isUnsignedLess } from "./free_41bf1c.js";
import { isGameTimeEqual, lookupStepTable } from "./free_42ff42.js";
import { clearGameHudButton, setGameHudButton } from "./free_433b20.js";
// </imports>

// vtable 0x488858
export class CPlayer extends CGameObject {
    // Original: sub_430790 at 0x430790
    // vtable slot +0x68 (add income): thiscall (this, s0 = amount), ret 4 (0x430859). Returns the adjusted amount.
    /** Add income to cash after diverting bribe shares into per-body bribe totals and favour points. */
    addIncome(amount: any): any {
      let arg: any = amount | 0;                                   // [ebp+0x8]
      const net = this.netIncome;
      if (net > 0) {
        const bribePool = crtFtol(mul(div(fromInt32(net), fromInt32(this.grossIncome)), fromInt32(arg)));
        let remaining: any = bribePool;
        let category: any = 1;                                      // the loop starts at category 1
        const poolF32 = toFloat32(fromInt32(bribePool));
        let leftover: any;
        do {
          const i = i16(category);
          // ecx <<= 2
          this.bribeTotals[i] = crtFtol(add(div(mul(fromDouble(this.bribeShares[i]), fromDouble(poolF32)),
            fromDouble(ro_f32(0x48879c))), fromInt32(this.bribeTotals[i])));
          this.favourPoints[i] = toFloat32(add(div(div(mul(fromDouble(this.bribeShares[i]), fromDouble(poolF32)),
            fromDouble(ro_f32(0x48879c))), fromInt32(ro_i32(0x488254 + (i << 2)))), fromDouble(this.favourPoints[i])));
          leftover = crtFtol(sub(fromInt32(remaining), div(mul(fromDouble(this.bribeShares[i]), fromDouble(poolF32)),
            fromDouble(ro_f32(0x48879c)))));
          remaining = leftover;
          category = (category + 1) & 0xffff;
        } while (category < 0x5);
        arg = (arg - bribePool) | 0;
        arg = (arg + leftover) | 0;
      }
      this.cash = (this.cash + arg) | 0;
      return arg;
    }

    // Original: sub_430860 at 0x430860
    // vtable slot +0x6c (spend): thiscall (this, s0 = amount), ret 4 (0x4308e8). Returns old cash - new cash.
    /** Deduct money from cash; triggers bankruptcy elimination when unaffordable; returns amount spent. */
    spendMoney(amount: any): any {
      const oldCash = this.cash;
      const msgPos = ro_i32(0x4887a4);
      let doSub: any;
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
          // add esp, 0x14 (cleans these 3 slots
          // and sub_408a92's 2; those 2 lie beneath as slots 3..4, sub_408a70 reads only s0..s2)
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
    // vtable slot +0xd8: fastcall (this), plain ret. 1 if the player owns a list-1 object whose vt+0x18c != 7.
    /** True if the player owns any unit that is not a Cadillac (type 7). */
    hasGangsters(): any {
      const list = this.world.getCategoryList(1);
      let unit: any = list.seek(4, 0);
      if (unit === 0) {
        return 0;
      }
      do {
        if (unit.getOwner() === this) {
          if (unit.getUnitType() !== 0x7) {
            return 1;
          }
        }
        unit = list.seek(5, 0);
      } while (unit !== 0);
      return 0;
    }

    // Original: sub_430951 at 0x430951
    // vtable slot +0x70 (can-afford): thiscall (this, s0 = amount), ret 4. (cash - amount) >= -200000.
    /** True if cash minus amount stays at or above -200000. */
    canAfford(amount: any): any {
      let balance: any = (this.cash - amount) | 0;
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
    // vtable slot +0x24 (on add-to-world): fastcall (this), plain ret. Schedules events 0x64, 0x66, 0x67.
    onAddedToWorld(): any {
      // [ebp-4], register-local &world (+0x8)
      this.world.addToCategoryList(this, 2);
      const timePtr1 = new CPtr();                // [ebp-0x1c] stack CPtr (decision X2 / X3)
      const duePtr1 = new CPtr();                // [ebp-0x18]
      const timePtr2 = new CPtr();                // [ebp-0x14]
      const duePtr2 = new CPtr();                // [ebp-0x10]
      const timePtr3 = new CPtr();                 // [ebp-0xc]
      const duePtr3 = new CPtr();                 // [ebp-0x8]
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
      return this.world.scheduleEvent(this, 0x67, due3.value);   // eax of sub_43af10 is returned (0x430a3c: ret)
    }

    // Original: sub_430a40 at 0x430a40
    // vtable slot +0x28: fastcall (this), plain ret. +0x88 = 0.
    onRemovedFromWorld(): any {
      this.alive = 0;
      return this;
    }

    // Original: sub_430a58 at 0x430a58
    // vtable slot +0x2c (scheduled-event handler): thiscall (this, s0 = event code (word)), ret 4. Returns 1.
    onTimerEvent(eventCode: any): any {
      const code = lo16u(eventCode);
      if (code === 0x66) {
        let debt: any = this.cash;
        if (debt < 0) {
          debt = (-debt) | 0;
          const payment = crtFtol(div(fromInt32(debt), fromDouble(ro_f32(0x4887a8))));
          this.spendMoney(payment);
        }
        const intervalPtr = new CPtr();              // [ebp-0x28] stack CPtr (decision X2 / X3)
        const nowPtr = new CPtr();              // [ebp-0x2c]
        const duePtr = new CPtr();              // [ebp-0x24]
        const minutesPerWeek = getMinutesPerWeek();
        const q = ((minutesPerWeek >>> 0) / 0xa) >>> 0;
        const intervalRef = intervalPtr.setValue(q);
        const interval = intervalRef.value;                       // becomes sub_402d20's 2nd slot, _abi.md §8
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
        const intervalPtr2 = new CPtr();              // [ebp-0x1c] stack CPtr (decision X2 / X3)
        const nowPtr2 = new CPtr();              // [ebp-0x20]
        const duePtr2 = new CPtr();              // [ebp-0x18]
        const baseInterval = getBaseTimeInterval();
        const intervalRef2 = intervalPtr2.setValue(baseInterval);
        const interval = intervalRef2.value;                       // becomes sub_402d20's 2nd slot, _abi.md §8
        const nowRef2 = this.world.copyGameTimeTo(nowPtr2);
        const due2 = addGameTime(nowRef2.value, interval);
        const dueRef2 = duePtr2.setValue(due2);
        this.world.scheduleEvent(this, 0x64, dueRef2.value);
        return 1;
      }
      if (code === 0x67) {
        // [ebp-4], register-local &world (+0x8)
        if (this.world.getLocalPlayer() === this) {
          this.runTimedSkillEffects();                          // timed tech events
          const intervalPtr3 = new CPtr();            // [ebp-0x10] stack CPtr (decision X2 / X3)
          const nowPtr3 = new CPtr();            // [ebp-0x14]
          const duePtr3 = new CPtr();             // [ebp-0xc]
          const minutesPerDay = getMinutesPerDay();
          const intervalRef3 = intervalPtr3.setValue(minutesPerDay);
          const interval = intervalRef3.value;                    // becomes sub_402d20's 2nd slot, _abi.md §8
          const nowRef3 = this.world.copyGameTimeTo(nowPtr3);
          const due3 = addGameTime(nowRef3.value, interval);
          const dueRef3 = duePtr3.setValue(due3);
          this.world.scheduleEvent(this, 0x67, dueRef3.value);
        }
      }
      return 1;
    }

    // Original: sub_430bd0 at 0x430bd0
    // vtable slot +0x80: no-op, ret 0xc (0x430bd4). ecx is never read; as a vtable-slot target it takes ecx
    // first (§7a Q1; _abi.json vslot_ecx_added). s0..s2 are not read.
    /** Owner hook from a unit; local player refreshes target's relation cache for codes 1/2. */
    onUnitNotify(unit: any, code: any, target: any): any {
      return; // eax not set: original returns caller's stale eax (0x430bd4: ret 0xc; _abi.json returns "none")
    }

    // Original: sub_430bd7 at 0x430bd7
    // vtable slot +0x64: fastcall (this), plain ret. Returns +0x14 (net income of the last recompute).
    /** Return net income computed by the last economy recompute (+0x14). */
    getNetIncome(): any {
      return this.netIncome;
    }

    // Original: sub_430c30 at 0x430c30
    // vtable slot +0x5c (recompute finances and stats): fastcall (this), plain ret (0x430e43).
    // eax at return = cwde of the last sub_43c113 result (0x430e1c); nothing writes eax after it.
    /** Recompute income, salaries, net cash flow, per-category income, market share and multipliers. */
    recomputeEconomy(): any {
      let net: any = 0;
      let idx: any = 0;
      do {
        this.categoryIncome[i16(idx)] = 0;
        this.categoryBuildingCount[i16(idx)] = 0;
        idx = (idx + 1) & 0xffff;
      } while (idx < 0x5);
      this.salaryExpenses = 0;
      this.grossIncome = 0;
      let list: any = this.world.getCategoryList(1);
      let item: any = list.seek(4, 0);
      if (item !== 0) {
        // register/stack-local &salaryExpenses (+0x1c)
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
        // register/stack-local base pointers, Players.md §1 pointer-to-field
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
                  // UNVERIFIED: index ecx comes from vt+0x190; no range check in the original (literal index, §7b)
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
        // salaryExpenses (+0x1c) - cash
        this.salaryExpenses = crtFtol(sub(fromInt32(this.salaryExpenses), fromInt32(curCash)));
      }
      this.netIncome = net;
      const totals = new Int32Array(5);                   // [ebp-0x5c..-0x4c] local int32[5]
      idx = 0;
      do {
        totals[i16(idx)] = 0;
        idx = (idx + 1) & 0xffff;
      } while (idx < 0x5);
      const players = this.world.getCategoryList(2);
      item = players.seek(4, 0);
      if (item !== 0) {
        do {
          idx = 0;
          do {
            const cat = i16(idx);
            totals[cat] = (totals[cat] + item.getCategoryIncome(cat)) | 0;
            idx = (idx + 1) & 0xffff;
          } while (idx < 0x5);
          item = players.seek(5, 0);
        } while (item !== 0);
      }
      idx = 0;
      // stack-local base pointers
      do {
        const i = i16(idx);
        if (totals[i] < 0x4c4b40) {
          totals[i] = 0x4c4b40;
        }
        const total = totals[i];
        if (total !== 0) {
          this.categoryMarketShare[i] = toFloat32(div(fromInt32(this.categoryIncome[i]), fromInt32(total)));
        } else {
          this.categoryMarketShare[i16(idx)] = toFloat32(fromInt32(0));
        }
        // cdecl, st0 result
        const st0_a = lookupStepTable(0x4881cc, this.categoryBuildingCount[i]);
        const sharePct = crtFtol(mul(fromDouble(this.categoryMarketShare[i]), fromDouble(ro_f32(0x48879c))));
        // fstp tbyte [ebp-0x28] (st0_a kept as X87)
        const st0_b = lookupStepTable(0x4881f4, sharePct);
        // fld tbyte [ebp-0x28]
        this.categoryIncomeMultiplier[i] = toFloat32(mul(st0_b, st0_a));
        idx = (idx + 1) & 0xffff;
      } while (idx < 0x5);
      this.categoryIncomeMultiplier[0] = toFloat32(fromInt32(1));
      this.categoryIncomeMultiplier[4] = toFloat32(fromInt32(1));
      idx = 1;
      // register-local &world (+0x8)
      let level: any = 0;
      do {
        if (this.isRumourActive() !== 0) {
          this.categoryIncomeMultiplier[i16(idx)] = toFloat32(mul(fromDouble(ro_f32(0x4887ac)), fromDouble(this.categoryIncomeMultiplier[i16(idx)])));
        }
        if (this.isInvestigationActive() !== 0) {
          this.categoryIncomeMultiplier[i16(idx)] = toFloat32(mul(fromDouble(ro_f32(0x4887b0)), fromDouble(this.categoryIncomeMultiplier[i16(idx)])));
        }
        const catIdx = i16(idx);
        level = i16(this.world.getCategoryLevel(catIdx));
        this.categoryIncomeMultiplier[catIdx] = toFloat32(mul(fromDouble(ro_f32(0x485b7c + (level << 2))), fromDouble(this.categoryIncomeMultiplier[catIdx])));
        idx = (idx + 1) & 0xffff;
      } while (idx < 0x5);
      return level;
    }

    // Original: sub_430fc6 at 0x430fc6
    // vtable slot +0xb0: thiscall (this, s0 = float* out, s1 = float* out), ret 8 (0x431096). Two piecewise
    // lookups: table 0x48814c (8-byte {int32, float}) on +0x18, table 0x48817c on +0xa4[4] (+0xb4).
    // s0 / s1 are scalar out-params (mem.js ref/localRef, written with .set). Returns eax = [ecx+0x48817c] (0x431064).
    /** Piecewise-linear lookups: heat from gross income and relief from police bribes total. */
    getHeatFactors(incomeHeatOut: any, policeReliefOut: any): any {
      let tier: any = 0;
      let ecx: any = this.grossIncome;
      if (ecx > ro_i32(0x488154)) {
        // register-local compare base
        do {
          tier = i16(tier + 1);
          ecx = ro_i32(0x488154 + (i16(tier) << 3));
        } while (ecx < this.grossIncome);
      }
      ecx = i16(tier) << 3;
      let tierBase: any = ro_i32(0x48814c + ecx);
      let diff: any = (this.grossIncome - tierBase) | 0;
      let st0: any = mul(fromDouble(ro_f32(0x488158 + ecx)), fromInt32(diff));
      diff = (ro_i32(0x488154 + ecx) - tierBase) | 0;
      st0 = div(st0, fromInt32(diff));
      st0 = add(st0, fromDouble(ro_f32(0x488150 + ecx)));
      incomeHeatOut.set(toFloat32(st0));
      tier = 0;
      ecx = this.bribeTotals[4];
      if (ecx > ro_i32(0x488184)) {
        // register-local compare base
        do {
          tier = i16(tier + 1);
          ecx = ro_i32(0x488184 + (i16(tier) << 3));
        } while (ecx < this.bribeTotals[4]);
      }
      ecx = i16(tier) << 3;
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
    // vtable slot +0xb8 (requirement check): thiscall (this, s0 = requirement index), ret 4 (0x4310f3).
    // Table 0x488268: 12-byte entries {+0 int16 category, +4 int32 min level, +8 float min points}.
    /** True if bribe total and favour points for the action's body meet table 0x488268. */
    hasFavoursFor(actionId: any): any {
      const rowOffset = Math.imul(actionId, 0xc);
      const minTotal = ro_i32(0x48826c + rowOffset);
      const category = ro_i16(0x488268 + rowOffset);
      // UNVERIFIED: no range check in the original (literal index, §7b). Rows 0..0x35 of 0x488268 (0x488268..0x4884ef)
      // all hold category 1..4, inside the 5-element arrays; only an s0 > 0x35 (the bytes from 0x4884f0 on are other
      // data) would index past bribeTotals (+0xa4) / favourPoints (+0xb8).
      let result: any;
      if (minTotal > this.bribeTotals[category]) {
        result = 0;
      } else {
        // st0 = points vs st1 = table
        // CF = C0 clear
        const sw = fcomSW(fromDouble(this.favourPoints[category]), fromDouble(ro_f32(0x488270 + rowOffset)));
        if ((sw & 0x100) === 0) {
          result = 1;
        } else {
          result = 0;
        }
      }
      const cf = ult(result, 1) ? 1 : 0;
      result = ((0 - cf) + 1) | 0;
      return result;
    }

    // Original: sub_4310f6 at 0x4310f6
    // vtable slot +0xbc: thiscall (this, s0 = requirement index), ret 4. If vt+0xb8 passes, subtract the table's
    // points from +0xb8[category] and return 1; else 0.
    /** If requirements met, subtract the action's favour-point cost and return 1; else 0. */
    spendFavoursFor(actionId: any): any {
      if (this.hasFavoursFor(actionId) !== 0) {
        const rowOff = Math.imul(actionId, 0xc);
        const st0 = fromDouble(ro_f32(0x488270 + rowOff));
        const catIdx = ro_i16(0x488268 + rowOff);
        // st0 = m - st0
        // UNVERIFIED: no range check in the original (literal index, §7b). Rows 0..0x35 of 0x488268 all hold category
        // 1..4 (inside the 5-element favourPoints (+0xb8)); only an s0 > 0x35 would index past it.
        this.favourPoints[catIdx] = toFloat32(sub(fromDouble(this.favourPoints[catIdx]), st0));
        return 1;
      }
      return 0;
    }

    // Original: sub_431142 at 0x431142
    // vtable slot +0xdc (set relation): thiscall (this, s0 = other player, s1 = value), ret 8.
    // Table +0x130: 16 entries {+0 int16 id, +4 int32 value}, keyed by the other player's vt+8 id.
    // Return: on the NULL path eax is never written (stale); on every other path eax = the vt+8 result
    // (no instruction after 0x431156 writes eax).
    /** Store the relation value toward another player in the 16-entry table. */
    setRelation(otherPlayer: any, relation: any): any {
      let idx: any = 0;
      if (otherPlayer === 0) {
        return; // eax not set: original returns caller's stale eax (0x431184: ret 8)
      }
      const otherId = otherPlayer.getObjectId();
      if (lo16u(this.relationTable[0].field_0x0) !== 0) {
        for (;;) {
          if (lo16u(this.relationTable[i16(idx)].field_0x0) === lo16u(otherId)) {
            this.relationTable[i16(idx)].field_0x4 = relation | 0;
            return otherId;
          }
          idx = (idx + 1) & 0xffff;
          // UNVERIFIED: original reads past the end of relationTable (+0x130) here when bx == 0x10: the word at +0x1b0, i.e.
          // the low word of skillEffectTimes (+0x1b0)[0] (CPtr). Both outcomes of that compare reach 0x431164 (je, or
          // 0x4311a7 cmp bx, 0x10; jb not taken; jmp 0x431164), so only the read itself is modelled.
          const w = (idx === 0x10) ? lo16u(this.skillEffectTimes[0].field_0x0) : lo16u(this.relationTable[i16(idx)].field_0x0);
          if (w === 0) break;
          if (!(idx < 0x10)) break;
        }
      }
      if (idx < 0x10) {
        this.relationTable[i16(idx)].field_0x0 = lo16s(otherId);
        this.relationTable[i16(idx)].field_0x4 = relation | 0;
      }
      return otherId;
    }

    // Original: sub_4311c3 at 0x4311c3
    // vtable slot +0xe0 (get relation): thiscall (this, s0 = other player), ret 4.
    // Returns 3 for NULL, 0 for self, the stored value if present, 1 if absent.
    /** Return relation toward another player: 3 for none, 0 for self, stored or 1. */
    getRelation(otherPlayer: any): any {
      let idx: any = 0;
      if (otherPlayer === 0) {
        return 0x3;
      }
      if (otherPlayer === this) {
        return 0;
      }
      const otherId = otherPlayer.getObjectId();
      if (lo16u(this.relationTable[0].field_0x0) === 0) {
        return 0x1;
      }
      for (;;) {
        if (lo16u(this.relationTable[i16(idx)].field_0x0) === lo16u(otherId)) {
          return this.relationTable[i16(idx)].field_0x4;
        }
        idx = (idx + 1) & 0xffff;
        // UNVERIFIED: original reads past the end of relationTable (+0x130) here when bx == 0x10: the word at +0x1b0, i.e.
        // the low word of skillEffectTimes (+0x1b0)[0] (CPtr). Both outcomes of that compare reach 0x431201 (je, or
        // 0x43123c cmp bx, 0x10; jb not taken; jmp 0x431201), so only the read itself is modelled.
        const w = (idx === 0x10) ? lo16u(this.skillEffectTimes[0].field_0x0) : lo16u(this.relationTable[i16(idx)].field_0x0);
        if (w === 0) {
          return 0x1;
        }
        if (!(idx < 0x10)) {
          return 0x1;
        }
      }
    }

    // Original: sub_431244 at 0x431244
    // vtable slot +0xcc (business-type availability test); thiscall (this, s0 = business index), ret 4 (0x4313c3).
    /** True if the player's favours allow opening this business type at its wealth level. */
    canOpenBusiness(businessType: any): any {
      const rowOffset = Math.imul(businessType, 0x30);
      const rowAddr = (rowOffset + 0x4862dc) | 0;     // VA of the table dword (read-only image table, _globals.md 0x4862dc)
      let allowed: any;
      L: {
        if (ro_i32(rowAddr) === 0) {
          if (getBusinessValueTier(businessType) === 0) { allowed = 1; break L; }
        }
        if (ro_i32(rowAddr) === 0 && getBusinessValueTier(businessType) === 1 && this.hasFavoursFor(0x23) !== 0) { allowed = 1; break L; }
        if (ro_i32(rowAddr) === 0 && getBusinessValueTier(businessType) === 2 && this.hasFavoursFor(0x28) !== 0) { allowed = 1; break L; }
        // sub_4212c2 == 0 (test eax, eax; jne); vt+0xb8(0x25)
        if (ro_i32(rowAddr) === 1 && getBusinessValueTier(businessType) === 0 && this.hasFavoursFor(0x25) !== 0) { allowed = 1; break L; }
        if (ro_i32(rowAddr) === 1 && getBusinessValueTier(businessType) === 1 && this.hasFavoursFor(0x2a) !== 0) { allowed = 1; break L; }
        if (ro_i32(rowAddr) === 1 && getBusinessValueTier(businessType) === 2 && this.hasFavoursFor(0x30) !== 0) { allowed = 1; break L; }
        // sub_4212c2 == 0; vt+0xb8(0x2e)
        if (ro_i32(rowAddr) === 2 && getBusinessValueTier(businessType) === 0 && this.hasFavoursFor(0x2e) !== 0) { allowed = 1; break L; }
        if (ro_i32(rowAddr) === 2 && getBusinessValueTier(businessType) === 1 && this.hasFavoursFor(0x33) !== 0) { allowed = 1; break L; }
        if (ro_i32(rowAddr) === 2 && getBusinessValueTier(businessType) === 2 && this.hasFavoursFor(0x1f) !== 0) { allowed = 1; break L; }
        if (ro_i32(0x4862c8 + rowOffset) === 5) { allowed = 1; break L; }
        allowed = 0;
      }
      return ult(allowed, 1) ? 0 : 1;
    }

    // Original: sub_4313c6 at 0x4313c6
    // vtable slot +0xd0 (per business type constant); ecx is never read but taken first (§7a Q1;
    // _abi.json vslot_ecx_added); s0 = business index; ret 4.
    /** Return the favour-point constant required for a business type and level. */
    getBusinessPolicePoints(businessType: any): any {
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 0 && getBusinessValueTier(businessType) === 1) {
        return crtFtol(fromDouble(ro_f32(0x488414)));
      }
      // table == 0, sub_4212c2 == 2
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 0 && getBusinessValueTier(businessType) === 2) {
        return crtFtol(fromDouble(ro_f32(0x488450)));   // ftol
      }
      // table == 1, sub_4212c2 == 0 (test eax, eax; jne)
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 1 && getBusinessValueTier(businessType) === 0) {
        return crtFtol(fromDouble(ro_f32(0x48842c)));   // ftol
      }
      // table == edx; sub_4212c2 == ecx
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 1 && getBusinessValueTier(businessType) === 1) {
        return crtFtol(fromDouble(ro_f32(0x488468)));   // ftol
      }
      // table == 1, sub_4212c2 == 2
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 1 && getBusinessValueTier(businessType) === 2) {
        return crtFtol(fromDouble(ro_f32(0x4884b0)));   // ftol
      }
      // table == 2, sub_4212c2 == 0
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 2 && getBusinessValueTier(businessType) === 0) {
        return crtFtol(fromDouble(ro_f32(0x488498)));   // ftol
      }
      // table == 2, sub_4212c2 == 1
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 2 && getBusinessValueTier(businessType) === 1) {
        return crtFtol(fromDouble(ro_f32(0x4884d4)));   // ftol
      }
      // table == edx; sub_4212c2 == ecx
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 2 && getBusinessValueTier(businessType) === 2) {
        return crtFtol(fromDouble(ro_f32(0x4883e4)));   // ftol
      }
      return 0;
    }

    // Original: sub_431542
    // disasm 0x431542..0x431df2. vtable slot +0xd4 (timed events, Players.md §1 slot map); fastcall (this),
    // plain ret. _abi.json returns "none". The jump-table case bodies (table 0x4887f4) are ported inline.
    /** Fire periodic favour-unlocked effects (intel reports, conversions) whose intervals have elapsed. */
    runTimedSkillEffects(): any {
      // Stack temporaries (CPtr locals are nested { field_0x0 } objects)
      const neverTime = new CPtr(); // [ebp-0x674]
      const delayTime = new CPtr(); // [ebp-0x670]
      const nowTime = new CPtr(); // [ebp-0x66c]
      const dueTime = new CPtr(); // [ebp-0x668]
      const nowTime2 = new CPtr(); // [ebp-0x664]
      const storedTime = new CPtr(); // [ebp-0x660]
      const nowTime3 = new CPtr();  // [ebp-0x28]
      const exposeDelay = new CPtr();  // [ebp-0x24]
      // char[0x100] stack buffers: [ebp-0x654], [ebp-0x554], [ebp-0x450], [ebp-0x340], [ebp-0x238], [ebp-0x128]
      // UNVERIFIED: original can overflow these 0x100-byte buffers here (X8, unbounded sprintf with names).
      const msgBuf7 = new Int8Array(0x100);
      const msgBuf8 = new Int8Array(0x100);
      const msgBuf9 = new Int8Array(0x100);
      const msgBuf10 = new Int8Array(0x100);
      const msgBuf11 = new Int8Array(0x100);
      const msgBuf13 = new Int8Array(0x100);
      const shareOut = localRef(0);          // [ebp-0x134] float out-param of vt+0xa4
      // int16 loop counter
      // register-local; world is reloaded from world (+0x8) below
      let slot: any = 7;
      do {
        const slotIdx = slot;
        const byteOff = slotIdx << 2;
        const codeAddr = 0x4887b4 + byteOff;     // VA of the event-code entry (read-only int32[8] 0x4887b4)
        if (this.hasFavoursFor(ro_i32(codeAddr)) !== 0) {
          let fire: any;
          const never = neverTime.setValue(-1).field_0x0;
          // = &this->skillEffectTimes (+0x1b0)[i]
          const lastTime = this.skillEffectTimes[slotIdx];
          if (isGameTimeEqual(lastTime.field_0x0, never) !== 0) {
            fire = true;
          } else {
            // (this dword stays on the stack as sub_420b10's 2nd cdecl arg, cleaned at 0x43160d)
            const now = this.world.copyGameTimeTo(nowTime).field_0x0;
            let t: any = getMinutesPerDay();
            const days = ro_i16(0x4887d4 + 2 * slotIdx);
            t = Math.imul(t, days) >>> 0;  // mul: low dword of the unsigned product
            const delay = delayTime.setValue(t).field_0x0;
            t = addGameTime(lastTime.field_0x0, delay);
            const due = dueTime.setValue(t).field_0x0;
            // cdecl, s1 = the dword pushed at 0x4315cb
            fire = isUnsignedLess(due, now) !== 0;
          }
          if (fire) {
            const nowVal = this.world.copyGameTimeTo(nowTime2).field_0x0;
            // &skillEffectTimes (+0x1b0)[i]
            this.skillEffectTimes[slotIdx].setValueAndCopyTo(storedTime, nowVal);
            const caseIdx = (ro_i32(codeAddr) - 7) | 0;
            if (ugt(caseIdx, 8)) {
              return;                       // eax not set: original returns caller's stale eax
            }
            // read-only jump table, contents in the file header
            switch (ro_u32(0x4887f4 + 4 * caseIdx)) {
              case 0x431652: {
                // ---- 0x431652 (code 7) ----
                const players = this.world.getCategoryList(2);
                // CList inside the CObList
                if (lo16u(players.field_0x4.getCount()) === 1) {
                  return;                   // eax not set: original returns caller's stale eax
                }
                let count: any = 0;
                let edi: any = 0;
                // CRT clock(), crt-library.md: GetTickCount - startup tick
                const rnd = ((clock() | 0) % 0x14 + 0x14) | 0;
                const skipCount = i16(rnd);
                if (skipCount > 0) {
                  do {
                    if (edi === 0) {
                      edi = players.seek(4, 0);
                    } else {
                      edi = players.seek(5, 0);
                    }
                    if (edi !== 0 && edi !== this) {
                      count = i16(count + 1);
                    }
                  } while (count < skipCount);
                }
                const buildings = this.world.getCategoryList(0);
                let item: any = buildings.seek(4, 0);
                if (item === 0) {
                  return;                   // eax not set: original returns caller's stale eax
                }
                for (;;) {
                  if (item.getKind() === 0 && item.getIllegalKind() !== 0 && item.getOwner() === edi) {
                    const o = item.getOwner();
                    if (o.isAlive() !== 0 && item.getRelation() !== 1) {
                      if (this.getRelation(item.getOwner()) === 1) {
                        // cleaned at 0x431c9e
                        playGameSound(0x15, 0);
                        item.updateRelation();
                        const owner = item.getOwner();
                        const name = owner.getName();
                        const fmt = G.data_4a0cc0.getString(0x14, 9);
                        sprintf(msgBuf7, fmt, name);
                        const pos = item.getPosition();
                        // add esp, 0x20 (8 slots: its 3 pushes,
                        // sprintf's 3 leftover slots buf/fmt/name and sub_408a92's 0x15/0 — stack-sharing, §7a)
                        postGameMessage(0, pos, msgBuf7, msgBuf7, fmt, name, 0x15, 0);
                        return;             // 0x431ca1..0x431ca7; eax not set: original returns caller's stale eax
                      }
                    }
                  }
                  item = buildings.seek(5, 0);
                  if (item === 0) {
                    return;                 // eax not set: original returns caller's stale eax
                  }
                }
              }
              case 0x431744: {
                // ---- 0x431744 (code 8) ----
                const edi = this.world.getCategoryList(2);
                let item: any = edi.seek(4, 0);
                playGameSound(0x15, 0);
                if (item === 0) {
                  return;                   // eax not set: original returns caller's stale eax
                }
                for (;;) {
                  if (item !== this && item.isAlive() !== 0) {
                    // read-only dword 0xffffffff
                    const noPos8 = ro_i32(0x4887e4);
                    const numStr = formatNumberWithSpaces(item.getCash());
                    const name = item.getName();
                    const fmt = G.data_4a0cc0.getString(0x14, 0xa);
                    sprintf(msgBuf8, fmt, name, numStr);
                    // add esp, 0x1c (7 slots incl. sprintf's 4 leftover slots — stack-sharing, §7a)
                    postGameMessage(0, noPos8, msgBuf8, msgBuf8, fmt, name, numStr);
                  }
                  item = edi.seek(5, 0);
                  if (item === 0) {
                    return;                 // eax not set: original returns caller's stale eax
                  }
                }
              }
              case 0x4317ec: {
                // ---- 0x4317ec (code 9) ----
                const edi = this.world.getCategoryList(2);
                let item: any = edi.seek(4, 0);
                playGameSound(0x15, 0);
                if (item === 0) {
                  return;                   // eax not set: original returns caller's stale eax
                }
                for (;;) {
                  if (item !== this && item.isAlive() !== 0) {
                    // read-only dword 0xffffffff
                    const noPos9 = ro_i32(0x4887e8);
                    const numStr = formatNumberWithSpaces(item.getNetIncome());
                    const name = item.getName();
                    const fmt = G.data_4a0cc0.getString(0x14, 0xb);
                    sprintf(msgBuf9, fmt, name, numStr);
                    // add esp, 0x1c (7 slots incl. sprintf's 4 leftover slots — stack-sharing, §7a)
                    postGameMessage(0, noPos9, msgBuf9, msgBuf9, fmt, name, numStr);
                  }
                  item = edi.seek(5, 0);
                  if (item === 0) {
                    return;                 // eax not set: original returns caller's stale eax
                  }
                }
              }
              case 0x431894: {
                // ---- 0x431894 (code 10) ----
                const playerList = this.world.getCategoryList(2);
                let rival: any = playerList.seek(4, 0);
                playGameSound(0x15, 0);
                if (rival === 0) {
                  return;                   // eax not set: original returns caller's stale eax
                }
                // &this->world (+0x8), only dereferenced below
                for (;;) {
                  const player = rival;
                  if (player !== this && player.isAlive() !== 0) {
                    let gangSize: any = 0;
                    // (ret 4; 4 and 0 stay for [edx])
                    const edi = this.world.getCategoryList(1);
                    let item: any = edi.seek(4, 0);
                    if (item !== 0) {
                      do {
                        if (item.isAlive() !== 0 && item.getUnitType() !== 7 &&
                            item.getOwner() === rival) {
                          gangSize = i16(gangSize + 1);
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
                    // add esp, 0x1c (7 slots incl. sprintf's 4 leftover slots — stack-sharing, §7a)
                    postGameMessage(0, noPos10, msgBuf10, msgBuf10, fmt, name, gangCount);
                  }
                  rival = playerList.seek(5, 0);
                  if (rival === 0) {
                    return;                 // eax not set: original returns caller's stale eax
                  }
                }
              }
              case 0x431989: {
                // ---- 0x431989 (code 11) ----
                const edi = this.world.getCategoryList(2);
                let item: any = edi.seek(4, 0);
                playGameSound(0x15, 0);        // cleaned at 0x4319be
                // CRT clock(), crt-library.md: GetTickCount - startup tick
                const category = ((clock() | 0) % 4 + 1) | 0;
                if (item === 0) {
                  return;                   // eax not set: original returns caller's stale eax
                }
                // (&G.data_4a139c[idx]; dereferenced at 0x431a26 on every iteration)
                const catNameIdx = lo16s(category);
                for (;;) {
                  if (item !== this && item.isAlive() !== 0) {
                    // read-only dword 0xffffffff
                    const noPos11 = ro_i32(0x4887f0);
                    const p = item.getMarketShare(shareOut, category);
                    // a double in two stack slots
                    const dbl = toDouble(mul(fromDouble(p.get()), fromDouble(ro_f32(0x48879c))));
                    const name = item.getName();
                    const str = G.data_4a139c[catNameIdx];
                    const fmt = G.data_4a0cc0.getString(0x14, 0xd);
                    sprintf(msgBuf11, fmt, str, name, dbl);
                    // add esp, 0x24 (9 slots incl. sprintf's 6 leftover slots; the double is one JS argument — §7a)
                    postGameMessage(0, noPos11, msgBuf11, msgBuf11, fmt, str, name, dbl);
                  }
                  item = edi.seek(5, 0);
                  if (item === 0) {
                    return;                 // eax not set: original returns caller's stale eax
                  }
                }
              }
              case 0x431a73: {
                // ---- 0x431a73 (code 13) ----
                const players = this.world.getCategoryList(2);
                if (lo16u(players.field_0x4.getCount()) === 1) {
                  return;                   // eax not set: original returns caller's stale eax
                }
                let count13: any = 0;
                let edi: any = 0;
                // CRT clock(), crt-library.md: GetTickCount - startup tick
                const rnd = ((clock() | 0) % 0x14 + 0x14) | 0;
                const skip13 = i16(rnd);
                if (skip13 > 0) {
                  do {
                    if (edi === 0) {
                      edi = players.seek(4, 0);
                    } else {
                      edi = players.seek(5, 0);
                    }
                    if (edi !== 0 && edi !== this) {
                      count13 = i16(count13 + 1);
                    }
                  } while (count13 < skip13);
                }
                const units = this.world.getCategoryList(1);
                let item: any = units.seek(4, 0);
                if (item === 0) {
                  return;                   // eax not set: original returns caller's stale eax
                }
                for (;;) {
                  if (item.getKind() === 5 && item.getUnitType() !== 7 && item.isAlive() !== 0 &&
                      item.getHostObject() !== 0 && item.getOwner() === edi) {
                    const o = item.getOwner();
                    if (o.isAlive() !== 0 && item.getRelation() !== 1) {
                      if (this.getRelation(item.getOwner()) === 1) {
                        // cleaned at 0x431dae
                        playGameSound(0x15, 0);
                        const delayMin = Math.imul(getBaseTimeInterval(), 0x1e);
                        const delayVal = exposeDelay.setValue(delayMin).field_0x0;
                        const nowVal13 = this.world.copyGameTimeTo(nowTime3).field_0x0;
                        const exposeUntil = addGameTime(nowVal13, delayVal);
                        // target sub_42ecc2, ret 4
                        item.setExposedTime(exposeUntil);
                        const unitOwner = item.getOwner();
                        const name = unitOwner.getName();
                        const fmt = G.data_4a0cc0.getString(0x14, 0xe);
                        sprintf(msgBuf13, fmt, name);
                        const pos = item.getPosition();
                        // add esp, 0x20 (8 slots: its 3 pushes,
                        // sprintf's 3 leftover slots and sub_408a92's 0x15/0 — stack-sharing, §7a)
                        postGameMessage(0, pos, msgBuf13, msgBuf13, fmt, name, 0x15, 0);
                        return;             // 0x431db1..0x431db7; eax not set: original returns caller's stale eax
                      }
                    }
                  }
                  item = units.seek(5, 0);
                  if (item === 0) {
                    return;                 // eax not set: original returns caller's stale eax
                  }
                }
              }
              case 0x431b80: {
                // ---- 0x431b80 (code 15) ----
                // (ret 4; 4 and 0 stay for [edx])
                const edi = this.world.getCategoryList(0);
                let item: any = edi.seek(4, 0);
                while (item !== 0) {
                  if (item.getKind() === 9 && item.getRelation() !== 1 &&
                      this.getRelation(item.getOwner()) === 1) {
                    // cleaned at 0x431de9
                    playGameSound(0x15, 0);
                    item.updateRelation();
                    const fmt = G.data_4a0cc0.getString(0x14, 0x10);
                    const pos = item.getPosition();
                    // add esp, 0x14 (5 slots: its 3 pushes and
                    // sub_408a92's 0x15/0 — stack-sharing, §7a)
                    postGameMessage(0, pos, fmt, 0x15, 0);
                    return;                 // 0x431dec..0x431df2; eax not set: original returns caller's stale eax
                  }
                  item = edi.seek(5, 0);
                }
                break;                      // falls through to 0x431beb (next loop iteration)
              }
              case 0x431c00:
              default:
                // table entries 5 and 7 (codes 12 and 14) -> 0x431c00
                return;                     // eax not set: original returns caller's stale eax
            }
          }
        }
        slot = i16(slot - 1);
      } while (slot >= 0);
      return;                               // 0x431c00..0x431c06; eax not set: original returns caller's stale eax
    }

    // Original: sub_431df3 at 0x431df3
    // vtable slot +0x84; fastcall (this), plain ret. Returns 1 + the number of owned list-0 objects with
    // GetKind 0 and vt+0x1a8 == 4 (16-bit `inc di`).
    /** Return 1 plus number of owned buildings of business kind 4 (HQ-capable). */
    countBases(): any {
      let count: any = 1;
      const list = this.world.getCategoryList(0);
      let entry: any = list.seek(4, 0);
      while (entry !== 0) {
        if (entry.getKind() === 0 && entry.getBusinessCategory() === 4 && entry.getOwner() === this) {
          count = setLo16(count, count + 1);      // 16-bit; upper half of edi kept
        }
        entry = list.seek(5, 0);
      }
      return count;
    }

    // Original: sub_431e63 at 0x431e63
    // vtable slot +0x8c (find HQ object, cached id in cachedHqId (+0xce)); fastcall (this), plain ret.
    /** Return the player's HQ building, using and refreshing the cached HQ id. */
    findHeadquarters(): any {
      // a 32-bit push of the u16 field; the callee CWorld vt+0x4 (sub_43ab22)
      // reads only the low word (Players.md Q1; _layouts.json overlap "i32-arg16": narrow read)
      const world = this.world;
      let hq: any = world.getObjectById(this.cachedHqId);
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
      let found: any = false;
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
    // vtable slot +0x90; thiscall (this, s0 = object), ret 4. cachedHqId (+0xce) = object id; returns vt+0x8's eax.
    /** Cache the given building's id as the player's HQ. */
    setHeadquarters(building: any): any {
      const hqId = building.getObjectId();
      this.cachedHqId = hqId & 0xffff;
      return hqId;                           // eax unchanged
    }

    // Original: sub_431fd3 at 0x431fd3
    // vtable slot +0xec (UI report); thiscall (this, s0 = report object, s1 unused), ret 8 (0x432381).
    // _abi.json returns "none". sub_437760 / sub_4383b0 do not read ecx, though the caller sets
    /** Populate HQ recruit buttons with affordable unit types and price labels. */
    fillRecruitMenu(menu: any, reserved: any): any {
      // s0; only loaded into ecx before calls that do not read it
      // char[0x98] stack buffer [ebp-0x9c..ebp-0x5]
      // UNVERIFIED: original can overflow the 0x98-byte buffer [ebp-0x9c] here (X8, unbounded sprintf).
      const msgBuffer = new Int8Array(0x98);
      const progressRef = localRef(0);            // [ebp-0x4] float out-param of vt+0xf0
      let button: any = 6;
      do {
        clearGameHudButton(button);
        button = (button + 1) | 0;
      } while (ult(button, 0x12));
      if (this.findHeadquarters() === 0) {
        return;                             // eax not set: original returns caller's stale eax
      }
      const p = this.getRecruitProgress(progressRef);
      const sw = fcomSW(fromDouble(p.get()), fromInt32(0));
      if ((sw & 0x100) === 0) {             // jae: CF (C0) clear -> not below 0
        return;                             // eax not set: original returns caller's stale eax
      }
      if ((sw & 0x400) !== 0) {             // jp: PF (C2) set -> unordered
        return;                             // eax not set: original returns caller's stale eax
      }
      let priceText: any = formatNumberWithSpaces(ro_i32(0x48850c));
      let fmt: any = G.data_4a0cc0.getString(0x14, 0x11);
      // sprintf; cleaned at 0x43206c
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
      return;                               // eax not set: original returns caller's stale eax
    }

    // Original: sub_432384 at 0x432384
    // vtable slot +0xf0; thiscall (this, s0 = float out-param), ret 4. *s0 = HQ business's vt+0x80 value,
    // or -1.0f (data_488818); returns s0.
    /** Write HQ's current recruit command progress to out, or -1 if none; return out. */
    getRecruitProgress(out: any): any {
      const progressRef = localRef(0);            // [ebp-0x4] float out-param of vt+0x80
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
    // fcn.004323f0.c (absent); disasm 0x4323f0..0x4325c4. vtable slot +0xf4; thiscall (this, s0 = case index,
    // read as a word), ret 4. The jump-table fragments sub_432439, sub_432466, sub_432493, sub_4324c0, sub_4324ed,
    // sub_43251a, sub_432544, sub_43256e, sub_432598 (Players.md §5) are its case bodies, ported inline here.
    /** Post a recruit command on the HQ for the unit type of recruit-menu slot 0..8. */
    orderRecruit(slot: any): any {
      let res: any = this.isAlive();
      if (res === 0) {
        return res;
      }
      res = this.findHeadquarters();
      if (res === 0) {
        return res;
      }
      const hq = this.findHeadquarters();
      const slotIdx = lo16s(slot);
      if (ugt(slotIdx, 8)) {
        return hq;                         // still in eax
      }
      // read-only jump table, contents in the file header
      // Every case: operator new(0x38); if non-NULL, CCommand_Id22 ctor sub_4274b5(p, world, edi, id);
      // then CWorld sub_43b297(world, p); jmp 0x4325c0 (eax = sub_43b297's result).
      let id: any;
      switch (ro_u32(0x48881c + 4 * slotIdx)) {
        case 0x432439: id = 0x0; break;     // ---- 0x432439 (fragment sub_432439): 0x432449: push 0
        case 0x432466: id = 0x1; break;     // ---- 0x432466 (fragment sub_432466): 0x432476: push 1
        case 0x432493: id = 0x2; break;     // ---- 0x432493 (fragment sub_432493): 0x4324a3: push 2
        case 0x4324c0: id = 0x3; break;     // ---- 0x4324c0 (fragment sub_4324c0): 0x4324d0: push 3
        case 0x4324ed: id = 0x4; break;     // ---- 0x4324ed (fragment sub_4324ed): 0x4324fd: push 4
        case 0x43251a: id = 0x8; break;     // ---- 0x43251a (fragment sub_43251a): 0x43252a: push 8
        case 0x432544: id = 0x9; break;     // ---- 0x432544 (fragment sub_432544): 0x432554: push 9
        case 0x43256e: id = 0x5; break;     // ---- 0x43256e (fragment sub_43256e): 0x43257e: push 5
        case 0x432598: id = 0xb; break;     // ---- 0x432598 (fragment sub_432598): 0x4325a8: push 0xb
      }
      // (each fragment, e.g. 0x432439..0x432461:)
      let cmd: any = new CCommand_Id22().initCommandId22(this.world, hq, id);  // decision X2 (ctor sub_4274b5 = CCommand_Id22)
      return this.world.issueCommand(cmd);
    }

    // fragment of sub_4323f0 (jump-table case 8), not an entry point

    // Original: sub_4325c7 at 0x4325c7
    // vtable slot +0xfc; fastcall (this), plain ret. Returns now < rumourStartTime (+0x128) + 2*sub_402cd0() (signed).
    /** True while the blackmail rumour (income x0.7) is within its duration. */
    isRumourActive(): any {
      const timePtr = new CPtr();   // [ebp-0x4] stack CPtr (decision X2 / X3)
      const gameTime = this.world.copyGameTimeTo(timePtr);
      const now = gameTime.getValue();
      const weekMinutes = getMinutesPerWeek();
      const endTime = (this.rumourStartTime + 2 * weekMinutes) | 0;
      return ((now | 0) < endTime) ? 1 : 0;
    }

    // Original: sub_432608 at 0x432608
    // vtable slot +0x100; fastcall (this), plain ret. Returns now < investigationStartTime (+0x124) + 2*sub_402cd0() (signed).
    /** True while the mayor's investigation (income x0.85) is within its duration. */
    isInvestigationActive(): any {
      const timePtr = new CPtr();   // [ebp-0x4] stack CPtr (decision X2 / X3)
      const gameTime = this.world.copyGameTimeTo(timePtr);
      const now = gameTime.getValue();
      const weekMinutes = getMinutesPerWeek();
      const endTime = (this.investigationStartTime + 2 * weekMinutes) | 0;
      return ((now | 0) < endTime) ? 1 : 0;
    }

    // Original: sub_432650 at 0x432650
    // vtable slot +0x104; fastcall (this), plain ret. Returns now < fbiRaidStartTime (+0x120) + sub_416790()*0x1e (signed).
    /** True while the FBI raid period (1800 ticks) has not expired. */
    isFbiRaidActive(): any {
      const timePtr = new CPtr();   // [ebp-0x4] stack CPtr (decision X2 / X3)
      const gameTime = this.world.copyGameTimeTo(timePtr);
      const now = gameTime.getValue();
      let raidEnd: any = Math.imul(getBaseTimeInterval(), 0x1e);
      raidEnd = (raidEnd + this.fbiRaidStartTime) | 0;
      return ((now | 0) < raidEnd) ? 1 : 0;
    }

    // Original: sub_432691 at 0x432691
    // vtable slot +0xf8; thiscall (this, s0 = double out-param), ret 4.
    // *s0 = clamp((double)(uint32)(now - fbiRaidStartTime (+0x120)) / (double)(uint32)(sub_416790()*0x1e), 0, 1); returns s0.
    /** Write fraction (0..1) of the FBI raid period elapsed to out; return out. */
    getFbiRaidProgress(out: any): any {
      const timePtr = new CPtr();   // [ebp-0x4] stack CPtr (decision X2 / X3)
      const gameTime = this.world.copyGameTimeTo(timePtr);
      let elapsed: any = gameTime.getValue();
      elapsed = (elapsed - this.fbiRaidStartTime) | 0;
      // (double)(uint32)eax in EDX:EAX; fld qword EDX:EAX
      let st0: any = crtLoadDouble(crtUint32ToDouble(elapsed));
      let ratio: any = toDouble(st0);
      const sw1 = fcomSW(st0, fromInt32(0));
      if (!((sw1 & 0x100) === 0) && !((sw1 & 0x400) !== 0)) {
        out.set(toDouble(fromInt32(0)));
        return out;
      }
      const raidDuration = Math.imul(getBaseTimeInterval(), 0x1e);
      st0 = crtLoadDouble(crtUint32ToDouble(raidDuration));
      st0 = div(fromDouble(ratio), st0);    // st0 = [ebp-0xc] / st0
      ratio = toDouble(st0);
      // st0 = 1.0 vs st1 = var_c
      const sw2 = fcomSW(fromInt32(1), fromDouble(ratio));
      if (!((sw2 & 0x100) === 0) && !((sw2 & 0x400) !== 0)) {
        out.set(toDouble(fromInt32(1)));
        return out;
      }
      out.set(toDouble(fromDouble(ratio)));
      return out;
    }

    // Original: sub_432723 at 0x432723
    // vtable slot +0x108; fastcall (this), plain ret. Shows a message, then rumourStartTime (+0x128) = now; returns now.
    /** Announce blackmail rumour about this player and timestamp its start. */
    startBlackmailRumour(): any {
      // char[0x100] stack buffer [ebp-0x104..ebp-0x5]
      // UNVERIFIED: original can overflow the 0x100-byte buffer [ebp-0x104] here (X8, unbounded sprintf).
      const msgBuf = new Int8Array(0x100);
      const nowPtr = new CPtr();   // [ebp-0x4] stack CPtr (decision X2 / X3)
      // cleaned at 0x43278a
      playGameSound(0x15, 0);
      const msgPos = ro_i32(0x488840);         // read-only dword 0xffffffff
      const name = this.getName();
      const fmt = G.data_4a0cc0.getString(0x14, 0x1a);
      sprintf(msgBuf, fmt, name);
      // call sub_408a70 (cleaned at 0x43278a:
      // add esp, 0x20 = 8 slots: its 3 pushes, sprintf's 3 leftover slots and sub_408a92's 0x15/0 — stack-sharing, §7a)
      postGameMessage(0, msgPos, msgBuf, msgBuf, fmt, name, 0x15, 0);
      const nowRef = this.world.copyGameTimeTo(nowPtr);
      const now = nowRef.getValue();
      this.rumourStartTime = now | 0;
      return now;
    }

    // Original: sub_432793 at 0x432793
    // vtable slot +0x10c; fastcall (ecx = this), plain ret (0x4327f9). Posts message 0x14/0x1b, then +0x124 = now.
    /** Announce mayor's investigation of this player and timestamp its start. */
    startInvestigation(): any {
      const msgPos = ro_u32(0x488844);
      const msgBuf = new Int8Array(0x100);   // stack char buffer at [ebp-0x104..ebp-0x5]
      const nowPtr = new CPtr();     // [ebp-0x4] stack CPtr (decision X2 / X3)
      const name = this.getName();
      const fmt = G.data_4a0cc0.getString(0x14, 0x1b);
      sprintf(msgBuf, fmt, name);
      postGameMessage(0, msgPos, msgBuf);
      const nowRef = this.world.copyGameTimeTo(nowPtr);
      const now = nowRef.getValue();
      this.investigationStartTime = now | 0;
      return now;                           // both cdecl calls; eax kept
    }

    // Original: sub_432800 at 0x432800
    // vtable slot +0x110; fastcall (ecx = this), plain ret (0x4328e6). Posts message 0x14/0x1c, then for every
    // list-1 object that is active (vt+0x54), vt+0x18c != 7 and owned by this player (vt+0x78), a 30% roll
    // (sub_43b187(100) < 30) calls its vt+0x74(0); if this is the local player, sub_408a92(0x2c, 0) first.
    /** Announce player was a snitch; each owned gangster defects with 30% chance. */
    exposeAsSnitch(): any {
      const msgParam = ro_u32(0x488848);
      const msgBuffer = new Int8Array(0x100);   // stack char buffer at [ebp-0x104..ebp-0x5] ([ebp-4] = &world, 0x432873)
      const name = this.getName();
      const fmt = G.data_4a0cc0.getString(0x14, 0x1c);
      sprintf(msgBuffer, fmt, name);
      postGameMessage(0, msgParam, msgBuffer);
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
      const list = this.world.getCategoryList(1);
      let entry: any = list.seek(4, 0);
      if (entry !== 0) {
        do {
          if (entry.isAlive() !== 0 && entry.getUnitType() !== 7 && entry.getOwner() === this) {
            // world, not read by the callee per _abi.json
            if (lo16s(randomBelow(0x64)) < 0x1e) {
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
    // vtable slot +0x114; fastcall (ecx = this), plain ret (0x4329bf). Posts message 0x14/0x1d. List 1: like
    // sub_432800 with a 50% roll (< 0x32) and sound 0x2d. List 0: for every object whose vt+0 returns 0 and that is
    // owned by this player (vt+0x78), a 25% roll (< 0x19) calls its vt+0x74(0).
    /** Announce player's death; gangsters defect 50%, businesses lost 25% each. */
    announceDeath(): any {
      const msgParam = ro_u32(0x48884c);
      const msgBuffer = new Int8Array(0x100);   // stack char buffer at [ebp-0x108..ebp-0x9]
      const name = this.getName();
      const fmt = G.data_4a0cc0.getString(0x14, 0x1d);
      sprintf(msgBuffer, fmt, name);
      postGameMessage(0, msgParam, msgBuffer);
      let list: any = this.world.getCategoryList(1);
      let entry: any = list.seek(4, 0);
      if (entry !== 0) {
        do {
          if (entry.isAlive() !== 0 && entry.getUnitType() !== 7 && entry.getOwner() === this) {
            // world, not read by the callee per _abi.json
            if (lo16s(randomBelow(0x64)) < 0x32) {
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
            // world, not read by the callee per _abi.json
            if (lo16s(randomBelow(0x64)) < 0x19) {
              entry.setOwner(0);
            }
          }
          entry = list.seek(5, 0);
        } while (entry !== 0);
      }
      return entry;
    }

    // Original: sub_432a35 at 0x432a35
    // vtable slot +0x118; fastcall (ecx = this), plain ret (0x432a60). +0x120 = now.
    /** Timestamp the start of an FBI raid on this player. */
    startFbiRaid(): any {
      const nowPtr = new CPtr();     // [ebp-0x4] stack CPtr (decision X2 / X3)
      const nowRef = this.world.copyGameTimeTo(nowPtr);
      const now = nowRef.getValue();
      this.fbiRaidStartTime = now | 0;
      return now;                           // eax kept
    }

    // Original: sub_432a61 at 0x432a61
    // vtable slot +0x11c; fastcall (ecx = this), plain ret (0x432a9d). +0xa4[i] = ftol(+0xa4[i] * 0.75), i = 0..4, i != 3.
    /** Reduce cumulative bribe totals by 25% for every body except the senate. */
    cutBribeTotals(): any {
      let category: any = 0;
      const totals = this.bribeTotals;           // register-local array base
      let result: any;
      do {
        if (lo16s(category) !== 3) {
          const idx = lo16s(category);
          // ftol, chop; preserves ecx
          result = crtFtol(mul(fromInt32(totals[idx]), fromDouble(ro_f64(0x488850))));
          totals[idx] = result;
        }
        category = (category + 1) & 0xffff;
      } while (category < 5);
      // nothing after 0x432a89 writes eax, so eax is
      // sub_469efb's result for i = 4 (the last pass, bx = 4 != 3). _abi.json's "none" misses the callee's eax.
      return result;
    }

    // Original: sub_432b50 at 0x432b50
    // vtable slot +0x0 (GetKind). ecx is never read; it is a param only for the uniform virtual call.
    getKind(): any {
      return 6;
    }

    // Original: sub_432b60 at 0x432b60
    // vtable slot +0x54; fastcall (ecx = this). Returns +0x88.
    isAlive(): any {
      return this.alive;
    }

    // Original: sub_432b80 at 0x432b80
    // vtable slot +0x60; fastcall (ecx = this). Returns +0x10 (cash).
    /** Return the player's cash (+0x10). */
    getCash(): any {
      return this.cash;
    }

    // Original: sub_432ba0 at 0x432ba0
    // vtable slot +0x74; fastcall (ecx = this). Returns the name pointer this+0x20 (char[0x64]).
    /** Return pointer to the player's name string. */
    getName(): any {
      return this.playerName;
    }

    // Original: sub_432bc0 at 0x432bc0
    // vtable slot +0x78; thiscall (ecx = this, s0 = src), ret 4 (0x432bde). strncpy(this+0x20, src, 0x64).
    /** Copy up to 100 chars into the player's name. */
    setName(name: any): any {
      const copied = strncpy(this.playerName, name, 0x64);
      return copied;
    }

    // Original: sub_432bf0 at 0x432bf0
    // vtable slot +0x7c. ecx is never read; it is a param only for the uniform virtual call.
    /** Always returns 1. */
    isPlayer(): any {
      return 1;
    }

    // Original: sub_432c00 at 0x432c00
    // vtable slot +0x88; fastcall (ecx = this). Returns int16 +0xcc (player index).
    /** Return the player's setup index (AI returns index + 1). */
    getPlayerNumber(): any {
      // UNVERIFIED: only ax is loaded; the upper 16 bits of eax are the upper half of the `this` pointer
      // (_abi.json returns "eax"). The 16-bit value is returned; each caller extends ax itself.
      return this.playerIndex;
    }

    // Original: sub_432c20 at 0x432c20
    // vtable slot +0x94; thiscall (ecx = this, s0), ret 4 (0x432c38). Sets int16 +0x12c.
    /** Store the episode-file player id (+0x12c) used to look players up. */
    setEpisodeId(id: any): any {
      const id16 = lo16s(id);
      this.episodePlayerId = id16;
      return id16;                              // ax-only result; upper eax bits are the caller's stale eax
    }

    // Original: sub_432c40 at 0x432c40
    // vtable slot +0x98; fastcall (ecx = this). Returns int16 +0x12c.
    /** Return the episode-file player id (+0x12c). */
    getEpisodeId(): any {
      // UNVERIFIED: only ax is loaded; the upper 16 bits of eax are the upper half of the `this` pointer
      // (_abi.json returns "eax"). The 16-bit value is returned; each caller extends ax itself.
      return this.episodePlayerId;
    }

    // Original: sub_432c60 at 0x432c60
    // vtable slot +0x9c; thiscall (ecx = this, s0), ret 4 (0x432c78). Sets int16 +0x1d2.
    /** Set flag (+0x1d2) that enables the bribery allocation panel; cleared when episode gives no HQ. */
    setBribePanelEnabled(enabled: any): any {
      const flag = lo16s(enabled);
      this.bribePanelEnabled = flag;
      return flag;                              // ax-only result; upper eax bits are the caller's stale eax
    }

    // Original: sub_432c80 at 0x432c80
    // vtable slot +0xa0; fastcall (ecx = this). Returns int16 +0x1d2.
    /** Return flag (+0x1d2) deciding whether the bribery allocation panel is drawn. */
    isBribePanelEnabled(): any {
      // UNVERIFIED: only ax is loaded; the upper 16 bits of eax are the upper half of the `this` pointer
      // (_abi.json returns "eax"). The 16-bit value is returned; each caller extends ax itself.
      return this.bribePanelEnabled;
    }

    // Original: sub_432ca0 at 0x432ca0
    // vtable slot +0xa4; thiscall (ecx = this, s0 = float* out, s1 = index), ret 8 (0x432cbc). *out = +0xf8[i].
    /** Write the player's market share for a business category to out; return out. */
    getMarketShare(out: any, category: any): any {
      const st0 = fromDouble(this.categoryMarketShare[category]);
      out.set(toFloat32(st0));
      return out;
    }

    // Original: sub_432cc0 at 0x432cc0
    // vtable slot +0xa8; thiscall (ecx = this, s0 = index), ret 4 (0x432cd7). Returns +0xd0[i].
    /** Return the player's income for a business category. */
    getCategoryIncome(category: any): any {
      return this.categoryIncome[category];
    }

    // Original: sub_432ce0 at 0x432ce0
    // vtable slot +0xac; thiscall (ecx = this, s0 = float* out, s1 = index), ret 8 (0x432cfc). *out = +0x10c[i].
    /** Write the income multiplier for a business category to out; return out. */
    getCategoryMultiplier(out: any, category: any): any {
      const st0 = fromDouble(this.categoryIncomeMultiplier[category]);
      out.set(toFloat32(st0));
      return out;
    }

    // Original: sub_432d00 at 0x432d00
    // vtable slot +0xb4; thiscall (ecx = this, s0 = index (word), s1 = float32 value), ret 8 (0x432d1b). +0x90[i] = f.
    /** Set the percentage of income allocated to bribing a body (army/FBI/senate/police). */
    setBribeShare(body: any, percent: any): any {
      const st0 = fromDouble(percent);           // s1 holds a float32 value; exact, §12a
      const bodyIdx = lo16s(body);
      this.bribeShares[bodyIdx] = toFloat32(st0);
      return bodyIdx;
    }

    // Original: sub_432d20 at 0x432d20
    // vtable slot +0xc0; thiscall (ecx = this, s0 = float* out, s1 = index), ret 8 (0x432d3c). *out = +0xb8[i].
    /** Write the favour points accumulated with a body to out; return out. */
    getFavourPoints(out: any, body: any): any {
      const st0 = fromDouble(this.favourPoints[body]);
      out.set(toFloat32(st0));
      return out;
    }

    // Original: sub_432d40 at 0x432d40
    // vtable slot +0xc4; thiscall (ecx = this, s0 = index, s1 = float32 value), ret 8 (0x432d5a). +0xb8[i] = f.
    /** Set the favour points accumulated with a body. */
    setFavourPoints(body: any, points: any): any {
      const st0 = fromDouble(points);           // s1 holds a float32 value; exact, §12a
      this.favourPoints[body] = toFloat32(st0);
      return body;
    }

    // Original: sub_432d60 at 0x432d60
    // vtable slot +0xc8; thiscall (ecx = this, s0 = index, s1 = value), ret 8 (0x432d7a). +0xa4[i] = v.
    /** Set the cumulative money bribed to a body. */
    setBribeTotal(body: any, amount: any): any {
      this.bribeTotals[body] = amount | 0;
      return amount;
    }

    // Original: sub_432d80 at 0x432d80
    // vtable slot +0xe4; fastcall (ecx = this). Returns int16 +0x1d0.
    /** Return the MessSend dialog drop-zone index (0..3) assigned to this player. */
    getMessageGroup(): any {
      // UNVERIFIED: only ax is loaded; the upper 16 bits of eax are the upper half of the `this` pointer
      // (_abi.json returns "eax"). The 16-bit value is returned; each caller extends ax itself.
      return this.messageGroup;
    }

    // Original: sub_432da0 at 0x432da0
    // vtable slot +0xe8; thiscall (ecx = this, s0), ret 4 (0x432db8). Sets int16 +0x1d0.
    /** Set the MessSend dialog drop-zone index (0..3) for this player. */
    setMessageGroup(group: any): any {
      const group16 = lo16s(group);
      this.messageGroup = group16;
      return group16;                              // ax-only result; upper eax bits are the caller's stale eax
    }

    // Original: sub_4305a0 at 0x4305a0
    // CPlayer ctor: thiscall (this, s0 = cash, s1 = CWorld*, s2 = index (word)), ret 0xc (0x43075f).
    /** Constructor (CPlayer). */
    initPlayer(cash: any, CWorld: any, index: any): any {
      this.initGameObjectDefault();                                    // CGameObject ctor
      this.cash = cash | 0;
      this.netIncome = 0;
      this.grossIncome = 0;
      this.salaryExpenses = 0;
      this.totalPropertyValue = 0;
      // CPtr ctor
      // __vec_ctor, caller cleanup: add esp 0x1c @0x430685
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
      this.playerIndex = lo16s(index);
      let i: any = 0;
      do {
        this.bribeShares[i16(i)] = toFloat32(fromInt32(0));
        this.bribeTotals[i16(i)] = 0;
        this.favourPoints[i16(i)] = toFloat32(fromInt32(0));
        i = (i + 1) & 0xffff;
      } while (i < 0x5);
      this.bribeShares[0] = toFloat32(fromDouble(ro_f32(0x48879c)));
      i = 0;
      do {
        this.relationTable[i16(i)].field_0x0 = 0;
        i = (i + 1) & 0xffff;
      } while (i < 0x10);
      i = 0;
      const initPtr = new CPtr();                 // [ebp-0x8] stack CPtr (decision X2 / X3)
      const outPtr = new CPtr();                 // [ebp-0x4] stack CPtr (decision X2 / X3)
      do {
        const minusOne = initPtr.setValue(-1);
        this.skillEffectTimes[i16(i)].setValueAndCopyTo(outPtr, minusOne.value);
        i = (i + 1) & 0xffff;
      } while (i < 0x8);
      const baseInterval = getBaseTimeInterval();
      this.fbiRaidStartTime = ((-Math.imul(baseInterval, 0x1e)) - 1) | 0;
      const weekMinutes = getMinutesPerWeek();
      this.investigationStartTime = ((-((weekMinutes + weekMinutes) | 0)) - 1) | 0;
      const weekMinutes2 = getMinutesPerWeek();
      this.rumourStartTime = ((-((weekMinutes2 + weekMinutes2) | 0)) - 1) | 0;
      this.messageGroup = 0;
      this.grossIncome = 0;                                 // second store, Players.md quirk 3
      this.cachedHqId = 0xea61;
      i = 0;
      do {
        this.categoryMarketShare[i16(i)] = toFloat32(fromInt32(0));
        this.categoryBuildingCount[i16(i)] = 0;
        this.categoryIncome[i16(i)] = 0;
        this.categoryIncomeMultiplier[i16(i)] = toFloat32(fromInt32(0));
        i = (i + 1) & 0xffff;
      } while (i < 0x5);
      this.bribePanelEnabled = 1;
      return this;
    }



























}

// Original: sub_432439 at 0x432439
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 0 of the jump table at 0x48881c
// (dispatch 0x432432 `jmp dword [4*ebx + 0x48881c]`). Its code is ported inline in sub_4323f0 above.
export const sub_432439 = unported('sub_432439'); // fragment of sub_4323f0 (jump-table case 0), not an entry point

// Original: sub_432466 at 0x432466
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 1 of the jump table at 0x48881c.
export const sub_432466 = unported('sub_432466'); // fragment of sub_4323f0 (jump-table case 1), not an entry point

// Original: sub_432493 at 0x432493
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 2 of the jump table at 0x48881c.
export const sub_432493 = unported('sub_432493'); // fragment of sub_4323f0 (jump-table case 2), not an entry point

// Original: sub_4324c0 at 0x4324c0
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 3 of the jump table at 0x48881c.
export const sub_4324c0 = unported('sub_4324c0'); // fragment of sub_4323f0 (jump-table case 3), not an entry point

// Original: sub_4324ed at 0x4324ed
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 4 of the jump table at 0x48881c.
export const sub_4324ed = unported('sub_4324ed'); // fragment of sub_4323f0 (jump-table case 4), not an entry point

// Original: sub_43251a at 0x43251a
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 5 of the jump table at 0x48881c.
export const sub_43251a = unported('sub_43251a'); // fragment of sub_4323f0 (jump-table case 5), not an entry point

// Original: sub_432544 at 0x432544
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 6 of the jump table at 0x48881c.
export const sub_432544 = unported('sub_432544'); // fragment of sub_4323f0 (jump-table case 6), not an entry point

// Original: sub_43256e at 0x43256e
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 7 of the jump table at 0x48881c.
export const sub_43256e = unported('sub_43256e'); // fragment of sub_4323f0 (jump-table case 7), not an entry point

// Original: sub_432598 at 0x432598
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 8 of the jump table at 0x48881c.
export const sub_432598 = unported('sub_432598');
