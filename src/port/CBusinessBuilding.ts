// CBusinessBuilding (part 1) — vtable 0x4803cc, base CStaticObject, size 0xd8.
// Strict port of: sub_420c90, sub_420d80, sub_420e50, sub_420e70, sub_420ec7, sub_420ed5,
// sub_4211f0, sub_421370, sub_421c53, sub_421c60, sub_421c80, sub_421ca0, sub_421cc0, sub_421cf5 (with its
// jump-table fragments sub_421d17, sub_421d42, sub_421d9b, sub_421dcf ported inline), sub_421e40, sub_422056.
//
// Layout used: businessName (+0x44) char[100] (Int8Array), accumulatedIncome (+0xa8) i32,
// unknownAc (+0xac) i8, unknownB0 (+0xb0) i32, businessType (+0xb4) i32 business index, unusedTimeB8 (+0xb8) CPtr {field_0x0}, incomePercent (+0xbc) i16,
// incomePercentF (+0xc0) f32, currentCommand (+0xc4) ptr, buildingAnimFrame (+0xc8) i32, collectorActive (+0xcc) i32, lastDamageTime (+0xd0) CPtr {field_0x0}, displayedBusinessType (+0xd4) i32.
// Business table 0x47ddc0 (161 x 0x30, read-only, CBusinessBuilding.md §7) is read with ro_i32/ro_u32.
// Jump tables (image dwords, verified against Capone.EXE):
//   0x4802bc (sub_421cf5, index = (int16)s0 - 1, 14 entries) = [0x421d17, 0x421d42, 0x421d6f x5, 0x421d87,
//            0x421d9b, 0x421df8, 0x421dcf, 0x421dcf, 0x421df8, 0x421dcf]
//   0x4802f4 (sub_421e40, index = (int16)s0 - 0xb, 4 entries) = [0x421e65, 0x421edc, 0x422004, 0x421f0a]
// Vtable slots called on `this` resolve through 0x4803cc (CBusinessBuilding.md §1). `parentBlock (+0x40)` is the city
// block (CCityBlock 0x47cf28), `owner (+0x14)` the owner player (CPlayer 0x488858 family).
//
// CBusinessBuilding — vtable 0x4803cc, base CStaticObject, size 0xd8.
// Part 2: functions at 0x422070..0x423330.
// Strict port of: sub_422070, sub_422158, sub_422224, sub_422244, sub_422276, sub_422af4, sub_422bc5,
// sub_422c60, sub_422c80, sub_422d82, sub_422de0, sub_422e10, sub_422e50, sub_422e57, sub_422e60,
// sub_422f13, sub_422f50, sub_422fb4, sub_4232c1, sub_423330.
//
// Layout used (_layouts.json "CBusinessBuilding" + CStaticObject/CMapObject/CGameObject):
// world (+0x8) world (CWorld), selected (+0x10) int32, owner (+0x14) owner ptr (CPlayer family), localRelation (+0x18) int32,
// hitPoints (+0x20) u16, selectionMarkerFrame (+0x24) int32, cellPos (+0x28) packed int16 pair {x = lo16, y = hi16} (GameObjectBase.md G2/G3),
// parentBlock (+0x40) block ptr (CCityBlock), accumulatedIncome (+0xa8) int32, businessType (+0xb4) int32 business-table index, incomePercent (+0xbc) int16,
// buildingAnimFrame (+0xc8) int32 animation frame, collectorActive (+0xcc) int32, displayedBusinessType (+0xd4) int32 displayed business index.
// Business table 0x47ddc0, stride 0x30, 161 entries (CBusinessBuilding.md §7) is read-only → ro_* reads.
// Read-only image constants (_globals.json "mutable": false): 0x4802a4 f32 100.0, 0x480364 f64 0.75,
// 0x48036c f64 0.25, 0x480374 f32 0.5, 0x4803a0 f64 0.15, table 0x47fcac..0x47fcc8 (sub_423330).
// Mutable global: 0x48029c (G.data_48029c, "menu-selected building"); 0x4a0cc0 = the CStringTable object.
// Jump tables are read from the EXE (file offset = VA - 0x400C00) and cited at each switch.
//
// CBusinessBuilding — vtable 0x4803cc, base CStaticObject, size 0xd8.
// Part 3: vtable slots at 0x4234a3..0x423a80.
// Strict port of: sub_4234a3, sub_4234c0, sub_4234d0, sub_423500, sub_4237b0, sub_423800, sub_423840,
// sub_423861, sub_423880, sub_4238b0, sub_4238d8, sub_423900, sub_423930, sub_423960, sub_423980,
// sub_423990, sub_4239a0, sub_4239c0, sub_4239e0, sub_423a00, sub_423a10, sub_423a20, sub_423a40,
// sub_423a60, sub_423a80.
//
// Layout used (_layouts.json "CBusinessBuilding" + CStaticObject/CMapObject/CGameObject):
// world (+0x8) world (CWorld), owner (+0x14) owner ptr, localRelation (+0x18) int32, cellPos (+0x28) packed int16 pair
// {x = lo16, y = hi16} (GameObjectBase.md G2/G3), businessName (+0x44) char[100] (Int8Array), accumulatedIncome (+0xa8) int32,
// businessType (+0xb4) int32 business-table index, currentCommand (+0xc4) ptr, collectorActive (+0xcc) int32, lastDamageTime (+0xd0) CPtr { field_0x0 }.
// Business table 0x47ddc0, stride 0x30, 161 entries (CBusinessBuilding.md §7) is read-only → ro_* reads.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_f64, ro_i16, ro_i32, ro_u16, ro_u32 } from "../runtime/image.js";
import { cbyte, fieldPtr, hi16s, i16, idiv32, irem32, lo16s, lo16u, localRef, pack16, setLo16, u16, udiv32, uge, ugt, ule, ult, unported, urem32 } from "../runtime/mem.js";
import { div, fcomSW, fromDouble, fromInt32, mul, sub, toFloat32 } from "../runtime/x87.js";
import { CCommandEx_48da88, CCommand_Id21, CCommand_Id24, CCommand_Id30, CCommand_Id33, CPtr, CStaticObject, randomBelow, setClass } from "./classes.ts";
import { crtFtoUint16, crtFtol, crtLoadDouble, crtUint32ToDouble, sprintf, strncpy } from "./crt.js";
import { getMinutesPerWeek } from "./free_402000.js";
import { addGameTime } from "./free_402d20.js";
import { formatNumberWithSpaces, playGameSound, postGameMessage, readTickCount } from "./free_407e51.js";
import { getBaseTimeInterval } from "./free_40f126.js";
import { getBusinessValueTier } from "./free_41bf1c.js";
import { clearGameHudButton, setGameHudButton } from "./free_433b20.js";
// </imports>

// vtable 0x4803cc
export class CBusinessBuilding extends CStaticObject {
    // Original: sub_420d80 at 0x420d80
    // vtable slot +0x24 (placed on map: schedule timers); fastcall (this), plain ret (0x420e4a).
    onAddedToWorld(): any {
      const nowTmp = new CPtr();  // [ebp-0x18] stack CPtr (decision X2 / X3)
      const nowTmp2 = new CPtr();  // [ebp-0x14] stack CPtr (decision X2 / X3)
      const weekTmp = new CPtr();  // [ebp-0x10] stack CPtr (decision X2 / X3)
      const dueTmp = new CPtr();   // [ebp-0xc] stack CPtr (decision X2 / X3)
      const nowTmp3 = new CPtr();   // [ebp-0x8] stack CPtr (decision X2 / X3)
      super.onAddedToWorld();
      // (&this->world (+0x8), only dereferenced below); call sub_43c150 (ret 4); 0x420da1: push dword [eax]
      const now = this.world.copyGameTimeTo(nowTmp).value;
      this.world.scheduleEvent(this, 1, now);
      const minutesPerWeek = getMinutesPerWeek();
      // (this dword stays on the stack as sub_402d20's 2nd cdecl arg, _abi.md §8)
      const week = weekTmp.setValue(minutesPerWeek).value;
      const now2 = this.world.copyGameTimeTo(nowTmp2).value;
      const dueTime = addGameTime(now2, week);
      const due = dueTmp.setValue(dueTime).value;
      this.world.scheduleEvent(this, 2, due);
      const now3 = this.world.copyGameTimeTo(nowTmp3).value;
      this.world.scheduleEvent(this, 4, now3);
      let result: any = this.world.addToCategoryList(this, 0);
      if (this.owner === 0) {
        return result;
      }
      result = this.world.getLocalPlayer();
      if (result !== this.owner) {
        return result;
      }
      this.world.addToCategoryList(this, 4);
      return this.updateRelation();
    }

    // Original: sub_420e50 at 0x420e50
    // vtable slot +0xe0; fastcall (this), plain ret (0x420e6b). Base call, then +0xd4 = +0xb4.
    updateRelation(): any {
      super.updateRelation();
      const type = this.businessType;
      this.displayedBusinessType = type;
      return type;
    }

    // Original: sub_420e70 at 0x420e70
    // vtable slot +0x1a0; thiscall (this, s0 = float* out), ret 4. s0 is a ref; returns s0.
    /** Writes the district multiplier (1.0, 1.25, ...) into outFactor and returns it. */
    getDistrictIncomeFactor(outFactor: any): any {
      const blk = this.parentBlock;
      const districtClass = blk.getDistrictClass();
      if (districtClass === 0) {
        outFactor.set(toFloat32(fromInt32(1)));
        return outFactor;
      }
      if (districtClass === 1) {
        // ro float32 1.25, _globals.md
        outFactor.set(toFloat32(fromDouble(ro_f32(0x4802ac))));
        return outFactor;
      }
      // ro float32 1.875, _globals.md
      outFactor.set(toFloat32(fromDouble(ro_f32(0x4802b0))));
      return outFactor;
    }

    // Original: sub_420ec7 at 0x420ec7
    // vtable slot +0x1a4; ecx not read (arg1 per Q1, §7a); s0 = float* out (ref, §4), ret 4 (0x420ed2). Returns s0.
    /** Writes constant 1.0 into outFactor; multiplier applied to table +0x18. */
    getRiskFactor(outFactor: any): any {
      const st0 = fromInt32(1);
      outFactor.set(toFloat32(st0));
      return outFactor;
    }

    // Original: sub_420ed5 at 0x420ed5
    // vtable slot +0x2c (timer event); thiscall (this, s0 = event id, read as word), ret 4 (0x42101c). Returns 1.
    onTimerEvent(eventCode: any): any {
      const code = lo16s(eventCode);
      if (code === 0x4) {
        const nowTmp = new CPtr();  // [ebp-0x38] stack CPtr (decision X2 / X3)
        const intervalTmp = new CPtr();  // [ebp-0x34] stack CPtr (decision X2 / X3)
        const dueTmp = new CPtr();  // [ebp-0x30] stack CPtr (decision X2 / X3)
        // CCityBlock sub_41fe80, ret 4
        const blk = this.parentBlock;
        this.collectorActive = blk.getCollectorStatusFor(this) | 0;
        this.scanSurroundings();
        let skip: any = false;
        if (this.owner !== 0) {
          if (this.getIllegalKind() !== 0) {
            skip = true;
          }
        }
        if (!skip) {
          const maxHp = this.getMaxHitPoints();
          if (ugt(maxHp, u16(this.hitPoints))) {
            this.adjustHitPoints(5, 0);
          }
        }
        const interval = getBaseTimeInterval();
        // (this dword stays on the stack as sub_402d20's 2nd cdecl arg, _abi.md §8)
        const intervalVal = intervalTmp.setValue(interval).value;
        const now = this.world.copyGameTimeTo(nowTmp).value;
        const dueTime = addGameTime(now, intervalVal);
        const due = dueTmp.setValue(dueTime).value;
        this.world.scheduleEvent(this, 4, due);
        return 1;
      }
      if (code === 0x1) {
        if (ro_i32(0x47ddc8 + Math.imul(this.businessType, 0x30)) !== 0) {
          return bizTimerEvent1_42101f(this);
        }
      }
      if (code === 0x2) {
        if (ro_i32(0x47ddc8 + Math.imul(this.businessType, 0x30)) !== 0) {
          const nowTmp2 = new CPtr();  // [ebp-0xc] stack CPtr (decision X2 / X3)
          const weekTmp = new CPtr();  // [ebp-0x8] stack CPtr (decision X2 / X3)
          const dueTmp2 = new CPtr();  // [ebp-0x4] stack CPtr (decision X2 / X3)
          this.incomePercent = 0x64;
          // ro float32 100.0, _globals.md
          this.incomePercentF = toFloat32(fromDouble(ro_f32(0x4802a4)));
          if (this.owner === 0) {
            this.collectIncome();
          }
          const minutesPerWeek = getMinutesPerWeek();
          // (this dword stays on the stack as sub_402d20's 2nd cdecl arg, _abi.md §8)
          const week = weekTmp.setValue(minutesPerWeek).field_0x0;
          const now2 = this.world.copyGameTimeTo(nowTmp2).field_0x0;
          const dueTime2 = addGameTime(now2, week);
          const due2 = dueTmp2.setValue(dueTime2).field_0x0;
          this.world.scheduleEvent(this, 2, due2);
        }
      }
      return 1;
    }

    // Original: sub_4211f0 at 0x4211f0
    // vtable slot +0x74 (SetOwner); thiscall (this, newOwner), ret 4 (0x4212bf).
    setOwner(owner: any): any {
      const oldOwner = this.owner;
      if (oldOwner !== owner) {
        let changed: any = 0;
        if (oldOwner !== 0) {
          const localPlayer = this.world.getLocalPlayer();
          const own = this.owner;
          if (localPlayer === own) {
            // CPlayer sub_432b60
            if (own.isAlive() !== 0) {
              this.world.removeFromCategoryList(this, 4);
              // (stays on the stack as sprintf's 3rd arg: sub_467000 pops only its own 2 slots, ret 8)
              const typeName = this.getTypeName();
              const fmt = G.data_4a0cc0.getString(0x1e, changed);
              // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x100] here (X8, unbounded sprintf).
              const msgBuffer = new Int8Array(0x100);   // stack char[0x100] at [ebp-0x100]
              sprintf(msgBuffer, fmt, typeName);
              postGameMessage(1, this.cellPos, msgBuffer);
              changed = 1;
              // sprintf's 3 + sub_408a70's 3 slots
            }
          }
        }
        if (this.world.getLocalPlayer() === owner) {
          this.world.addToCategoryList(this, 4);
          changed = 1;
        }
        if (this.owner === 0) {
          this.accumulatedIncome = 0;
        }
        this.owner = owner;
        if (changed !== 0) {
          this.updateRelation();
        }
      }
      // CCityBlock sub_41fc15, ret 4
      const blk = this.parentBlock;
      return blk.ensureCollectorFor(this);
    }

    // Original: sub_421370 at 0x421370
    // vtable slot +0x10 (draw info panel); thiscall (this, panel, s1), ret 8 (0x421825); [ebp+0xc] is not read.
    // edi = this. [ebp-0x11c..ebp-0x1d] is a char[0x100] sprintf buffer; [ebp-0x1c] a word counter.
    drawInfoPanel(surface: any, shiftHeld: any): any {
      // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x11c] in the sprintf calls below
      // (X8, unbounded sprintf); an overflow would run into the locals at [ebp-0x1c..ebp-0x4].
      const msgBuffer = new Int8Array(0x100); // stack char[0x100] at [ebp-0x11c..ebp-0x1d]
      // loop push ebx
      // sub_437760 takes only its stack arg (_abi.json params [s0]); ecx = panel is not read.
      for (let i: any = 0; ult(i, 6); i = (i + 1) | 0) {
        clearGameHudButton(i);
      }
      // only dereferenced: every `*[ebp-0x14]` below reads edi.world (+0x8))
      tail: {
        if (this.world.getLocalPlayer() === this.owner && this.currentCommand === 0) {
          if (G.data_48029c !== 0 && lo16s(G.data_4802a0) !== 0) {
            if (G.data_48029c !== this) {
              break tail;
            }
            if (lo16s(G.data_4802a0) === 0) {
              break tail;
            }
            let row: any = 0;                 // [ebp-0x1c] word counter (stored as u16)
            let bizType: any = 0;                    // only si is incremented, so esi's upper 16 bits stay 0
            // alias of &this->owner (+0x14), only dereferenced
            do {
              const typeOffset = Math.imul(lo16s(bizType), 0x30);
              const categoryAddr = (typeOffset + 0x47dde4) | 0;   // table entry +0x24 (category)
              next: {
                if (ro_i32(categoryAddr) !== 3) {
                  const blk = this.parentBlock;
                  if (blk.getDistrictClass() !== ro_i32(categoryAddr)) {
                    break next;
                  }
                }
                if (ro_i32(typeOffset + 0x47ddcc) !== ro_i32(0x47ddcc + Math.imul(this.businessType, 0x30))) {
                  break next;
                }
                if (ro_i32(typeOffset + 0x47ddd0) !== lo16s(G.data_4802a0)) {
                  break next;
                }
                // ret 4); test eax, eax; je 0x4219e1
                const own = this.owner;
                if (own.canOpenBusiness(lo16s(bizType)) === 0) {
                  break next;
                }
                if (ult(row & 0xffff, 5)) {
                  // (CPlayer sub_4313c6, ret 4); 0x4218f0: mov ebx, eax
                  const own2 = this.owner;
                  const policePoints = own2.getBusinessPolicePoints(lo16s(bizType));
                  if (policePoints < 1) {
                    const numStr = formatNumberWithSpaces(ro_i32(typeOffset + 0x47ddc4));
                    // pops its 2 slots; the name and eax stay as sprintf args
                    const fmt = G.data_4a0cc0.getString(0x1e, 9);
                    sprintf(msgBuffer, fmt, ro_u32(typeOffset + 0x47ddc0), numStr);
                  } else if (policePoints === 1) {
                    const typeOffset2 = Math.imul(lo16s(bizType), 0x30);
                    const numStr = formatNumberWithSpaces(ro_i32(typeOffset2 + 0x47ddc4));
                    const fmt = G.data_4a0cc0.getString(0x1e, 0xa);
                    sprintf(msgBuffer, fmt, ro_u32(typeOffset2 + 0x47ddc0), numStr);
                  } else {
                    const typeOffset3 = Math.imul(lo16s(bizType), 0x30);
                    const numStr = formatNumberWithSpaces(ro_i32(typeOffset3 + 0x47ddc4));
                    const fmt = G.data_4a0cc0.getString(0x1e, 0xb);
                    sprintf(msgBuffer, fmt, ro_u32(typeOffset3 + 0x47ddc0), numStr, policePoints);
                  }
                  // not read by sub_4383b0, _abi.json
                  // (esi's upper 16 bits are 0, so the pushed dword is (si + 0x1e) & 0xffff)
                  setGameHudButton((bizType + 0x1e) & 0xffff, lo16s(row), 0xad4, msgBuffer, 0x75);
                }
                row = (row + 1) & 0xffff;
              }
              bizType = (bizType + 1) & 0xffff;
            } while (ult(bizType & 0xffff, 0xa1));
            const eax_c = G.data_4a0cc0.getString(0x1e, 0xc);
            // (0x72 pushed at 0x4219ee is its 5th stack arg, _abi.md §8)
            setGameHudButton(8, 5, 0xade, eax_c, 0x72);
            break tail;
          }
          if (this.getIllegalKind() === 0) {
            setGameHudButton(3, 0, 0xadc, G.data_4a0cc0.getString(0x1e, 1), 0x72);
            setGameHudButton(4, 1, 0xae2, G.data_4a0cc0.getString(0x1e, 2), 0x72);
            setGameHudButton(5, 2, 0xae0, G.data_4a0cc0.getString(0x1e, 3), 0x72);
            setGameHudButton(6, 3, 0xada, G.data_4a0cc0.getString(0x1e, 4), 0x72);
            setGameHudButton(7, 4, 0xae4, G.data_4a0cc0.getString(0x1e, 5), 0x72);
          }
          const hp = this.getHitPoints();
          const maxHp = this.getMaxHitPoints();
          if (ult(hp, maxHp)) {
            if (this.getIllegalKind() !== 0) {
              const repairCostPerHp = this.getRepairCost();
              const maxHp3 = this.getMaxHitPoints();
              const hp3 = this.getHitPoints();
              const missingHp = (maxHp3 - hp3) | 0;
              const repairTotal = Math.imul(repairCostPerHp, missingHp);  // low 32 bits used
              const fmt = G.data_4a0cc0.getString(0x1e, 6);
              sprintf(msgBuffer, fmt, repairTotal);
              setGameHudButton(1, 5, 0xad6, msgBuffer, 0x72);
            }
          }
          const hp2 = this.getHitPoints();
          const maxHp2 = this.getMaxHitPoints();
          if (hp2 === maxHp2) {
            if (this.getIllegalKind() !== 0) {
              const st0 = fromInt32(ro_i32(0x47ddc4 + Math.imul(this.businessType, 0x30)));
              // ro float64 0.5, _globals.md; ST0 -> int32, chop
              const salePrice = crtFtol(mul(st0, fromDouble(ro_f64(0x4802b4))));
              const fmt = G.data_4a0cc0.getString(0x1e, 7);
              sprintf(msgBuffer, fmt, salePrice);
              setGameHudButton(0xb, 5, 0xd47, msgBuffer, 0x73);
            }
          }
          if (this.getBusinessCategory() !== 4) {
            break tail;
          }
          // CPlayer sub_431e63
          const own3 = this.owner;
          if (own3.findHeadquarters() === this) {
            break tail;
          }
          if (this.getCurrentCommand() !== 0) {
            const command = this.getCurrentCommand();
            // low byte only
            if ((command.getFactoryId() & 0xff) !== 0x16) {
              break tail;
            }
          }
          const label = G.data_4a0cc0.getString(0x1e, 8);
          setGameHudButton(0xc, 4, 0xd45, label, 0x70);
          break tail;
        }
        if (this.world.getLocalPlayer() === this.owner) {
          break tail;
        }
        if (this.localRelation === 5) {
          break tail;
        }
        if (this.displayedBusinessType !== this.businessType) {
          break tail;
        }
        L42176e: {
          if (this.getIllegalKind() === 0) {
            break L42176e;
          }
          L42160e: {
            L421532: {
              // vt+0x16c == 0 && sub_4212c2(+0xb4) == 0 && player->vt[0xb8](0x26)
              if (this.getDistrictClass() === 0) {
                if (getBusinessValueTier(this.businessType) === 0) {
                  // ecx = ebx; call [vt+0xb8] (CPlayer sub_4310a0, ret 4): the 0x26 is its stack arg
                  const localPlayer = this.world.getLocalPlayer();
                  if (localPlayer.hasFavoursFor(0x26) !== 0) {
                    break L421532;
                  }
                }
              }
              // vt+0x16c == 0 && sub_4212c2 == 1 && vt[0xb8](0x2b)
              if (this.getDistrictClass() === 0) {
                if (getBusinessValueTier(this.businessType) === 1) {
                  const localPlayer2 = this.world.getLocalPlayer();
                  if (localPlayer2.hasFavoursFor(0x2b) !== 0) {
                    break L421532;
                  }
                }
              }
              // vt+0x16c == 0 && sub_4212c2 == 2 && vt[0xb8](0x2f)
              if (this.getDistrictClass() === 0) {
                if (getBusinessValueTier(this.businessType) === 2) {
                  const p_2f = this.world.getLocalPlayer();
                  if (p_2f.hasFavoursFor(0x2f) !== 0) {
                    break L421532;
                  }
                }
              }
              // vt+0x16c == 1 && sub_4212c2 == 0 && vt[0xb8](0x32)
              if (this.getDistrictClass() === 1) {
                if (getBusinessValueTier(this.businessType) === 0) {
                  const p_32 = this.world.getLocalPlayer();
                  if (p_32.hasFavoursFor(0x32) !== 0) {
                    break L421532;
                  }
                }
              }
              // vt+0x16c == 1 && sub_4212c2 == 1 && vt[0xb8](0x35), else 0x42160e
              if (this.getDistrictClass() !== 1) {
                break L42160e;
              }
              if (getBusinessValueTier(this.businessType) !== 1) {
                break L42160e;
              }
              const p_35 = this.world.getLocalPlayer();
              if (p_35.hasFavoursFor(0x35) === 0) {
                break L42160e;
              }
            }
            let favourPrice: any;
            const eax_c = getBusinessValueTier(this.businessType);
            if (eax_c === 0) {
              if (this.getDistrictClass() === 0) {
                // ro float32 18.0, _globals.md
                favourPrice = crtFtol(fromDouble(ro_f32(0x4801e4)));
              } else {
                // ro float32 100.0, _globals.md
                favourPrice = crtFtol(fromDouble(ro_f32(0x480274)));
              }
            } else if (eax_c === 1) {
              if (this.getDistrictClass() === 0) {
                // ro float32 30.0, _globals.md
                favourPrice = crtFtol(fromDouble(ro_f32(0x480220)));
              } else {
                // ro float32 160.0, _globals.md
                favourPrice = crtFtol(fromDouble(ro_f32(0x480298)));
              }
            } else {
              favourPrice = crtFtol(fromDouble(ro_f32(0x480250)));
            }
            if (favourPrice > 1) {
              const fmt = G.data_4a0cc0.getString(0x1e, 0xd);
              sprintf(msgBuffer, fmt, favourPrice);
            } else {
              const fmt = G.data_4a0cc0.getString(0x1e, 0xe);
              sprintf(msgBuffer, fmt);
            }
            setGameHudButton(2, 5, 0xad8, msgBuffer, 0x75);
          }
          L4216cc: {
            // vt+0x16c == 0 && sub_4212c2(+0xb4) == 0 && player->vt[0xb8](0x14)
            if (this.getDistrictClass() === 0) {
              if (getBusinessValueTier(this.businessType) === 0) {
                const localPlayer = this.world.getLocalPlayer();
                if (localPlayer.hasFavoursFor(0x14) !== 0) {
                  break L4216cc;
                }
              }
            }
            // vt+0x16c == 0 && sub_4212c2 == 1 && vt[0xb8](0x18)
            if (this.getDistrictClass() === 0) {
              if (getBusinessValueTier(this.businessType) === 1) {
                const localPlayer2 = this.world.getLocalPlayer();
                if (localPlayer2.hasFavoursFor(0x18) !== 0) {
                  break L4216cc;
                }
              }
            }
            // vt+0x16c == 0 && sub_4212c2 == 2 && vt[0xb8](0x1d), else 0x42176e
            if (this.getDistrictClass() !== 0) {
              break L42176e;
            }
            if (getBusinessValueTier(this.businessType) !== 2) {
              break L42176e;
            }
            const p_1d = this.world.getLocalPlayer();
            if (p_1d.hasFavoursFor(0x1d) === 0) {
              break L42176e;
            }
          }
          let favourPrice2: any;
          const tier = getBusinessValueTier(this.businessType);
          if (tier === 0) {
            // ro float32 36.0, _globals.md
            favourPrice2 = crtFtol(fromDouble(ro_f32(0x48010c)));
          } else if (tier === 1) {
            // ro float32 60.0, _globals.md
            favourPrice2 = crtFtol(fromDouble(ro_f32(0x48013c)));
          } else {
            favourPrice2 = crtFtol(fromDouble(ro_f32(0x480178)));
          }
          if (favourPrice2 > 1) {
            const fmt = G.data_4a0cc0.getString(0x1e, 0xf);
            sprintf(msgBuffer, fmt, favourPrice2);
          } else {
            const fmt = G.data_4a0cc0.getString(0x1e, 0x10);
            sprintf(msgBuffer, fmt);
          }
          setGameHudButton(0xe, 4, 0xdb3, msgBuffer, 0x75);
        }
        // the 0x15 is its stack arg, _abi.md §8
        const localPlayer3 = this.world.getLocalPlayer();
        if (localPlayer3.hasFavoursFor(0x15) === 0) {
          break tail;
        }
        const blk2 = this.parentBlock;
        if (blk2.isBlockTimerExpired() === 0) {
          break tail;
        }
        // ro float32 60.0, _globals.md
        const favourPrice3 = crtFtol(fromDouble(ro_f32(0x480118)));
        if (favourPrice3 > 1) {
          const fmt = G.data_4a0cc0.getString(0x1e, 0x11);
          sprintf(msgBuffer, fmt, favourPrice3);
        } else {
          const fmt = G.data_4a0cc0.getString(0x1e, 0x12);
          sprintf(msgBuffer, fmt);
        }
        setGameHudButton(9, 3, 0xd43, msgBuffer, 0x75);
      }
      // vt+0x68 = sub_422158 pops nothing (plain ret), so the three dwords stay on the stack and become
      // sub_437780's stack args 2..4 (_abi.md §8, 0x42181a).
      const spriteId = this.getSpriteId();
      return surface.drawSprite(lo16s(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_421c53 at 0x421c53
    // vtable slot +0x0 (GetKind); ecx not read (arg1 per Q1, §7a); plain ret (0x421c59).
    getKind(): any {
      return 0;
    }

    // Original: sub_421c60 at 0x421c60
    // vtable slot +0x19c; fastcall (this), plain ret (0x421c7c). Returns table[+0xb4].+0x0c.
    /** Tier/class value (table +0x0c, 1..4) of the business type. */
    getBusinessTier(): any {
      return ro_i32(0x47ddcc + Math.imul(this.businessType, 0x30));
    }

    // Original: sub_421c80 at 0x421c80
    // vtable slot +0x174; fastcall (this), plain ret (0x421c9c). Returns table[+0xb4].+0x04.
    /** Price (table +0x04) of the current business type. */
    getBusinessPrice(): any {
      return ro_i32(0x47ddc4 + Math.imul(this.businessType, 0x30));
    }

    // Original: sub_421ca0 at 0x421ca0
    // vtable slot +0x178; fastcall (this), plain ret (0x421cbc). Returns table[+0xb4].+0x04 (same code as sub_421c80).
    /** Price (table +0x04) of the current business type; used for asset totals. */
    getPropertyValue(): any {
      return ro_i32(0x47ddc4 + Math.imul(this.businessType, 0x30));
    }

    // Original: sub_421cc0 at 0x421cc0
    // vtable slot +0x18 (GetName); fastcall (this), plain ret. Returns a char* (image VA, §4).
    getTypeName(): any {
      if (this.localRelation !== 5) {
        return ro_u32(0x47ddc0 + Math.imul(this.displayedBusinessType, 0x30));
      }
      return G.data_4a0cc0.getString(0x1e, 0x13);
    }

    // Original: sub_421cf5
    // disasm 0x421cf5..0x421e38. vtable slot +0xbc (command request); thiscall (this, s0 = command id, read as word),
    // ret 4. The jump-table fragments sub_421d17, sub_421d42, sub_421d9b, sub_421dcf (and 0x421d6f, 0x421d87, 0x421df8)
    // are its case bodies and are ported inline here.
    issueCommand(commandId: any): any {
      // only di is written; edi's upper 16 bits keep the caller's edi
      const cmd = lo16s(commandId);
      const tableIdx = (cmd - 1) | 0;
      let caseIdx: any = -1;                     // -1: default (0x421df8)
      if (ule(tableIdx, 0xd)) {
        caseIdx = tableIdx;
      }
      // Table 0x4802bc = [0x421d17, 0x421d42, 0x421d6f, 0x421d6f, 0x421d6f, 0x421d6f, 0x421d6f, 0x421d87,
      //                   0x421d9b, 0x421df8, 0x421dcf, 0x421dcf, 0x421df8, 0x421dcf]
      switch (caseIdx) {
        case 0: {
          // ---- 0x421d17 (fragment sub_421d17) ----
          let command: any = new CCommand_Id30().initCommandId30(this.world, this);   // decision X2 (ctor sub_4289a0 = CCommand_Id30)
          return this.world.issueCommand(command);
        }
        case 1: {
          // ---- 0x421d42 (fragment sub_421d42) ----
          let command: any = new CCommand_Id33().initCommandId33(this.world, this, 1);   // decision X2 (ctor sub_445ca4 = CCommand_Id33)
          return this.world.issueCommand(command);
        }
        case 2: case 3: case 4: case 5: case 6: {
          G.data_48029c = this;
          G.data_4802a0 = ((cmd + -2) << 16) >> 16;
          return;                           // eax not set: original returns caller's stale eax
        }
        case 7: {
          G.data_48029c = this;
          G.data_4802a0 = 0;
          return;                           // eax not set: original returns caller's stale eax
        }
        case 8: {
          // ---- 0x421d9b (fragment sub_421d9b) ----
          let command: any = new CCommand_Id24();   // decision X2 (ctor sub_428752 = CCommand_Id24)
          const block = this.getParentBlock();
          command = command.initCommandId24(this.world, block, 1);
          return this.world.issueCommand(command);
        }
        case 10: case 11: case 13: {
          // ---- 0x421dcf (fragment sub_421dcf) ----
          let command: any = new CCommand_Id24().initCommandId24(this.world, this, cmd);   // decision X2 (ctor sub_428752 = CCommand_Id24)
          return this.world.issueCommand(command);
        }
        default: {
          // (ja target, and table entries 9 and 12)
          if (cmd < 0x1e) {
            return;                         // eax not set: original returns caller's stale eax
          }
          let command: any = new CCommand_Id21().initCommandId21(this.world, this, (cmd + -0x1e) | 0);   // decision X2 (ctor sub_427000 = CCommand_Id21)
          const result = this.world.issueCommand(command);
          G.data_4802a0 = 0;
          return result;
        }
      }
    }

    // fragment of sub_421cf5 (jump-table cases 10/11/13), not an entry point

    // Original: sub_421e40 at 0x421e40
    // vtable slot +0x98 (notification); thiscall (this, s0 = event id read as word, s1 = player), ret 8 (0x422035).
    // _abi.json returns "none".
    handleNotification(eventCode: any, sender: any): any {
      const eventIndex = (lo16s(eventCode) - 0xb) | 0;
      if (ugt(eventIndex, 3)) {
        return;                             // eax not set: original returns caller's stale eax
      }
      // table 0x4802f4 = [0x421e65, 0x421edc, 0x422004, 0x421f0a]
      switch (eventIndex) {
        case 0: {
          const ownerPlayer = this.owner;
          if (ownerPlayer === 0) {
            return;                         // eax = 0 (the tested owner) at 0x42202f; _abi.json returns none
          }
          const st0 = fromInt32(ro_i32(0x47ddc4 + Math.imul(this.businessType, 0x30)));
          // ro float64 0.5, _globals.md; ST0 -> int32, chop
          const salePrice = crtFtol(mul(st0, fromDouble(ro_f64(0x4802b4))));
          // CPlayer sub_430790, ret 4
          ownerPlayer.addIncome(salePrice);
          const bizClass = ro_i32(0x47ddcc + Math.imul(this.businessType, 0x30));
          // CCityBlock sub_4208d0
          const blk = this.parentBlock;
          const districtClass = blk.getDistrictClass();
          const newType = this.parentBlock.pickRandomBusinessType(districtClass, bizClass);
          this.setBusinessType(newType);
          this.collectIncome();
          this.setOwner(0);
          return;                           // _abi.json returns none (eax = vt+0x74's result at 0x42202f)
        }
        case 1: {
          if (this.owner === 0) {
            return;                         // eax not set: original returns caller's stale eax
          }
          if (this.getBusinessCategory() !== 4) {
            return;                         // _abi.json returns none (eax = vt+0x1a8's result)
          }
          // CPlayer sub_431fb4, ret 4
          const own = this.owner;
          own.setHeadquarters(this);
          return;                           // _abi.json returns none
        }
        case 2: {
          // alias of &currentCommand (+0xc4)
          const command = this.currentCommand;
          if (command === 0) {
            return;                         // _abi.json returns none (eax = &this->currentCommand (+0xc4) at 0x42202f)
          }
          // low byte only
          if ((command.getFactoryId() & 0xff) !== 0x16) {
            return;                         // _abi.json returns none (eax = vt+0x50's result)
          }
          // re-read currentCommand (+0xc4)
          const command2 = this.currentCommand;
          command2.cancelCommand();
          this.currentCommand = 0;
          return;                           // _abi.json returns none (eax = &this->currentCommand (+0xc4) at 0x42202f)
        }
        case 3: {
          if (sender === 0) {
            return;                         // eax not set: original returns caller's stale eax
          }
          if (this.isAlive() === 0) {
            return;                         // _abi.json returns none (eax = 0 from vt+0x54)
          }
          L421fbb: {
            // vt+0x16c == 0 && sub_4212c2(+0xb4) == 0 && edi->vt[0xbc](0x14)
            if (this.getDistrictClass() === 0) {
              if (getBusinessValueTier(this.businessType) === 0) {
                // CPlayer sub_4310f6, ret 4
                if (sender.spendFavoursFor(0x14) !== 0) {
                  break L421fbb;
                }
              }
            }
            // vt+0x16c == 0 && sub_4212c2 == 1 && edi->vt[0xbc](0x18)
            if (this.getDistrictClass() === 0) {
              if (getBusinessValueTier(this.businessType) === 1) {
                if (sender.spendFavoursFor(0x18) !== 0) {
                  break L421fbb;
                }
              }
            }
            // vt+0x16c == 0 && sub_4212c2 == 2 && edi->vt[0xbc](0x1d), else 0x42202f
            if (this.getDistrictClass() !== 0) {
              return;                       // _abi.json returns none
            }
            if (getBusinessValueTier(this.businessType) !== 2) {
              return;                       // _abi.json returns none
            }
            if (sender.spendFavoursFor(0x1d) === 0) {
              return;                       // _abi.json returns none
            }
          }
          if (this.world.getLocalPlayer() === sender) {
            const msg = G.data_4a0cc0.getString(0x1e, 0x14);
            postGameMessage(0, this.cellPos, msg);
          } else {
            if (this.world.getLocalPlayer() === this.owner) {
              const msg = G.data_4a0cc0.getString(0x1e, 0x15);
              postGameMessage(1, this.cellPos, msg);
            }
          }
          this.hitPoints = 0;
          this.onDestroyed(0);
          return;                           // _abi.json returns none (eax = vt+0xfc's result at 0x42202f)
        }
      }
    }

    // Original: sub_422056 at 0x422056
    // vtable slot +0x180; ecx not read (arg1 per Q1, §7a); s0 = business index, ret 4 (0x422066).
    // Returns table[s0].+0x04.
    /** Price (table +0x04) of an arbitrary business type. */
    getPriceOfType(businessType: any): any {
      return ro_i32(0x47ddc4 + Math.imul(businessType, 0x30));
    }

    // Original: sub_422070 at 0x422070
    // vtable slot +0x17c. thiscall (this, s0 = new business index), ret 4 (0x422149). Returns table[s0].+0x04.
    /** Converts to a new business type, adjusts HP and notifies; returns its price. */
    setBusinessType(businessType: any): any {
      let wasFull: any = 0;
      let lhs: any = this.getMaxHitPoints();
      let rhs: any = u16(this.hitPoints);
      if (lhs === rhs) {
        wasFull = 1;
      }
      this.businessType = businessType | 0;
      lhs = this.getMaxHitPoints();
      rhs = u16(this.hitPoints);
      if (ult(lhs, rhs) || lo16u(wasFull) !== 0) {
        this.hitPoints = this.getMaxHitPoints() & 0xffff;
      }
      lhs = this.world.getLocalPlayer();
      rhs = this.owner;
      if (lhs === rhs) {
        this.updateRelation();
      } else {
        if (ro_i32(0x47dde0 + Math.imul(this.businessType, 0x30)) === 2 && rhs !== 0) {
          this.updateRelation();
          const name = this.getTypeName();
          const owner = this.owner;
          const ownerName = owner.getName();
          const fmt = G.data_4a0cc0.getString(0x1e, 0x16);
          // sprintf, caller cleanup
          // Stack-sharing (_abi.md §8, proven): the pushes at 0x4220fa/0x422103 survived the vt+0x74 / sub_467000 calls.
          // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x100] here (X8, unbounded sprintf).
          const msgBuffer = new Int8Array(0x100);           // stack char[0x100] at [ebp-0x100..ebp-0x1]
          sprintf(msgBuffer, fmt, ownerName, name);
          // pops 0: the push stays
          const pos = this.getPosition();
          // 7 slots, incl. sprintf's 4
          // Stack-sharing (_abi.md §8, proven): the buffer pushed at 0x422125 is sub_408a70's 3rd slot; slots 4..7
          // are sprintf's leftover args (buf, fmt, ownerName, name).
          postGameMessage(1, pos, msgBuffer, msgBuffer, fmt, ownerName, name);
        }
      }
      return ro_i32(0x47ddc4 + Math.imul(businessType, 0x30));
    }

    // Original: sub_422158 at 0x422158
    // vtable slot +0x68. fastcall (this), plain ret. Returns a sprite id chosen from the block's kind (+0x40 vt+0x16c),
    // localRelation (+0x18) and table[+0xb4].+0x0c.
    getSpriteId(): any {
      if (this.parentBlock === 0) {
        return 0xc14;
      }
      const blk = this.parentBlock;
      const districtClass = blk.getDistrictClass();
      if (districtClass === 0) {
        return 0xc1e;
      }
      if (districtClass === 1) {
        if (this.localRelation !== 5) {
          const t = ro_i32(0x47ddcc + Math.imul(this.businessType, 0x30));
          if (t === 3) return 0xc13;
          if (t === 2) return 0xc16;
          if (t === 1) return 0xc1c;
          return 0xc1d;
        }
        return 0xc1d;
      }
      if (districtClass === 2) {
        if (this.localRelation !== 5) {
          const t = ro_i32(0x47ddcc + Math.imul(this.businessType, 0x30));
          if (t === 4) return 0xc1b;
          if (t === 3) return 0xc17;
          if (t === 2) return 0xc15;
          return 0xc16;
        }
        return 0xc1b;
      }
      return 0xc14;
    }

    // Original: sub_422224 at 0x422224
    // vtable slot +0x184. fastcall (this), plain ret. Returns +0xa8 and clears it.
    /** Returns the accumulated income and resets it to 0. */
    collectIncome(): any {
      const income = this.accumulatedIncome;
      this.accumulatedIncome = 0;
      return income;
    }

    // Original: sub_422244 at 0x422244
    // vtable slot +0xa8. thiscall (this, s0 = tile drawer, s1 = x, s2 = y), ret 0xc (0x422273).
    drawSprite(tileDrawer: any, x: any, y: any): any {
      let value: any = this.isVisible();
      if (value !== 0) {
        // Stack-sharing (_abi.md §8, proven): the three pushes survive vt+0x68 (it pops none) and become
        // sub_437780's s1..s3.
        value = this.getSpriteId();
        value = tileDrawer.drawSprite(lo16s(value), x, y, -1);
      }
      return value;
    }

    // Original: sub_422276 at 0x422276
    // vtable slot +0xa4 (Draw). thiscall (this, s0 = tile drawer, s1 = x, s2 = y, s3 = block-sprite arg, s4 = animate flag),
    // ret 0x14 (0x422440). Every exit goes through 0x42243c and returns the eax of the last sub_437780 call.
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any): any {
      // Stack-sharing (_abi.md §8, proven): vt+0x174 consumes only the push at 0x42228c ([ebp+0x14]); the pushes at
      // 0x422284/0x422286/0x422289 become sub_437780's s1..s3.
      const blk0 = this.parentBlock;
      let baseResult: any = blk0.getCellSpriteIndex(blockSpriteArg);
      baseResult = tileDrawer.drawSprite(lo16s(baseResult), x, y, -1);

      if (this.localRelation === 3) {
        if (animate !== 0) {
          const n = (this.buildingAnimFrame + 1) | 0;
          this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x70a), 0x4222c5);
        }
        const blk = this.parentBlock;
        blk.isBlockTimerExpired();
        return tileDrawer.drawSprite(0xdc8, x, (y + -0xf) | 0, this.buildingAnimFrame);
      }

      if (ro_i32(0x47ddd0 + Math.imul(this.displayedBusinessType, 0x30)) === 0) {
        const relation = this.localRelation;
        if (relation === 0) {
          if (animate !== 0) {
            // frame = ([esi+0xc8] + 1) % sub_437910(edi, 0x70e) (cdq; idiv)
            const n = (this.buildingAnimFrame + 1) | 0;
            this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x70e), 0x42245f);
          }
          const blk = this.parentBlock;
          if (blk.isBlockTimerExpired() === 0) {
            return tileDrawer.drawSprite(0xd87, x, (y + -0x1e) | 0, -1);
          }
          if (this.collectorActive !== 0) {
            return tileDrawer.drawSprite(0x70e, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
          return tileDrawer.drawSprite(0x70e, x, (y + -0x1e) | 0, 0);
        }
        if (relation === 1) {
          if (animate !== 0) {
            // frame = ([esi+0xc8] + 1) % sub_437910(edi, 0x70f)
            const n = (this.buildingAnimFrame + 1) | 0;
            this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x70f), 0x4224da);
          }
          const blk = this.parentBlock;
          if (blk.isBlockTimerExpired() === 0) {
            return tileDrawer.drawSprite(0xd87, x, (y + -0x1e) | 0, -1);
          }
          return tileDrawer.drawSprite(0x70f, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        if (relation !== 2) {
          return baseResult;
        }
        if (animate !== 0) {
          // frame = ([esi+0xc8] + 1) % sub_437910(edi, 0x70d)
          const n = (this.buildingAnimFrame + 1) | 0;
          this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x70d), 0x42234c);
        }
        const blk = this.parentBlock;
        if (blk.isBlockTimerExpired() !== 0) {
          return tileDrawer.drawSprite(0x70d, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        return tileDrawer.drawSprite(0xd87, x, (y + -0x1e) | 0, -1);
      }

      const relation = this.localRelation;
      if (relation === 0) {
        if (animate !== 0) {
          // frame = ([esi+0xc8] + 1) % sub_437910(edi, 0x710)
          const n = (this.buildingAnimFrame + 1) | 0;
          this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x710), 0x422532);
        }
        const blk = this.parentBlock;
        if (blk.isBlockTimerExpired() === 0) {
          return drawDamaged_422aac(this, tileDrawer, x, y);
        }
        if (this.collectorActive !== 0) {
          const t = ro_i32(0x47dde8 + Math.imul(this.displayedBusinessType, 0x30));
          if (t === 4) {
            return tileDrawer.drawSprite(0xd95, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
          if (t === 3) {
            return tileDrawer.drawSprite(0xd99, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
          if (t === 7) {
            return tileDrawer.drawSprite(0xda9, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
          const idx = (ro_i32(0x47ddd0 + Math.imul(this.displayedBusinessType, 0x30)) - 1) | 0;
          if (ugt(idx, 3)) {
            return tileDrawer.drawSprite(0x710, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
          // table 0x480304 = {0x422624, 0x422603, 0x4225e2, 0x422645}
          switch (idx) {
            case 0: return tileDrawer.drawSprite(0xda5, x, (y + -0x1e) | 0, this.buildingAnimFrame);
            case 1: return tileDrawer.drawSprite(0xda1, x, (y + -0x1e) | 0, this.buildingAnimFrame);
            case 2: return tileDrawer.drawSprite(0xd9d, x, (y + -0x1e) | 0, this.buildingAnimFrame);
            default: return tileDrawer.drawSprite(0xda9, x, (y + -0x1e) | 0, this.buildingAnimFrame); // case 3: 0x422645..0x42265c
          }
        }
        const t = ro_i32(0x47dde8 + Math.imul(this.displayedBusinessType, 0x30));
        if (t === 4) {
          return tileDrawer.drawSprite(0xd95, x, (y + -0x1e) | 0, 0);
        }
        if (t === 3) {
          return tileDrawer.drawSprite(0xd99, x, (y + -0x1e) | 0, 0);
        }
        if (t === 7) {
          return tileDrawer.drawSprite(0xda9, x, (y + -0x1e) | 0, 0);
        }
        const idx = (ro_i32(0x47ddd0 + Math.imul(this.displayedBusinessType, 0x30)) - 1) | 0;
        if (ugt(idx, 3)) {
          return tileDrawer.drawSprite(0x710, x, (y + -0x1e) | 0, 0);
        }
        // table 0x480314 = {0x42273d, 0x422720, 0x422703, 0x42275a}
        switch (idx) {
          case 0: return tileDrawer.drawSprite(0xda5, x, (y + -0x1e) | 0, 0);
          case 1: return tileDrawer.drawSprite(0xda1, x, (y + -0x1e) | 0, 0);
          case 2: return tileDrawer.drawSprite(0xd9d, x, (y + -0x1e) | 0, 0);
          default: return tileDrawer.drawSprite(0xda9, x, (y + -0x1e) | 0, 0);  // case 3: 0x42275a..0x42276d
        }
      }
      if (relation === 1) {
        if (animate !== 0) {
          // frame = ([esi+0xc8] + 1) % sub_437910(edi, 0x711)
          const n = (this.buildingAnimFrame + 1) | 0;
          this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x711), 0x422808);
        }
        const blk = this.parentBlock;
        if (blk.isBlockTimerExpired() === 0) {
          return drawDamaged_422aac(this, tileDrawer, x, y);
        }
        const t = ro_i32(0x47dde8 + Math.imul(this.displayedBusinessType, 0x30));
        if (t === 4) {
          return tileDrawer.drawSprite(0xd96, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        if (t === 3) {
          return tileDrawer.drawSprite(0xd9a, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        if (t === 7) {
          return tileDrawer.drawSprite(0xdaa, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        const idx = (ro_i32(0x47ddd0 + Math.imul(this.displayedBusinessType, 0x30)) - 1) | 0;
        if (ugt(idx, 3)) {
          return tileDrawer.drawSprite(0x711, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        // table 0x480334 = {0x4228ed, 0x4228cc, 0x4228ab, 0x42290e}
        switch (idx) {
          case 0: return tileDrawer.drawSprite(0xda6, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          case 1: return tileDrawer.drawSprite(0xda2, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          case 2: return tileDrawer.drawSprite(0xd9e, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          default: return tileDrawer.drawSprite(0xdaa, x, (y + -0x1e) | 0, this.buildingAnimFrame);  // case 3: 0x42290e..0x422925
        }
      }
      if (relation !== 2) {
        return baseResult;
      }
      if (animate !== 0) {
        // frame = ([esi+0xc8] + 1) % sub_437910(edi, 0x9d3)
        const n = (this.buildingAnimFrame + 1) | 0;
        this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x9d3), 0x4223da);
      }
      const blk = this.parentBlock;
      if (blk.isBlockTimerExpired() === 0) {
        return drawDamaged_422aac(this, tileDrawer, x, y);
      }
      const t = ro_i32(0x47dde8 + Math.imul(this.displayedBusinessType, 0x30));
      if (t === 4) {
        return tileDrawer.drawSprite(0xd97, x, (y + -0x1e) | 0, this.buildingAnimFrame);
      }
      if (t === 3) {
        return tileDrawer.drawSprite(0xd9b, x, (y + -0x1e) | 0, this.buildingAnimFrame);
      }
      if (t === 7) {
        return tileDrawer.drawSprite(0xdab, x, (y + -0x1e) | 0, this.buildingAnimFrame);
      }
      const idx = (ro_i32(0x47ddd0 + Math.imul(this.displayedBusinessType, 0x30)) - 1) | 0;
      if (ugt(idx, 3)) {
        return tileDrawer.drawSprite(0x9d3, x, (y + -0x1e) | 0, this.buildingAnimFrame);
      }
      // table 0x480344 = {0x422a49, 0x422a28, 0x422a07, 0x422a6a}
      switch (idx) {
        case 0: return tileDrawer.drawSprite(0xda7, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        case 1: return tileDrawer.drawSprite(0xda3, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        case 2: return tileDrawer.drawSprite(0xd9f, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        default: return tileDrawer.drawSprite(0xdab, x, (y + -0x1e) | 0, this.buildingAnimFrame);  // case 3: 0x422a6a..0x422a81
      }
    }

    // Original: sub_422af4 at 0x422af4
    // vtable slot +0x154. thiscall (this, s0 = business index), ret 4 (0x422bc2). Income of business s0 scaled by
    // +0xbc/100 and the multipliers of vt+0x198, vt+0x1a0 (only when table.+0x10 == 0) and the owner's vt+0xac.
    computeIncomeForType(businessType: any): any {
      const baseIncome = ro_i32(0x47ddc8 + Math.imul(businessType, 0x30));
      if (baseIncome < 0) {
        return baseIncome;
      }
      let st0: any = div(fromInt32(i16(this.incomePercent)), fromDouble(ro_f32(0x4802a4)));
      const typeOffset = Math.imul(businessType, 0x30);                 // 0x422b26..0x422b28 + 0x422b37: ecx = esi*0x30; [ebp-0x4] = ecx
      st0 = mul(st0, fromInt32(ro_i32(0x47ddc8 + typeOffset)));
      let acc: any = st0;                                   // fstp tbyte [ebp-0x14]
      const conditionFactor = localRef(0);                         // [ebp-0x20] float out-param
      let p: any = this.getConditionIncomeFactor(conditionFactor);
      // fld tbyte [ebp-0x14]
      st0 = mul(fromDouble(p.get()), acc);
      let income: any = crtFtol(st0);
      if (ro_i32(0x47ddd0 + typeOffset) === 0) {
        acc = fromInt32(income);                       // 0x422b62 + 0x422b6b: fild dword [ebp-0x24]; fstp tbyte [ebp-0x14]
        const districtFactor = localRef(0);                       // [ebp-0x1c] float out-param
        p = this.getDistrictIncomeFactor(districtFactor);
        // fld tbyte [ebp-0x14]
        st0 = mul(fromDouble(p.get()), acc);
        income = crtFtol(st0);
      }
      if (this.owner !== 0) {
        acc = fromInt32(income);                       // 0x422b8b + 0x422b90: fild dword [ebp-0x24]; fstp tbyte [ebp-0x14]
        const e = this.getIllegalKind();
        const categoryFactor = localRef(0);                       // [ebp-0x18] float out-param
        const owner = this.owner;
        p = owner.getCategoryMultiplier(categoryFactor, e);
        // fld tbyte [ebp-0x14]
        st0 = mul(fromDouble(p.get()), acc);
        income = crtFtol(st0);
      }
      return income;
    }

    // Original: sub_422bc5 at 0x422bc5
    // vtable slot +0x18c. fastcall (this), plain ret. Income of the own business (+0xb4) scaled by +0xbc/100,
    // vt+0x198 and (only when table.+0x10 == 0) vt+0x1a0.
    /** Current income scaled by condition and district but without owner multiplier. */
    computeIncomeWithoutOwnerBonus(): any {
      const baseIncome = ro_i32(0x47ddc8 + Math.imul(this.businessType, 0x30));
      if (baseIncome < 0) {
        return baseIncome;
      }
      let st0: any = div(fromInt32(i16(this.incomePercent)), fromDouble(ro_f32(0x4802a4)));
      st0 = mul(st0, fromInt32(ro_i32(0x47ddc8 + Math.imul(this.businessType, 0x30))));
      let acc: any = st0;                                    // fstp tbyte [ebp-0xc]
      const conditionFactor = localRef(0);                         // [ebp-0x14] float out-param
      let p: any = this.getConditionIncomeFactor(conditionFactor);
      // fld tbyte [ebp-0xc]
      st0 = mul(fromDouble(p.get()), acc);
      let income: any = crtFtol(st0);
      if (ro_i32(0x47ddd0 + Math.imul(this.businessType, 0x30)) === 0) {
        acc = fromInt32(income);                        // 0x422c35 + 0x422c3e: fild dword [ebp-0x18]; fstp tbyte [ebp-0xc]
        const districtFactor = localRef(0);                       // [ebp-0x10] float out-param
        p = this.getDistrictIncomeFactor(districtFactor);
        // fld tbyte [ebp-0xc]
        st0 = mul(fromDouble(p.get()), acc);
        income = crtFtol(st0);
      }
      return income;
    }

    // Original: sub_422c60 at 0x422c60
    // vtable slot +0x190. fastcall (this), plain ret. Returns table[+0xb4].+0x10.
    /** Illegal-activity kind of the business type (table +0x10; 0 = legal). */
    getIllegalKind(): any {
      return ro_i32(0x47ddd0 + Math.imul(this.businessType, 0x30));
    }

    // Original: sub_422c80 at 0x422c80
    // vtable slot +0x70 (select / deselect). thiscall (this, s0), ret 4 (0x422ceb). _abi.json returns "none".
    setSelected(selected: any): any {
      this.selected = selected | 0;
      if (this.localRelation !== 5 && selected === 1) {
        const off = Math.imul(this.displayedBusinessType, 0x30);
        if (ro_i32(0x47ddd0 + off) === 0) {
          playGameSound(4, 0);
        } else {
          const t = ro_i32(0x47dde8 + off);
          if (t === 4) {
            playGameSound(0x44, 0);
          } else if (t === 3) {
            playGameSound(0x3a, 0);
          } else {
            const idx = (ro_i32(0x47ddd0 + Math.imul(this.displayedBusinessType, 0x30)) - 1) | 0;
            if (ugt(idx, 3)) {
              playGameSound(4, 0);
            } else {
              // table 0x480354 = {0x422d60, 0x422d4f, 0x422d3e, 0x422d71}
              switch (idx) {
                case 0: playGameSound(0x39, 0); break;
                case 1: playGameSound(0x3b, 0); break;
                case 2: playGameSound(0x3c, 0); break;
                default: playGameSound(0x3d, 0); break;      // case 3: 0x422d71..0x422d7a: push 0; push 0x3d
              }
            }
          }
        }
      } else if (selected === 1) {
        playGameSound(9, 0);
      }
      this.selectionMarkerFrame = 0;
      if (selected === 0 && this === G.data_48029c) {
        G.data_48029c = 0;
      }
      return; // eax not set: original returns caller's stale eax (0x422ceb; _abi.json returns "none")
    }

    // Original: sub_422d82 at 0x422d82
    // vtable slot +0x1b0. fastcall (this), plain ret (0x422ddf). Re-rolls the business type from the block's
    // picker and resets the owner. Returns the eax of the final vt+0x74 call.
    /** Picks a new random business type from the block, resets income and owner. */
    rerollBusinessType(): any {
      if (this.world.getLocalPlayer() !== this.owner) {
        this.localRelation = 5;
      }
      const t = ro_i32(0x47ddcc + Math.imul(this.businessType, 0x30));
      const blk = this.parentBlock;
      const r = blk.getDistrictClass();
      // call sub_4202a0 (ret 8). Stack-sharing (_abi.md §8, proven): the push at
      // 0x422da5 survived vt+0x16c and is sub_4202a0's 2nd slot.
      const newType = this.parentBlock.pickRandomBusinessType(r, t);
      this.setBusinessType(newType);
      this.collectIncome();
      return this.setOwner(0);
    }

    // Original: sub_422de0 at 0x422de0
    // vtable slot +0xfc. thiscall (this, s0 unused), ret 4 (0x422e06).
    onDestroyed(killer: any): any {
      playGameSound(1, 0);                                   // cleaned at 0x422e01
      this.notifyChange(0x40);
      return this.world.replaceBuildingWithEmptyLots(this);
    }

    // Original: sub_422e10 at 0x422e10
    // vtable slot +0x1b4. fastcall (this), plain ret. Returns (uint16)trunc(table[+0xb4].+0x18 * *vt+0x1a4()).
    /** Table +0x18 value of the business type times getRiskFactor, as uint16. */
    getRiskLevel(): any {
      const baseRisk = fromInt32(ro_i32(0x47ddd8 + Math.imul(this.businessType, 0x30)));   // fstp tbyte [ebp-0xc]
      const riskFactor = localRef(0);                         // [ebp-0x10] float out-param
      const p = this.getRiskFactor(riskFactor);
      // fld tbyte [ebp-0xc]
      const st0 = mul(fromDouble(p.get()), baseRisk);
      return crtFtoUint16(st0);
    }

    // Original: sub_422e50 at 0x422e50
    // vtable slot +0x1b8. ecx unread. Returns 0.
    /** Stub returning 0; no known callers. */
    unusedQuery1b8(): any {
      return 0;
    }

    // Original: sub_422e57 at 0x422e57
    // vtable slot +0x15c. ecx unread; one stack slot, unread; ret 4 (0x422e5d). Returns 0.
    canBeEnteredBy(mobile: any): any {
      return 0;
    }

    // Original: sub_422e60 at 0x422e60
    // vtable slot +0x198. thiscall (this, s0 = float* out), ret 4. Writes the HP-ratio multiplier into *s0 and returns s0
    // (s0 is a ref, _conventions.md §4).
    /** Writes the HP-ratio income multiplier into outFactor and returns it. */
    getConditionIncomeFactor(outFactor: any): any {
      let maxHp: any = this.getMaxHitPoints();
      let hp: any = u16(this.hitPoints);
      if (maxHp === hp) {
        outFactor.set(toFloat32(fromInt32(1)));
        return outFactor;
      }
      maxHp = this.getMaxHitPoints();
      let intSlot: any = maxHp | 0;
      let st0: any = mul(fromInt32(intSlot), fromDouble(ro_f64(0x480364)));
      hp = u16(this.hitPoints);
      intSlot = hp;
      // ficomp dword [ebp-0x18]
      const sw = fcomSW(st0, fromInt32(intSlot));
      // CF = C0 clear; PF = C2 set
      if ((sw & 0x100) === 0 || (sw & 0x400) !== 0) {
        outFactor.set(toFloat32(fromInt32(0)));
        return outFactor;
      }
      intSlot = hp;
      let acc: any = fromInt32(intSlot);                     // 0x422eba + 0x422ebf: fild dword [ebp-0x18]; fstp tbyte [ebp-0x10]
      maxHp = this.getMaxHitPoints();
      intSlot = maxHp | 0;
      st0 = mul(fromInt32(intSlot), fromDouble(ro_f64(0x480364)));
      // fld tbyte [ebp-0x10]; bytes DE E1: st1 = st0 - st1
      st0 = sub(acc, st0);
      acc = st0;                                       // fstp tbyte [ebp-0x10]
      maxHp = this.getMaxHitPoints();
      intSlot = maxHp | 0;
      st0 = mul(fromInt32(intSlot), fromDouble(ro_f64(0x48036c)));
      // fld tbyte [ebp-0x10]; bytes DE F1: st1 = st0 / st1
      st0 = div(acc, st0);
      outFactor.set(toFloat32(st0));
      return outFactor;
    }

    // Original: sub_422f13 at 0x422f13
    // vtable slot +0x160. fastcall (this), plain ret. Returns trunc((double)((u32)vt+0x178() / (u32)vt+0xf8()) * 0.5f).
    getRepairCost(): any {
      const propertyValue = this.getPropertyValue();
      const maxHp = this.getMaxHitPoints();
      // unsigned 32-bit quotient
      // CBusinessBuilding's slot +0xf8 is sub_4234a3 = dword [0x47ddd4 + 0x30*businessType (+0xb4)], nonzero for every business
      // type 0..160; it is 0 only for an out-of-range type (entry 161).
      const q = udiv32(propertyValue, maxHp, 0x422f33);
      const d = crtUint32ToDouble(q);
      let st0: any = crtLoadDouble(d);                            // fld qword edx:eax
      st0 = mul(st0, fromDouble(ro_f32(0x480374)));
      return crtFtol(st0);
    }

    // Original: sub_422f50 at 0x422f50
    // vtable slot +0x1c0. thiscall (this, s0), ret 4 (0x422fad). Base by the block kind (0 → 10, 1 → 5, else 0) plus a
    // bonus from jump table 0x480378 on s0; negative (as int16) → 0.
    /** Attempt count (by district and unit type) at which a capture raises an alarm. */
    getAttemptsBeforeAlarm(unitType: any): any {
      const blk = this.parentBlock;
      const ebx0 = blk.getDistrictClass();
      let attempts: any;
      if (ebx0 === 0) {
        attempts = 0xa;
      } else if (ebx0 === 1) {
        attempts = 5;
      } else {
        attempts = 0;
      }
      if (!ugt(unitType, 9)) {
        // table 0x480378 = {0x422fa0, 0x422fb0, 0x422f90, 0x422f96, 0x422f9c,
        // 0x422fa0, 0x422fa0, 0x422fa0, 0x422fb0, 0x422f96}
        switch (unitType) {
          case 1: case 8: attempts = setLo16(attempts, attempts + 1); break;
          case 2: attempts = setLo16(attempts, attempts + 3); break;
          case 3: case 9: attempts = setLo16(attempts, attempts + 5); break;
          case 4: attempts = setLo16(attempts, attempts + -2); break;
          default: break;                                        // cases 0, 5, 6, 7: 0x422fa0
        }
      }
      let result: any = 0;
      if (lo16s(attempts) >= 0) {
        result = attempts;
      }
      return result;
    }

    // Original: sub_422fb4 at 0x422fb4
    // vtable slot +0x164. thiscall (this, s0 = attacking object, s1 = int16 in the low word), ret 8.
    // Returns 1 (not captured / captured by the attacker) or 0.
    attemptCapture(attacker: any, attemptCount: any): any {
      let attempts: any = lo16s(attemptCount);
      if (attacker.getKind() !== 5) {
        return 1;
      }
      if (attacker.getOwner() === this.owner) {
        return 1;
      }
      let value: any = this.computeCaptureChance(attacker);
      let flag: any = (attempts > 0) ? 1 : 0;
      value = (value - Math.imul(flag, 0x2d)) | 0;
      flag = (this.owner !== 0) ? 1 : 0;
      value = (value - Math.imul(flag, -0xf)) | 0;
      let chance: any = lo16s(value);
      let hpValue: any = this.getHitPoints();
      const hpFloat = fromInt32(hpValue);                  // 0x423029 + 0x423031: fild dword [ebp-0x128]; fstp tbyte [ebp-0x10]
      hpValue = this.getMaxHitPoints();
      // fld tbyte [ebp-0x10]
      // (bytes DE F9: st1 = st1 / st0 → var_10 / fild)
      const st0 = div(hpFloat, fromInt32(hpValue));
      const hpRatio = toFloat32(st0);

      if (this.owner === 0) {
        value = this.getAttemptsBeforeAlarm(attacker.getUnitType());
        if (lo16s(value) === attempts) {
          let alarmCmd: any = new CCommandEx_48da88().initCommandEx48da88(this.world, attacker, 0);
          const timeBuf = new CPtr();           // [ebp-0x114] stack CPtr (decision X2 / X3)
          const tick = this.world.copyGameTimeTo(timeBuf).field_0x0;
          this.world.scheduleEvent(alarmCmd, 1, tick);
          chance = lo16s(chance + -0x64);
          const a = attacker.getOwner();
          if (a === this.world.getLocalPlayer()) {
            const name = this.getTypeName();
            const fmt = G.data_4a0cc0.getString(0x1e, 0x17);
            // sprintf, caller cleanup
            // Stack-sharing (_abi.md §8, proven): the push at 0x423287 survived sub_467000.
            // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x110] here (X8, unbounded sprintf).
            const msgBuffer = new Int8Array(0x100);         // stack char[0x100] at [ebp-0x110..ebp-0x11]
            sprintf(msgBuffer, fmt, name);
            // pops 0: the push stays
            const pos = this.getPosition();
            // 6 slots, incl. sprintf's 3
            // Stack-sharing (_abi.md §8, proven): the buffer pushed at 0x4232a9 is sub_408a70's 3rd slot; slots 4..6 are
            // sprintf's leftover args (buf, fmt, name).
            postGameMessage(1, pos, msgBuffer, msgBuffer, fmt, name);
          }
        } else {
          value = this.getAttemptsBeforeAlarm(attacker.getUnitType());
          if (lo16s(value) < attempts) {
            chance = lo16s(chance + -0x64);
          }
        }
      }

      let goSuccess: any;                                      // true → 0x4230d7, false → 0x423178
      if (this.getIllegalKind() === 0 &&
          // not read per _abi.json
          lo16s(randomBelow(0x64)) <= chance) {
        goSuccess = true;
      } else {
        // CF = C0 clear; PF = C2 set
        const sw = fcomSW(fromDouble(hpRatio), fromDouble(ro_f64(0x4803a0)));
        goSuccess = !((sw & 0x100) === 0 || (sw & 0x400) !== 0);
      }

      if (goSuccess) {
        const a = attacker.getOwner();
        if (a === this.world.getLocalPlayer()) {
          const r = (readTickCount() % 6) | 0;
          if (ugt(r, 4)) {
            playGameSound(0x4a, 0);
          } else {
            // table 0x4803a8 = {0x423109, 0x423117, 0x423125, 0x423133, 0x423141}
            switch (r) {
              case 0: playGameSound(0x45, 0); break;
              case 1: playGameSound(0x46, 0); break;
              case 2: playGameSound(0x47, 0); break;
              case 3: playGameSound(0x48, 0); break;
              default: playGameSound(0x49, 0); break;        // case 4: 0x423141..0x42314a: push 0; push 0x49
            }
          }
        }
        this.setOwner(attacker.getOwner());
        return 1;
      }

      if (attempts === 0) {
        const a = attacker.getOwner();
        if (a === this.world.getLocalPlayer()) {
          const r = (readTickCount() % 5) | 0;
          if (ugt(r, 3)) {
            playGameSound(0x34, 0);
          } else {
            // table 0x4803bc = {0x4231af, 0x4231bd, 0x4231cb, 0x4231d9}
            switch (r) {
              case 0: playGameSound(0x30, 0); break;
              case 1: playGameSound(0x31, 0); break;
              case 2: playGameSound(0x32, 0); break;
              default: playGameSound(0x33, 0); break;        // case 3: 0x4231d9..0x4231e2: push 0; push 0x33
            }
          }
        }
      }
      return 0;
    }

    // Original: sub_4232c1 at 0x4232c1
    // vtable slot +0x1c4. ecx unread; thiscall (this, s0 = object), ret 4. Value of s0 by its vt+0x18c kind when
    // its vt+0x0 kind is 5.
    /** Capture-chance weight of a character by its unit type (0 if not a character). */
    getUnitCaptureInfluence(unit: any): any {
      if (unit.getKind() !== 5) {
        return 0;
      }
      const unitType = unit.getUnitType();
      if (unitType === 0) {
        return 5;
      }
      if (unitType === 1 || unitType === 8) {
        return 6;
      }
      if (unitType === 2) {
        return 0xa;
      }
      if (unitType === 3 || unitType === 9) {
        return 0x14;
      }
      return 0;
    }

    // Original: sub_423330 at 0x423330
    // vtable slot +0x1bc. thiscall (this, s0 = object), ret 4 (0x4234a0). Base value interpolated from the read-only
    // table 0x47fcb0 (8-byte entries {int16 value @+0, int32 threshold @+4}; 0x47fcac = threshold before entry 0) by
    // vt+0x188, then adjusted by sub_4232c1-style values (vt+0x1c4) of the objects in the 9×9 cell square around +0x28:
    // subtracted when the object's vt+0x78 differs from s0's vt+0x78, added when equal. The result is in ax; the upper
    // eax half is that of the last loop compare (lo16s(cellPos (+0x28)) + 4), reproduced literally.
    /** Capture percentage from income bracket, adjusted by nearby friendly/enemy units. */
    computeCaptureChance(attacker: any): any {
      const income = this.computeIncome();
      let tier: any = 0;
      if (ro_i32(0x47fcb4) < income) {
        let value: any;
        do {
          tier = lo16s(tier + 1);
          value = ro_i32(0x47fcb4 + 8 * tier);
        } while (value < income);
      }
      const tierOffset = tier << 3;
      let value: any = ro_i16(0x47fcb0 + tierOffset);
      const ebxAddr = 0x47fcb8 + tierOffset;
      value = (value - ro_i16(ebxAddr)) | 0;
      let tmp: any = ro_i32(0x47fcb4 + tierOffset);
      const upperThreshold = tmp;
      tmp = (tmp - income) | 0;
      value = Math.imul(value, tmp);                          // edx:eax; edx is discarded by the cdq below
      tmp = (upperThreshold - ro_i32(0x47fcac + tierOffset)) | 0;
      // esi is never 0: the scan (0x423356..0x423368) stops at k <= 3 (threshold 0x47fccc = 0x7fffffff >= any int32),
      // and the thresholds 0, 25000, 100000, 1000000, 0x7fffffff (0x47fcac + 8k) strictly increase.
      value = idiv32(value, tmp, 0x4233a4);
      value = (value + ro_i32(ebxAddr)) | 0;                  // dword read at 0x47fcb8 + off
      let chance: any = lo16s(value);
      const attackerOwner = attacker.getOwner();
      value = (lo16s(this.cellPos) + 4) | 0;
      let cellX: any = lo16s(lo16s(this.cellPos) + -4);
      if (value >= cellX) {
        do {
          value = (hi16s(this.cellPos) + 4) | 0;
          let cellY: any = lo16s(hi16s(this.cellPos) + -4);
          if (value >= cellY) {
            let yLimit: any;
            do {
              // packed: lo = [ebp-0x20], hi = [ebp-0x1e]
              if (this.world.isCellInMapBounds(pack16(cellX, cellY)) !== 0) {
                const idx = this.world.getCellObjectId(pack16(cellX, cellY));
                const w = this.world;
                const cell = w.getObjectById(idx);
                const occupant = cell.getFirstOccupant();
                if (occupant !== 0) {
                  if (occupant.getOwner() !== attackerOwner) {
                    chance = lo16s(chance - this.getUnitCaptureInfluence(occupant));
                  } else {
                    chance = lo16s(chance + this.getUnitCaptureInfluence(occupant));
                  }
                }
              }
              cellY = lo16s(cellY + 1);
              yLimit = (hi16s(this.cellPos) + 4) | 0;
            } while (yLimit >= cellY);
          }
          cellX = lo16s(cellX + 1);
          value = (lo16s(this.cellPos) + 4) | 0;
        } while (value >= cellX);
      }
      return setLo16(value, chance) | 0;                    // upper half of eax kept
    }

    // Original: sub_4234a3 at 0x4234a3
    // vtable slot +0xf8. fastcall (this), plain ret (0x4234bf). Returns table[+0xb4].+0x14.
    getMaxHitPoints(): any {
      return ro_i32(0x47ddd4 + Math.imul(this.businessType, 0x30));
    }

    // Original: sub_4234c0 at 0x4234c0
    // vtable slot +0xe8. ecx unread. Returns 4.
    getVisionRadius(): any {
      return 4;
    }

    // Original: sub_4234d0 at 0x4234d0
    // vtable slot +0xb8. fastcall (this), plain ret.
    getPickHeight(): any {
      if (this.localRelation === 5) {
        return 0;
      }
      let height: any = 0x1c;
      if (this.localRelation !== 3) {
        height = (height & 0xffffff00) | 0x2c;     // upper bytes of 0x1c are 0 → 0x2c
      }
      return height;
    }

    // Original: sub_423500 at 0x423500
    // vtable slot +0x5c. fastcall (this), plain ret (0x4237ab). PseudoC's "arg2 @ edi" is not an input
    // (_abi.json psc_mismatch; edi is written at 0x4235ec before any read).
    // Locals: var_38 = word [ebp-0x38] (radius from vt+0xe8), var_3c = word [ebp-0x3c] (x),
    // var_3a = word [ebp-0x3a] (y), var_34 = dword [ebp-0x34] (chosen object), var_30/var_2e = words [ebp-0x30]/[ebp-0x2e]
    // (grid column/row). [ebp-0x18] / [ebp-0x20] = movsx var_38.
    scanSurroundings(): any {
      let result: any = this.world.getLocalPlayer();
      if (result === this.owner) {
        result = this.getBusinessCategory();
        if (result !== 7) {
          return super.scanSurroundings();
        }
      }
      result = this.getBusinessCategory();
      if (result !== 7) {
        return result;
      }
      let target: any = 0;
      const visionRadius = this.getVisionRadius();
      const radius = lo16s(visionRadius);
      // call sub_447870; add esp, 0x10 (cdecl, 4 slots). 0x4a0fa4 = uint8[31*31] scratch grid.
      this.world.computeVisibilityArea(G.data_4a0fa4, this.cellPos, visionRadius);
      // movsx ecx, cx. (The upper half of ecx stored to
      // [ebp-0xc] at 0x423588 is never used: only bx of [ebp-0xc]-[ebp-0x38] is kept, 0x42359a.)
      const cellX = lo16s(this.cellPos);
      // only the low 16 bits
      let x: any = i16(cellX - radius);
      if ((cellX + radius) >= x) {
        do {
          const cellY = hi16s(this.cellPos);
          // low 16 bits only
          let y: any = i16(cellY - radius);
          if ((cellY + radius) >= y) {
            // pointers dereferenced locally only
            do {
              // only ax kept: G2 i32-trunc16
              const gridX = i16(x - this.cellPos + radius);
              // mov word [ebp-0x2e], ax. The dword at +0x2a straddles into +0x2c (G3); only ax is kept, so this is
              // hi16s(cellPos (+0x28)) arithmetic truncated to 16 bits.
              const gridY = i16(y - hi16s(this.cellPos) + radius);
              // packed: lo = var_3c, hi = var_3a
              // (= [this+8]); call sub_43bfb0; test eax, eax; je 0x42370e
              if (this.world.isCellInMapBounds(pack16(x, y)) !== 0) {
                // imul (movsx var_2e) (low 32 bits)
                // The original does no bounds check on this index; cbyte throws if it falls outside the 964-byte grid
                // (adjacent .bss cannot be represented).
                const idx = (Math.imul((2 * radius + 1) | 0, gridY) + gridX) | 0;
                if (cbyte(G.data_4a0fa4, idx) !== 0) {
                  // CWorld slot +0x4 = sub_43ab22, ret 4
                  const w = this.world;
                  const objectId = w.getCellObjectId(pack16(x, y));
                  const w2 = this.world;
                  const obj = w2.getObjectById(objectId);
                  const occupant = obj.getFirstOccupant();
                  if (this.world.getLocalPlayer() === this.owner) {
                    obj.markSeen();
                    obj.updateRelation();
                    if (occupant !== 0) {
                      occupant.markSeen();
                      occupant.updateRelation();
                    }
                  }
                  if (occupant !== 0) {
                    if (occupant.getKind() === 5) {
                      if (occupant.isAlive() !== 0) {
                        if (occupant.isVisibleTo(0) !== 0) {
                          let take: any = false;
                          if (this.owner !== 0) {
                            const occupantOwner = occupant.getOwner();
                            const owner = this.owner;
                            if (owner.getRelation(occupantOwner) === 1) {
                              take = true;
                            }
                          }
                          if (!take && occupant.getOwner() === 0) {
                            take = true;
                          }
                          if (take) {
                            target = occupant;
                          }
                        }
                      }
                    }
                  }
                }
              }
              y = i16(y + 1);
              // movsx ecx, var_3a
            } while ((hi16s(this.cellPos) + radius) >= y);
          }
          x = i16(x + 1);
          // movsx ecx, var_3c; cmp eax, ecx; jge 0x4235b8 (signed)
        } while ((lo16s(this.cellPos) + radius) >= x);
        result = (lo16s(this.cellPos) + radius) | 0;           // eax at 0x423740 after the loop exit (0x42372e..0x423731)
      } else {
        // eax at 0x423740 via the jl at 0x4235a3 is [ebp-0x10] = this+0x28 (0x423582: mov eax, [ebp-0x10])
        result = fieldPtr(this, 0x28);
      }
      if (target === 0) {
        return result;
      }
      this.attack(target);
      if (this.isVisible() === 0) {
        if (target.isVisible() === 0) {
          result = target.getKind();
          if (result !== 5) {
            return result;
          }
          const host = target.getHostObject();
          result = host.isVisible();
          if (result === 0) {
            return result;
          }
        }
      }
      playGameSound(5, 0);
      // UNVERIFIED: sub_408a92 returns "none"; the original returns whatever eax sub_408a92 leaves: the
      // nonzero vt+0xdc result that led to 0x423799 when [0x477994] == 0, else sub_41d670's eax (which may be the CApp
      // pointer, 0x41d6f1). Never consumed: sub_423500 is reached only as slot +0x5c of 0x4803cc (no direct call), and
      // the vt+0x5c sites that use eax never hold a CBusinessBuilding: 0x415028 tests a sub_42fe20 command/control
      // object (sub_414fd0), and 0x45ad89 / 0x45ad94 use s0 of sub_45ace0, whose vt+0x58 takes a stack slot
      // (push @0x45ad23) while 0x4803cc's +0x58 (sub_402900) takes none.
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_4237b0 at 0x4237b0
    // vtable slot +0x11c. fastcall (this), plain ret (0x4237fc). PseudoC is wrong here (CBusinessBuilding.md);
    // the stack trace below is from the disassembly. Returns 1 iff (u32)(this+0xd0 + sub_416790()) >= (u32)now.
    isUnderAttack(): any {
      const intervalTmp = new CPtr();    // [ebp-0x8] stack CPtr (decision X2 / X3)
      const nowTmp = new CPtr();    // [ebp-0x4] stack CPtr (decision X2 / X3)
      const interval = getBaseTimeInterval();
      const intervalRef = intervalTmp.setValue(interval);
      // call sub_402d20 (cdecl; its 2 slots are
      // removed by the add esp, 0x8 at 0x4237f6)
      const expiry = addGameTime(this.lastDamageTime.value, intervalRef.value);
      // kept on the stack; popped at 0x4237f0
      const nowRef = this.world.copyGameTimeTo(nowTmp);
      const now = nowRef.getValue();
      // inc eax  → (u32)eax_3 >= (u32)ecx_1
      return uge(expiry, now) ? 1 : 0;
    }

    // Original: sub_423800 at 0x423800
    // vtable slot +0xec (TakeDamage override). thiscall (this, s0, s1), ret 8 (0x423837).
    adjustHitPoints(delta: any, source: any): any {
      const nowBuf = new CPtr();    // [ebp-0x8] stack CPtr (decision X2 / X3)
      const resultBuf = new CPtr();    // [ebp-0x4] stack CPtr (decision X2 / X3)
      super.adjustHitPoints(delta, source);
      const now = this.world.copyGameTimeTo(nowBuf);
      return this.lastDamageTime.setValueAndCopyTo(resultBuf, now.value);
    }

    // Original: sub_423840 at 0x423840
    // vtable slot +0x1cc. fastcall (this), plain ret (0x423860). PseudoC is wrong here (CBusinessBuilding.md).
    /** True when the business type's illegal kind (table +0x10) is nonzero. */
    isIllegal(): any {
      // inc eax  → 1 iff (u32)table[+0xb4].+0x10 >= 1
      return uge(ro_u32(0x47ddd0 + Math.imul(this.businessType, 0x30)), 1) ? 1 : 0;
    }

    // Original: sub_423861 at 0x423861
    // vtable slot +0x1a8. fastcall (this), plain ret (0x42387d). Returns table[+0xb4].+0x28.
    /** Category code (table +0x28: 0 legal, 2 illegal, 3/4/7 special). */
    getBusinessCategory(): any {
      return ro_i32(0x47dde8 + Math.imul(this.businessType, 0x30));
    }

    // Original: sub_423880 at 0x423880
    // vtable slot +0x108. fastcall (this), plain ret.
    getShotsPerAttack(): any {
      if (this.getBusinessCategory() !== 7) {
        return 0;
      }
      // ST0 → uint16, chop
      return crtFtoUint16(fromDouble(ro_f32(0x47fd90)));
    }

    // Original: sub_4238b0 at 0x4238b0
    // vtable slot +0x10c. thiscall (this, s0 unread), ret 4 (0x4238d5).
    getMinDamage(target: any): any {
      const category = this.getBusinessCategory();
      let result: any = 0;
      if (category === 7) {
        result = ro_u16(0x47fd94);              // upper half of eax is 0
      }
      return result;
    }

    // Original: sub_4238d8 at 0x4238d8
    // vtable slot +0x110. thiscall (this, s0 unread), ret 4 (0x4238fd).
    getMaxDamage(target: any): any {
      const category = this.getBusinessCategory();
      let result: any = 0;
      if (category === 7) {
        result = ro_u16(0x47fd96);              // upper half of eax is 0
      }
      return result;
    }

    // Original: sub_423900 at 0x423900
    // vtable slot +0x114. thiscall (this, s0 unread), ret 4 (0x423925).
    getHitChance(distance: any): any {
      const category = this.getBusinessCategory();
      let result: any = -1;
      if (category === 7) {
        // only ax is replaced; the upper half stays 0xffff
        result = (0xffff0000 | ro_u16(0x47fd9c)) | 0;
      }
      return result;
    }

    // Original: sub_423930 at 0x423930
    // vtable slot +0x170 (also called directly by the ctor at 0x420cdf). thiscall (this, s0 = src), ret 4.
    /** Copies up to 100 chars of name into the business name buffer. */
    setBusinessName(name: any): any {
      // add esp, 0xc. eax = sub_469170's result at ret.
      return strncpy(this.businessName, name, 0x64);
    }

    // Original: sub_423960 at 0x423960
    // vtable slot +0x1c. fastcall (this), plain ret (0x423970). Returns &this->+0x44 (char[100]).
    getDisplayName(): any {
      return this.businessName;
    }

    // Original: sub_423980 at 0x423980
    // vtable slot +0x64. ecx unread. Returns 1.
    getFootprintSize(): any {
      return 1;
    }

    // Original: sub_423990 at 0x423990
    // vtable slot +0x7c. ecx unread, s0 unread, ret 4 (0x423999). Returns 1.
    isDistantFromCell(cellPos: any): any {
      return 1;
    }

    // Original: sub_4239a0 at 0x4239a0
    // vtable slot +0x9c: Set(+0xc4). thiscall (this, s0), ret 4 (0x4239b6).
    setCurrentCommand(command: any): any {
      this.currentCommand = command;
      return command;
    }

    // Original: sub_4239c0 at 0x4239c0
    // vtable slot +0xa0: Get(+0xc4). fastcall (this), plain ret (0x4239d3).
    getCurrentCommand(): any {
      return this.currentCommand;
    }

    // Original: sub_4239e0 at 0x4239e0
    // vtable slot +0xd4. fastcall (this), plain ret (0x4239f5). Forwards to this->vt[0x11c].
    shouldFlashOnMinimap(): any {
      return this.isUnderAttack();
    }

    // Original: sub_423a00 at 0x423a00
    // vtable slot +0x158. ecx unread. Returns 4.
    getStructureKind(): any {
      return 4;
    }

    // Original: sub_423a10 at 0x423a10
    // vtable slot +0x168. ecx unread. Returns 0.
    isSeeThrough(): any {
      return 0;
    }

    // Original: sub_423a20 at 0x423a20
    // vtable slot +0x188. fastcall (this), plain ret (0x423a38). Forwards to this->vt[0x154](this->+0xb4).
    /** Income of the current business type including all bonuses. */
    computeIncome(): any {
      return this.computeIncomeForType(this.businessType);
    }

    // Original: sub_423a40 at 0x423a40
    // vtable slot +0x194: Get(+0xb4). fastcall (this), plain ret (0x423a53).
    /** Returns the business type index (+0xb4). */
    getBusinessType(): any {
      return this.businessType;
    }

    // Original: sub_423a60 at 0x423a60
    // vtable slot +0x1ac: Get(+0xcc). fastcall (this), plain ret (0x423a73).
    /** Returns the cached collector-active flag (+0xcc) taken from the block. */
    getCollectorStatus(): any {
      return this.collectorActive;
    }

    // Original: sub_423a80 at 0x423a80
    // vtable slot +0x1c8: Get(+0xa8). fastcall (this), plain ret.
    /** Returns the accumulated, not yet collected income (+0xa8). */
    getAccumulatedIncome(): any {
      return this.accumulatedIncome;
    }

    // Original: sub_420c90 at 0x420c90
    // ctor: thiscall (this, world, packedPos, owner, businessIdx), ret 0x10 (0x420d7b). Returns this.
    /** Constructor (CBusinessBuilding). */
    initBusinessBuilding(world: any, packedPos: any, owner: any, businessIdx: any): any {
      const zeroTmp = new CPtr();  // [ebp-0x10] stack CPtr (decision X2 / X3)
      const unusedCopy = new CPtr();   // [ebp-0xc] stack CPtr (decision X2 / X3)
      const damageTmp = new CPtr();   // [ebp-0x8] stack CPtr (decision X2 / X3)
      const damageCopy = new CPtr();   // [ebp-0x4] stack CPtr (decision X2 / X3)
      // CStaticObject ctor
      this.initStaticObject(world, packedPos);
      this.unusedTimeB8.clearValue();          // CPtr init
      this.lastDamageTime.clearValue();          // CPtr init
      setClass(this, CBusinessBuilding);
      this.owner = owner;
      this.businessType = businessIdx | 0;
      const randomName = this.world.pickUniqueRandomName(2, owner);
      CBusinessBuilding.prototype.setBusinessName.call(this, randomName);
      this.accumulatedIncome = 0;
      this.unknownAc = 0;
      this.unknownB0 = 0;
      this.incomePercent = 0x64;
      // ro float32 100.0, _globals.md
      this.incomePercentF = toFloat32(fromDouble(ro_f32(0x4802a4)));
      this.hitPoints = CBusinessBuilding.prototype.getMaxHitPoints.call(this) & 0xffff;
      this.currentCommand = 0;
      const zeroTime = zeroTmp.setValue(0).value;
      this.unusedTimeB8.setValueAndCopyTo(unusedCopy, zeroTime);
      this.buildingAnimFrame = 0;
      this.collectorActive = 1;
      const damageTime = damageTmp.setValue(-0xa).value;
      this.lastDamageTime.setValueAndCopyTo(damageCopy, damageTime);
      this.displayedBusinessType = businessIdx | 0;
      return this;
    }







    vt1a0(...args: any[]): any { return (this as any).getDistrictIncomeFactor(...args); }   // call sites not yet resolved


}

// Code of sub_420ed5 from 0x42101f (event 1 with a nonzero table +0x08 value), split out only for readability;
// it is part of sub_420ed5 (same frame: [ebp-0x2c..ebp-0x10] are sub_420ed5's stack CPtrs). Returns 1 (0x421011).
function bizTimerEvent1_42101f(building: any) {
  const nowPtr = new CPtr();  // [ebp-0x2c] stack CPtr (decision X2 / X3)
  const wakePtr = new CPtr();  // [ebp-0x28] stack CPtr (decision X2 / X3)
  const timeBuf = new CPtr();  // [ebp-0x24] stack CPtr (decision X2 / X3)
  const nowCopy = new CPtr();  // [ebp-0x20] stack CPtr (decision X2 / X3)
  const wakeBuf = new CPtr();  // [ebp-0x1c] stack CPtr (decision X2 / X3)
  const wakeCopy = new CPtr();  // [ebp-0x18] stack CPtr (decision X2 / X3)
  const wakeBufN = new CPtr();  // [ebp-0x14] stack CPtr (decision X2 / X3)
  const wakeCopyN = new CPtr();  // [ebp-0x10] stack CPtr (decision X2 / X3)
  nowPtr.clearValue();
  wakePtr.clearValue();
  const gameTime = building.field_0x8.copyGameTimeTo(timeBuf).field_0x0;
  nowPtr.setValueAndCopyTo(nowCopy, gameTime);
  const nowValue = nowPtr.getValue();
  const minutesPerWeek = getMinutesPerWeek();
  const minuteOfWeek = urem32(nowValue, minutesPerWeek, 0x42105c);
  const slotLen = ((getMinutesPerWeek() >>> 0) / 0x1b9) >>> 0;
  const slot = udiv32(minuteOfWeek, slotLen, 0x421074);
  if (ro_i32(0x47ddc8 + Math.imul(building.field_0xb4, 0x30)) > 0) {
    const blk = building.field_0x40;
    if (blk.isBlockTimerExpired() !== 0) {
      if (building.getCurrentCommand() === 0) {
        if (building.field_0xcc !== 0) {
          const income = building.computeIncome();
          building.field_0xa8 = (building.field_0xa8 + (((income >>> 0) / 0x1b9) >>> 0)) | 0;
        }
      }
    }

    const weekLen = getMinutesPerWeek();
    const curTime = nowPtr.getValue();
    const weekLen2 = getMinutesPerWeek();
    const weeks = udiv32(curTime, weekLen2, 0x4210e6);
    // low 32 bits kept
    const weekStart = Math.imul(weekLen, weeks) >>> 0;
    const slotLen2 = ((getMinutesPerWeek() >>> 0) / 0x1b9) >>> 0;
    const nextSlot = (slot + 1) | 0;
    const slotOffset = Math.imul(slotLen2, nextSlot) >>> 0;
    const nextSlotTime = (weekStart + slotOffset) | 0;
    // does not touch ecx = 0x1b9
    const jitterRange = ((getMinutesPerWeek() >>> 0) / 0x1b9) >>> 0;
    // not read by sub_43b187, _abi.json
    const jitter = randomBelow(jitterRange);
    const wakeTime = (nextSlotTime + lo16s(jitter)) | 0;
    const wakeValue = wakeBuf.setValue(wakeTime).value;
    wakePtr.setValueAndCopyTo(wakeCopy, wakeValue);
    building.field_0x8.scheduleEvent(building, 1, wakePtr.value);
    return 1;
  }
  const netIncome = building.computeIncome();
  // signed, truncates toward 0
  const upkeep = (((-netIncome) | 0) / 0x1b9) | 0;
  const owner = building.field_0x14;
  if (owner) {
    owner.spendMoney(upkeep);   // CPlayer sub_430860, ret 4
  }
  // (same computation as 0x4210cd, with [ebp-0x14]/[ebp-0x10])
  const weekLenN = getMinutesPerWeek();
  const curTimeN = nowPtr.getValue();
  const weekLen2N = getMinutesPerWeek();
  const weeksN = udiv32(curTimeN, weekLen2N, 0x421187);
  // low 32 bits kept
  const weekStartN = Math.imul(weekLenN, weeksN) >>> 0;
  const slotLenN = ((getMinutesPerWeek() >>> 0) / 0x1b9) >>> 0;
  const nextSlotN = (slot + 1) | 0;
  const slotOffsetN = Math.imul(slotLenN, nextSlotN) >>> 0;
  const nextSlotTimeN = (weekStartN + slotOffsetN) | 0;
  // ecx stays 0x1b9
  const jitterRangeN = ((getMinutesPerWeek() >>> 0) / 0x1b9) >>> 0;
  // not read by sub_43b187, _abi.json
  const jitterN = randomBelow(jitterRangeN);
  const wakeTimeN = (nextSlotTimeN + lo16s(jitterN)) | 0;
  const wakeValueN = wakeBufN.setValue(wakeTimeN).field_0x0;
  wakePtr.setValueAndCopyTo(wakeCopyN, wakeValueN);
  building.field_0x8.scheduleEvent(building, 1, wakePtr.field_0x0);
  return 1;
}

// Original: sub_421d17 at 0x421d17
// Not a function: _abi.json "fragment_of": ["sub_421cf5"]; entry 0 of the jump table at 0x4802bc
// (dispatch 0x421d10 `jmp dword [4*ebx + 0x4802bc]`). Its code is ported inline in sub_421cf5 above.
export const sub_421d17 = unported('sub_421d17'); // fragment of sub_421cf5 (jump-table case 0), not an entry point

// Original: sub_421d42 at 0x421d42
// Not a function: _abi.json "fragment_of": ["sub_421cf5"]; entry 1 of the jump table at 0x4802bc.
// Its code is ported inline in sub_421cf5 above.
export const sub_421d42 = unported('sub_421d42'); // fragment of sub_421cf5 (jump-table case 1), not an entry point

// Original: sub_421d9b at 0x421d9b
// Not a function: _abi.json "fragment_of": ["sub_421cf5"]; entry 8 of the jump table at 0x4802bc.
// Its code is ported inline in sub_421cf5 above.
export const sub_421d9b = unported('sub_421d9b'); // fragment of sub_421cf5 (jump-table case 8), not an entry point

// Original: sub_421dcf at 0x421dcf
// Not a function: _abi.json "fragment_of": ["sub_421cf5"]; entries 10, 11, 13 of the jump table at 0x4802bc.
// Its code is ported inline in sub_421cf5 above.
export const sub_421dcf = unported('sub_421dcf');

// Helper (not an original function): the shared tail at 0x422aac of sub_422276, reached by `je 0x422aac` from
// 0x422547, 0x42281d and 0x4223ef when the block's vt+0x18c returns 0. Draws with frame -1 and returns the eax of
// that sub_437780 call (every target then jumps to the epilogue 0x42243c).
function drawDamaged_422aac(building: any, surface: any, x: any, y: any) {
  const t = ro_i32(0x47dde8 + Math.imul(building.field_0xd4, 0x30));
  if (t === 4) {
    return surface.drawSprite(0xd98, x, (y + -0x1e) | 0, -1);
  }
  if (t === 3) {
    return surface.drawSprite(0xd9c, x, (y + -0x1e) | 0, -1);
  }
  if (t === 7) {
    return surface.drawSprite(0xdac, x, (y + -0x1e) | 0, -1);
  }
  const idx = (ro_i32(0x47ddd0 + Math.imul(building.field_0xd4, 0x30)) - 1) | 0;
  if (ugt(idx, 3)) {
    return surface.drawSprite(0xd88, x, (y + -0x1e) | 0, -1);
  }
  // table 0x480324 = {0x42298a, 0x42296d, 0x4227b2, 0x4229a7}
  switch (idx) {
    case 0: return surface.drawSprite(0xda8, x, (y + -0x1e) | 0, -1);
    case 1: return surface.drawSprite(0xda4, x, (y + -0x1e) | 0, -1);
    case 2: return surface.drawSprite(0xda0, x, (y + -0x1e) | 0, -1);
    default: return surface.drawSprite(0xdac, x, (y + -0x1e) | 0, -1);  // case 3: 0x4229a7..0x4229ba
  }
}
