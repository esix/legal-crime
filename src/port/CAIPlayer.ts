// CAIPlayer — vtable 0x4911bc, base CPlayer, size 0x244, part 1:
// ctor sub_461510 and the AI slots sub_461690 .. sub_462028 (address order).
//
// Iterator idiom (§7a stack-sharing): `push 0; push 4; push N; ecx = world; call sub_43aef0` — sub_43aef0
// pops only N (ret 4); the dwords 4 and 0 stay on the stack and are the stack args of the list call
// [vt+0] that follows. Ported as it.vtable[0x0](it, 4, 0); the "next" call is `push 0; push 5; call [edx]`.
//
// Command allocation idiom: `push size; call sub_46a378; add esp,4; test p,p; je skip; ...; call ctor`
// → zeroInit(sub_46a378(size), 'Class'), then the NULL test and ctor exactly as the original.
//
// CAIPlayer (part 2) — vtable 0x4911bc, base CPlayer, size 0x244 (Players.md §3 "CAIPlayer").
// Own fields used here: wantsRecruitBest (+0x1d4)..isAttackingLocalPlayer (+0x1ec) (i32 flags), rivalTarget (+0x1f0) (ptr CPlayer), intruderTarget (+0x1f4) (ptr),
// aiParams (+0x210) (int32[13] AI parameters; element k = byte offset 0x210 + 4k).
// Strict port of: sub_4620d7, sub_4623e4, sub_462460, sub_462480, sub_462590, sub_4626b5, sub_462940.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_i16, ro_i32 } from "../runtime/image.js";
import { highInt16, int16, localRef, pack16, ugt, uint16 } from "../runtime/mem.js";
import { div, fcomSW, fromDouble, fromInt32, mul, toFloat32 } from "../runtime/x87.js";
import { CUpgradeBusinessCommand, CRecruitCommand, CUnitOrderCommand, CBribeAllocationCommand, CExtortCommand, CPlayer, CPtr, setClass } from "./classes.ts";
import { clock } from "./crt.js";
import { getBaseTimeInterval } from "./free_40f126.js";
import { aiRand } from "./free_45f460.js";
// </imports>
import type { CCharacter, CWorld } from "./classes.ts";
import type { Ref } from "../runtime/types.ts";

// vtable 0x4911bc
export class CAIPlayer extends CPlayer {
    // Original: sub_461690 at 0x461690
    // vtable slot +0x150; thiscall (ecx = this, s0 = packed cell (x | y<<16), s1 = unit), ret 8 (0x461773/0x46177e).
    // If the cell holds a business (vt+0 == 0) owned by another player who is not an ally (relation != 2), a 50%
    // AI roll (sub_461660) and the building's vt+0x16c != 2: posts a CExtortCommand (sub_428bc8) and returns 1.
    /** If cell holds a non-allied rival business, 50% chance to send unit against it. */
    tryTargetBusinessAt(cell: number, unit: CCharacter) {
      // register/stack-local &this->world, Players.md §3
      if (this.world.isCellInMapBounds(cell) === 0) {
        return 0;
      }
      const objId = this.world.getCellObjectId(cell);
      // CWorld object by id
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
      let cmd = new CExtortCommand().initExtortCommand(this.world, building, unit);   // decision X2 (ctor sub_428bc8 = CExtortCommand)
      const issuerId = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId);
      this.world.issueCommand(cmd);
      return 1;
    }

    // Original: sub_461781 at 0x461781
    // vtable slot +0x120; thiscall (ecx = this, s0 = unit), ret 4 (0x4617df). Searches square rings of growing
    // radius around the unit's cell (vt+0x60 = packed x | y<<16) and calls this->vt+0x150 (sub_461690) on each
    // cell of the ring border until one returns nonzero, for at most 0x1f4 rings.
    /** Scan growing square rings around the unit for a rival business to target. */
    searchBusinessTargetNear(unit: CCharacter) {
      const pos = unit.getPosition();
      const posX = int16(pos);               // word [ebp-0x20] (low half; only 16-bit sums are used)
      const posY = highInt16(pos);               // word [ebp-0x1e] (high half; `add ecx, dword [ebp-0x1e]` low 16 bits)
      let ringMax = 1;
      let ringCount = 0;
      let ringMin = -1;
      let res = pos;                         // eax at the first ring = vt+0x60 result
      let coord;
      for (;;) {
        if (ringMin <= ringMax) {
          // ---- 0x4617e2: rows y = posY + var_10 and y = posY + var_18, x from posX + var_10 to posX + var_18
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
          // ---- 0x461852: columns x = posX + var_10 and x = posX + var_18, y from posY + var_10 to posY + var_18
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
    // vtable slot +0x140; thiscall (ecx = this, s0 = own unit), ret 4 (0x4619ff). Gives an idle AI unit an order:
    // attack target unit (+0x1e4 → +0x1f4), attack the local player's HQ (+0x1ec), attack the target player's HQ
    // (+0x1e8 → +0x1f0) — all CUnitOrderCommand mode 3 — or else, by income vs param +0x220, either this->vt+0x120
    // (sub_461781, business search) or a CUnitOrderCommand mode 2 on its own HQ when the HQ distance >= 10.0f.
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
          // ---- 0x461a02: push 0x60; call sub_46a378; add esp, 4; mov edi, eax
          cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, this.intruderTarget, unit, 3);   // decision X2 (ctor sub_4284b0 = CUnitOrderCommand)
          const issuerId = this.getObjectId();
          cmd.setIssuingPlayerId(issuerId);
          return this.world.issueCommand(cmd);
        }
        if (this.isAttackingLocalPlayer !== 0) {
          const localPlayer = this.world.getLocalPlayer();
          if (this.getRelation(localPlayer) !== 2) {
            // ---- 0x461a44..0x461a47: lea ecx, [ebx+8]; [ebp-4] = ecx (register/stack-local &this->world)
            cmd = this.world.getLocalPlayer();
            const localHq = cmd.findHeadquarters();
            if (localHq === 0) {
              return localHq;
            }
            cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, localHq, unit, 3);   // decision X2
            const issuerId2 = this.getObjectId();
            cmd.setIssuingPlayerId(issuerId2);
            return this.world.issueCommand(cmd);
          }
        }
        if (this.isAttackingRival !== 0) {
          if (this.getRelation(this.rivalTarget) !== 2) {
            // ---- 0x461aaa..0x461ab2: ecx = [ebx+0x1f0]; call [vt+0x8c]
            const p_1f0 = this.rivalTarget;
            const rivalHq = p_1f0.findHeadquarters();
            if (rivalHq === 0) {
              return rivalHq;
            }
            cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, rivalHq, unit, 3);   // decision X2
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
        // ---- 0x461971..0x46197c: push esi; ecx = ebx; call [vt+0x120]; jmp 0x4619f9
        return this.searchBusinessTargetNear(unit);
      }
      // ---- 0x46197e..0x46198b: ecx = esi; call [vt+0x18c]; cmp eax, 5; je 0x4619f9
      res = unit.getUnitType();
      if (res === 5) {
        return res;
      }
      const hq = this.findHeadquarters();
      if (hq === 0) {
        return hq;
      }
      // [ebp-8]: float local written by the callee (slot +0x100 stores through s0 and returns s0)
      const distOut = localRef(0);
      const distPtr = hq.getDistanceTo(distOut, unit);
      const st0 = fromDouble(distPtr.get());
      const sw = fcomSW(st0, fromDouble(ro_f32(0x491180)));
      if ((sw & 0x400) === 0) {                 // PF = C2, unordered → create
        if ((sw & 0x100) !== 0) {               // CF = C0: value < 10.0
          // UNVERIFIED: eax = fnstsw result of 0x4619b5; only ax is defined (upper 16 bits = vt+0x100's pointer).
          return sw;
        }
      }
      // ---- 0x4619bc..0x4619c6: push 0x60; call sub_46a378; add esp, 4; mov edi, eax
      cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, hq, unit, 2);   // decision X2
      const issuerId4 = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId4);
      return this.world.issueCommand(cmd);    // → 0x4619f9
    }

    // Original: sub_461b05 at 0x461b05
    // vtable slot +0x124; fastcall (ecx = this), plain ret. Returns the first list-1 object that is active (vt+0x54),
    // vt+0x18c != 7, owned by this player (vt+0x78) and whose vt+0xa0 is 0; else 0.
    /** Return first owned active non-Cadillac unit with no current command. */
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
    // vtable slot +0x128; fastcall (ecx = this), plain ret. If the player has an HQ (vt+0x8c), posts a
    // CRecruitCommand (sub_4274b5) with id 0 on it.
    /** Post a recruit command for unit type 0 (thug) on the HQ. */
    recruitThug() {
      const hq = this.findHeadquarters();
      if (hq === 0) {
        return hq;
      }
      let cmd = new CRecruitCommand().initRecruitCommand(this.world, hq, 0);   // decision X2 (ctor sub_4274b5 = CRecruitCommand)
      const issuerId = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_461bd7 at 0x461bd7
    // vtable slot +0x158; fastcall (ecx = this), plain ret. Picks a CRecruitCommand id from the requirement checks
    // vt+0xb8 (sub_4310a0): cat 6 → 2, cat 3 → 9, cat 2 → 8, else (vt+0xb8(0) != 0).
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
      // inc eax  → 1 - CF, CF = (eax <u 1)
      return favours === 0 ? 0 : 1;
    }

    // Original: sub_461c40 at 0x461c40
    // vtable slot +0x12c; fastcall (ecx = this), plain ret. If the player has an HQ (vt+0x8c), posts a
    // CRecruitCommand on it with the id chosen by vt+0x158 (sub_461bd7).
    /** Post a recruit command on the HQ for the type chosen by chooseRecruitType. */
    recruitBestUnit() {
      const hq = this.findHeadquarters();
      if (hq === 0) {
        return hq;
      }
      const unitType = this.chooseRecruitType();
      let cmd = new CRecruitCommand().initRecruitCommand(this.world, hq, unitType);   // decision X2 (ctor sub_4274b5 = CRecruitCommand)
      const issuerId = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_461ca8 at 0x461ca8
    // vtable slot +0x130; fastcall (ecx = this), plain ret. For every list-1 object that is active (vt+0x54),
    // vt+0x18c != 7 and != AI param +0x240, owned by this player (vt+0x78), vt+0xa0 == 0 and vt+0x11c == 0,
    // calls this->vt+0x140 (sub_4618d0) on it.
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
    // vtable slot +0x144; thiscall (ecx = this, s0 = building), ret 4 (0x461d74). Scans the 0xa1-entry, 0x30-stride
    // read-only table at 0x48ef3c and returns the index of the most expensive entry (+0x0) that matches the
    // building (+0x20 == 3 or == building vt+0x16c; +0x8 equal to the building's entry +0x8), this AI's personality
    // (+0xc == this+0x1f8), passes vt+0xcc and is affordable (cash + 100000 > price, unsigned); else 0.
    /** Pick the most expensive affordable business type fitting building and AI personality. */
    chooseBusinessType(building: any) {
      const curType = building.getBusinessType();
      let bestCost = 0;
      let bestType = 0;
      let bizType = 0;
      do {
        const entryOff = int16(bizType) * 0x30;
        const districtPtr = entryOff + 0x48ef5c;
        let match = true;
        if (ro_i32(districtPtr) !== 3) {
          if (building.getDistrictClass() !== ro_i32(districtPtr)) {
            match = false;
          }
        }
        if (match) {
          if (ro_i32(0x48ef44 + entryOff) === ro_i32(0x48ef44 + Math.imul(curType, 0x30)) &&
              ro_i32(0x48ef48 + entryOff) === this.businessPreference &&
              this.canOpenBusiness(int16(bizType)) !== 0) {
            const budget = (this.getCash() + 0x186a0) | 0;
            const cost = ro_i32(0x48ef3c + entryOff);
            if (ugt(budget, cost) && ugt(cost, bestCost)) {
              bestType = int16(bizType);
              bestCost = ro_i32(0x48ef3c + entryOff);
            }
          }
        }
        bizType = (bizType + 1) & 0xffff;
      } while (bizType < 0xa1);
      return bestType;                             // 0x461e09 → 0x461d6b: eax = [ebp-8]; ret 4
    }

    // Original: sub_461e10 at 0x461e10
    // vtable slot +0x13c; fastcall (ecx = this), plain ret. Among this player's list-0 buildings with vt+0 == 0,
    // vt+0x190 == 0 and vt+0xa0 == 0, picks the one nearest to the HQ (HQ vt+0x100 distance, start 10000000.0f) for
    // which vt+0x144 (sub_461d40) returns nonzero, and posts a CUpgradeBusinessCommand (sub_427000) on it with that index.
    /** Open the best affordable business in the empty owned building nearest the HQ. */
    openBusinessNearHq() {
      let bestBuilding = 0;
      let bestDist = toFloat32(fromDouble(ro_f32(0x491184)));
      let bestType = 0;
      const hq = this.findHeadquarters();
      if (hq === 0) {
        return hq;
      }
      const objList = this.world.getCategoryList(0);
      let building = objList.seek(4, 0);
      // [ebp-4]: float local written by the HQ's slot +0x100 (stores through s0 and returns s0)
      const distOut = localRef(0);
      let dist = 0;                            // [ebp-8] float32 (written at 0x461ee7 before any read)
      while (building !== 0) {
        if (building.getOwner() === this && building.getKind() === 0 && building.getIllegalKind() === 0 &&
            building.getCurrentCommand() === 0) {
          const distPtr = building.getDistanceTo(distOut, hq);
          const st0 = fromDouble(distPtr.get());
          dist = toFloat32(st0);
          const sw = fcomSW(st0, fromDouble(bestDist));
          // CF = C0 clear; PF = C2, unordered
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
      // ---- 0x461e59..0x461e5d: cmp dword [ebp-0x18], 0; je 0x461e9c
      if (bestBuilding === 0) {
        return building;
      }
      let p = new CUpgradeBusinessCommand().initUpgradeBusinessCommand(this.world, bestBuilding, bestType);   // decision X2 (ctor sub_427000 = CUpgradeBusinessCommand)
      const issuerId = this.getObjectId();
      p.setIssuingPlayerId(issuerId);
      return this.world.issueCommand(p);
    }

    // Original: sub_461f24 at 0x461f24
    // vtable slot +0x134; fastcall (ecx = this), plain ret (0x461f87). Executes the plan flags set by sub_4620d7:
    // with an HQ whose vt+0xa0 is 0, +0x1d4 → vt+0x12c, else +0x1d8 → vt+0x128; then +0x1dc → vt+0x13c.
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
    // vtable slot +0x14c; thiscall (ecx = this, s0 = player, s1 = int16* count out, s2 = int32* sum out), ret 0xc.
    // Over list-1 objects that are active (vt+0x54) and owned by s0 (vt+0x78): returns the sum of the read-only
    // int16 table 0x491188[vt+0x18c]; *s2 += vt+0x170; *s1 counts those with vt+0x18c == 0.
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
          // read-only int16 table
          strength = (strength + ro_i16(0x491188 + 2 * unitType)) | 0;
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
    // vtable slot +0x154; fastcall (ecx = this), plain ret. With an HQ (vt+0x8c), returns the last list-1 object
    // that is active (vt+0x54), not owned by this player (vt+0x78), vt+0x18c != 7 and nearer than 30.0f to the HQ
    // (HQ vt+0x100); else 0.
    /** Return a rival non-Cadillac unit within 30 cells of the HQ, or null. */
    findIntruderNearHq() {
      const objList = this.world.getCategoryList(1);
      let unit = objList.seek(4, 0);
      const hq = this.findHeadquarters();
      if (hq === 0) {
        return 0;
      }
      let intruder = 0;
      // [ebp-4]: float local written by the HQ's slot +0x100 (stores through s0 and returns s0)
      const distOut = localRef(0);
      while (unit !== 0) {
        if (unit.isAlive() !== 0 && unit.getOwner() !== this && unit.getUnitType() !== 7) {
          const distPtr = hq.getDistanceTo(distOut, unit);
          const st0 = fromDouble(distPtr.get());
          const sw = fcomSW(st0, fromDouble(ro_f32(0x4911a4)));
          // CF = C0 clear; PF = C2, unordered
          if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
            intruder = unit;
          }
        }
        unit = objList.seek(5, 0);
      }
      return intruder;
    }

    // Original: sub_4620d7 at 0x4620d7
    // vtable slot +0x138 (0x4911bc). __thiscall (ecx = this), plain `ret` (0x462331), no stack slots.
    // Recomputes the AI plan flags 0x1d4..0x1ec and the targets 0x1f0 / 0x1f4.
    /** Recompute AI plan flags and target unit/player from strength, cash and income. */
    updatePlan() {
      // six dword stores 0x1d4..0x1e8, then 0x1f4, 0x1f0 (0x1ec not cleared)
      this.wantsRecruitBest = 0;
      this.wantsRecruitThug = 0;
      this.wantsOpenBusiness = 0;
      this.isOutgunned = 0;
      this.isAttackingIntruder = 0;
      this.isAttackingRival = 0;
      this.intruderTarget = 0;
      this.rivalTarget = 0;
      // [ebp-0x28]: the callee writes only its low word (sub_461f88 @0x461fb1 `mov word [ecx], di`);
      // [ebp-0x24]: dword (sub_461f88 @0x461fb7).
      const thugCount = localRef(0);
      const salaryTotal = localRef(0);
      // sub_461f88, ret 0xc
      const strength = this.measureArmyStrength(this, thugCount, salaryTotal);
      let incomeGap = 0x540be400;
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
      const objList = this.world.getCategoryList(2);
      let esi = objList.seek(4, 0);
      if (esi !== 0) {
        // pointer to isOutgunned (+0x1e0), register-local
        const halfStrength = ((strength | 0) / 2) | 0;
        // pointer to rivalTarget (+0x1f0), register-local
        const rivalThugs = localRef(0);                       // [ebp-0x18] out-param (word) of the slot-0x14c call
        const rivalSalary = localRef(0);                       // [ebp-0x10] out-param (dword) of the slot-0x14c call
        do {
          if (esi !== this && esi.isAlive() !== 0 && this.world.getLocalPlayer() === esi) {
            const rivalStrength = this.measureArmyStrength(esi, rivalThugs, rivalSalary);
            if (((rivalStrength + 5) | 0) > (strength | 0)) {
              this.isOutgunned = 1;
            } else if ((halfStrength) > (rivalStrength | 0)) {
              this.rivalTarget = esi;
            }
            // esi vt+0x64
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
        // (cmp [ebx+0x1e0],0; je 0x462189; cmp [ebx+0x218],0; jne 0x462192)
        if ((this.isOutgunned !== 0 && this.aiParams[2] !== 0) || this.aiParams[10] !== 0) {
          const minCash = this.aiParams[11];
          if ((minCash | 0) < (esi | 0) || ((esi | 0) > -60000 && this.intruderTarget !== 0)) {
            this.wantsRecruitBest = 1;
            res = this.chooseRecruitType();
            // read-only table, stride 0x34
            esi = (esi - ro_i32(0x490ef0 + Math.imul(res, 0x34))) | 0;
          }
        }
      }
      if (int16(thugCount.get()) < (this.aiParams[1] | 0) && (this.aiParams[11] | 0) < (esi | 0) && this.wantsRecruitBest === 0) {
        this.wantsRecruitThug = 1;
        esi = (esi - ro_i32(0x490ef0)) | 0;
      }
      if (this.wantsRecruitBest === 0 && this.wantsRecruitThug === 0 && (this.aiParams[11] | 0) < (esi | 0)) {
        const st1 = div(fromInt32(this.aiParams[3]), fromDouble(ro_f32(0x4911a8)));
        // st1 = st1 * st0, pop
        const st0p = mul(st1, fromInt32(this.grossIncome));
        // st0 = [ebp-0x24] vs st1 = product
        const sw = fcomSW(fromInt32(salaryTotal.get() | 0), st0p);
        // fnstsw ax also stores TOP/C1/exception bits (fcomSW yields only C0/C2/C3). This ax is dead: both outcomes
        // overwrite eax before the return (taken → vt+0x158 @0x462240; not taken → 1d4 = 1d8 = 0, so vt+0x64 @0x462265).
        res =(res & 0xffff0000) | (sw & 0xffff);
        // CF = C0 clear; PF = C2 set
        if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
          this.wantsRecruitBest = 1;
          res = this.chooseRecruitType();
          esi = (esi - ro_i32(0x490ef0 + Math.imul(res, 0x34))) | 0;
        }
      }
      if (this.wantsRecruitBest === 0 && this.wantsRecruitThug === 0) {
        res = this.getNetIncome();
        if ((res | 0) > 0x1e8480 && (this.aiParams[11] | 0) < (esi | 0)) {
          res = (incomeGap / 2) | 0;
          if (res > (salaryTotal.get() | 0)) {
            this.wantsRecruitBest = 1;
            res = this.chooseRecruitType();
            esi = (esi - ro_i32(0x490ef0 + Math.imul(res, 0x34))) | 0;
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
      // pop edi/esi/ebx; only caller sub_462590 ignores it
      return res;
    }

    // Original: sub_4623e4 at 0x4623e4
    // vtable slot +0x148 (0x4911bc). __thiscall (ecx = this), plain `ret` (0x46245b), no stack slots.
    // Builds a CBribeAllocationCommand from AI params 5..9 (as float[5]) and posts it to the world.
    /** Post a command setting bribe shares from AI parameters 5..9. */
    applyBribeAllocation() {
      const shares = new Float32Array(5);                 // [ebp-0x14..-0x4]: float[5] stack local
      shares[0] = toFloat32(fromInt32(this.aiParams[5]));
      shares[1] = toFloat32(fromInt32(this.aiParams[6]));
      shares[2] = toFloat32(fromInt32(this.aiParams[7]));
      shares[3] = toFloat32(fromInt32(this.aiParams[8]));
      shares[4] = toFloat32(fromInt32(this.aiParams[9]));
      let cmd = new CBribeAllocationCommand().initBribeAllocationCommand(this.world, shares);   // decision X2 (ctor sub_4287f0 = CBribeAllocationCommand)
      const issuerId = this.getObjectId();
      cmd.setIssuingPlayerId(issuerId);
      return this.world.issueCommand(cmd);
    }

    // Original: sub_462460 at 0x462460
    // vtable slot +0x15c (0x4911bc). __thiscall (ecx = this, s0 = index, s1 = value), ret 8 (0x46247a).
    /** Set an AI tuning parameter (+0x210[index]). */
    setAiParam(index: number, value: number) {
      // UNVERIFIED: no bounds check in the original; an index outside 0..12 writes past aiParams (+0x210) (all callers use 0..11).
      this.aiParams[index] = value | 0;
      return value;
    }

    // Original: sub_462480 at 0x462480
    // vtable slot +0x24 (0x4911bc). __thiscall (ecx = this), plain `ret` (0x46258a), no stack slots.
    // Calls the CPlayer slot-0x24 base, then schedules events 0x44d..0x450 at world time + 60/120/180/180.
    onAddedToWorld() {
      const timeA = new CPtr();                // [ebp-0x24] stack CPtr (decision X2 / X3)
      const dueA = new CPtr();                // [ebp-0x20]
      const timeB = new CPtr();                // [ebp-0x1c]
      const dueB = new CPtr();                // [ebp-0x18]
      const timeC = new CPtr();                // [ebp-0x14]
      const dueC = new CPtr();                // [ebp-0x10]
      const timeD = new CPtr();                 // [ebp-0xc]
      const dueD = new CPtr();                 // [ebp-0x8]
      super.onAddedToWorld();                                    // CPlayer slot 0x24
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
    // vtable slot +0x2c (0x4911bc, event handler). __thiscall (ecx = this, s0 = event code), ret 4.
    // Events 0x44d..0x450 run AI slots 0x130/0x134/0x138/0x148 (the first three reschedule themselves);
    // other codes go to the CPlayer base handler sub_430a58.
    onTimerEvent(eventCode: number) {
      const timeA = new CPtr();                // [ebp-0x18] stack CPtr (decision X2 / X3)
      const dueA = new CPtr();                // [ebp-0x14]
      const timeB = new CPtr();                // [ebp-0x10]
      const dueB = new CPtr();                 // [ebp-0xc]
      const timeC = new CPtr();                 // [ebp-0x8]
      const dueC = new CPtr();                 // [ebp-0x4]
      const eventIdx = int16(eventCode) - 0x44d;
      if (ugt(eventIdx, 3)) {
        return super.onTimerEvent(eventCode);
      }
      // table (read-only, reko Capone_CRT_XIA_0000.asm 0x4911ac):
      switch (eventIdx) {
        case 0: {
          this.orderIdleUnits();
          let time = this.world.copyGameTimeTo(timeA).getValue();
          let interval = getBaseTimeInterval();
          interval = Math.imul(3, interval);
          time = (time + interval) | 0;
          const dueTime = dueA.setValue(time).value;
          this.world.scheduleEvent(this, 0x44d, dueTime);
          break;                                          // fall into 0x4625f8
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
    // vtable slot +0x160 (0x4911bc). __thiscall (ecx = this, s0 = difficulty, low word read), ret 4 (0x462813).
    // Overwrites AI parameters through slot 0x15c (vt+0x15c(index, value)).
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
        return;                                           // eax not set: original returns caller's stale eax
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
      // falls into 0x462811 (eax = its result)
      return this.setAiParam(0xb, -20000);
    }

    // Original: sub_462940 at 0x462940
    // vtable slot +0x88 (0x4911bc). __thiscall (ecx = this), plain `ret` (0x462956). Returns player index + 1.
    getPlayerNumber() {
      // UNVERIFIED: only ax is computed; the upper 16 bits of eax are the upper half of the `this` pointer
      // (_abi.json returns "eax"). The 16-bit value is returned; each caller extends ax itself.
      return ((this.playerIndex + 1) << 16) >> 16;
    }

    // Original: sub_461510 at 0x461510
    // CAIPlayer ctor: thiscall (ecx = this, s0..s2 forwarded to the CPlayer ctor sub_4305a0), ret 0xc (0x461657).
    /** Constructor (CAIPlayer). */
    initAIPlayer(cash: number, world: CWorld, playerId: number): any {
      this.initPlayer(cash, world, playerId);
      setClass(this, CAIPlayer);
      this.wantsRecruitThug = 0;
      this.wantsRecruitBest = 0;
      this.isOutgunned = 0;
      this.wantsOpenBusiness = 0;
      // call sub_46a388 (CRT clock(), crt-library.md §3.1; NOT rand, see spec_gaps)
      const ticks = clock();
      this.businessPreference = (((ticks | 0) % 3) + 1) | 0;
      const ticks2 = clock();
      // AI LCG seed, sub_461660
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
