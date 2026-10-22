// CResidentialBuilding — vtable 0x475790, base CStaticObject, size 0x48 (StaticBuildings.md "CResidentialBuilding").
// Fields: inhabitants (+0x44) (u32, inhabitants) per _layouts.json CResidentialBuilding; inherited
// world (+0x8) (world ptr), cellPos (+0x28) (i32 packed pos), parentBlock (+0x40) (ptr parent) per CStaticObject/CMapObject.
//
// Reachability note (StaticBuildings.md "CResidentialBuilding2"): live map buildings are
// CResidentialBuilding2 (0x475a90), which overrides slots +0x10, +0x24 and +0x2c. So sub_402680,
// sub_402430 and sub_402490 (and through it sub_4024f4) run only for CResidentialBuilding objects
// built by the deserialise factory sub_42fd50 -> sub_430200.
//
// CResidentialBuilding — extra vtable methods (vtable 0x475790, also inherited by CResidentialBuilding2 0x475a90).
// Faithful port; see docs/specs/structs/_conventions.md.
// These three methods have no PseudoC sub_ file and no ghidra fcn file (_func_owner.json note:
// "present in vtable/ghidra/call graph only"); the disassembly (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { fieldPtr, i16, ult } from "../runtime/mem.js";
import { CPtr, CStaticObject, randomBelow, randomCoinFlip, setClass } from "./classes.ts";
import { memmove, sprintf } from "./crt.js";
import { getWeekLengthMinutes } from "./free_402000.js";
import { addGameTime } from "./free_402d20.js";
import { clearGameHudButton } from "./free_433b20.js";
// </imports>

// vtable 0x475790
export class CResidentialBuilding extends CStaticObject {
    // Original: sub_402430 at 0x402430
    // vtable slot +0x24; fastcall (this), plain ret (0x402489).
    onAddedToWorld(): any {
      super.onAddedToWorld();
      const now = new CPtr();      // [ebp-0x10] stack CPtr (decision X2 / X3)
      const weekTime = new CPtr();       // [ebp-0xc] stack CPtr
      const delay = new CPtr();       // [ebp-8] stack CPtr
      const nextTime = new CPtr();       // [ebp-4] stack CPtr
      // current time -> var_10
      this.world.copyGameTimeTo(now);
      // (this dword stays on the stack as sub_402d20's 2nd cdecl arg)
      const delayValue = this.rollShoppingDelay(delay).field_0x0;
      const weekValue = now.roundDownToWeek(weekTime).field_0x0;
      // cdecl, returns s0 + s1
      const eventTime = addGameTime(weekValue, delayValue);
      const v = nextTime.setValue(eventTime).field_0x0;
      // its eax is returned
      return this.world.scheduleEvent(this, 1, v);
    }

    // Original: sub_402490 at 0x402490
    // vtable slot +0x2c; thiscall (this, arg2), ret 4 (0x4024f1); [ebp+8] is never read.
    onTimerEvent(eventCode: any): any {
      const now = new CPtr();      // [ebp-0x10] stack CPtr (decision X2 / X3)
      const weekTime = new CPtr();       // [ebp-0xc] stack CPtr
      const delay = new CPtr();       // [ebp-8] stack CPtr
      const nextTime = new CPtr();       // [ebp-4] stack CPtr
      // current time -> var_10
      this.world.copyGameTimeTo(now);
      // no pushes; for this class sub_4024f4, plain ret
      this.spendAtCheapestBusiness();
      // (this dword stays on the stack as sub_402d20's 2nd cdecl arg)
      const delayValue = this.rollShoppingDelay(delay).field_0x0;
      const weekValue = now.roundUpToNextWeek(weekTime).field_0x0;
      // cdecl, returns s0 + s1
      const eventTime = addGameTime(weekValue, delayValue);
      const v = nextTime.setValue(eventTime).field_0x0;
      this.world.scheduleEvent(this, 1, v);
      return 1;
    }

    // Original: sub_4024f4 at 0x4024f4
    // vtable slot +0x170; fastcall (this), plain ret (0x402553).
    // Scans CWorld list 0 for the item with the smallest slot-0x180 value (ties broken by sub_43ad83),
    // then calls item->vt[0x174](this->vt[0x174](item->vt[0x184](best))).
    /** Finds the cheapest eligible business in world list 0 and transfers resident spending. */
    spendAtCheapestBusiness(): any {
      // UNVERIFIED (stack balance, runtime class of the list-0 items): the only inserts into CWorld list 0
      // are CHotelHQ (sub_43ae61(…, 0) at 0x41511f) and CBusinessBuilding (0x420e15).
      //  - CHotelHQ's vtable 0x477644 has 92 slots; the dwords at +0x170..+0x184 are string bytes
      //    (raw image: 0x676e6142, 0x7546203a, ...), so the original would jump to garbage. The JS
      //    vtable object has no such keys and the call throws.
      //  - CBusinessBuilding (0x4803cc): +0x170 sub_423930 `ret 4` (1 pushed: balanced); +0x180 sub_422056
      //    `ret 4` (0 pushed: it reads and pops the caller's stack top); +0x184 sub_422224 plain `ret`
      //    (1 pushed: edi stays and becomes sub_4025b8's 2nd stack arg); +0x174 sub_421c80 plain `ret`
      //    (1 pushed: left on the stack). The original's `pop edi/esi/ebx` at 0x40254d would then restore
      //    shifted values. Register/stack corruption cannot be reproduced; the JS passes exactly the
      //    values the compiler pushed for each call.
      //    Verifier note: sub_422056 reads no ecx; its [ebp+8] is the caller's stack top (1st call: the edi
      //    saved at 0x4024fc, then saved esi, saved ebx, then the locals [ebp-0x10], ...), and each such call
      //    leaves esp one slot higher, so after a few qualifying items the loop's pushes overwrite var_10/var_c
      //    (0x4025a2 push 0 lands on [ebp-0x10], later on [ebp-0xc] = list ptr). Through the JS vtable call its
      //    s0 would receive ebx (the object). Not reproducible.
      let bestPrice: any = 0x2710;
      let found: any = 0;
      let bestBusiness: any = 0;                            // [ebp-8]: uninitialised in the original; only read when var_10 != 0
      let price: any = 0;                            // [ebp-4]: uninitialised in the original
      // sub_43aef0 (ret 4) pops only the last push (index 0); the dwords 4 and 0 stay on the stack and
      // are the stack args of the following list call (CObList slot +0 sub_4169b0, ret 8).
      const list = this.world.getCategoryList(0);
      let business: any = list.seek(4, 0);
      if (business !== 0) {
        do {
          if (this.canShopAt(business) && business.setBusinessName(this.cellPos)) {
            price = business.getFirstLinkedObject();
            // reads no ecx
            if ((price | 0) < (bestPrice | 0) || ((price | 0) === (bestPrice | 0) && randomCoinFlip())) {
              bestPrice = price;
              bestBusiness = business;
              found = 1;
            }
          }
          business = list.seek(5, 0);
        } while (business !== 0);
      }
      if (found === 0) {
        return business;                                 // last list result
      }
      const income = bestBusiness.collectIncome(bestPrice);
      // for this class sub_4025b8, ret 8
      // sub_4025b8 pops 2 slots (ret 8 @0x4025cb); the 2nd is the edi pushed at 0x40252a, because [ebp-8] can only be
      // a CBusinessBuilding here (the only list-0 class whose +0x170/+0x180 are code, see above) and its +0x184
      // sub_422224 is a plain `ret` (0x422243). sub_4025b8 never reads either slot.
      const spending = this.getResidentSpending(income, bestPrice);
      // its eax is returned
      return bestBusiness.getBusinessPrice(spending);
    }

    // Original: sub_4025b8 at 0x4025b8
    // vtable slot +0x174; thiscall (this, arg2, arg3), ret 8 (0x4025cb); neither stack slot is read.
    // (`push eax` at 0x4025bb only reserves the local [ebp-4].)
    /** Returns inhabitants * 50 (resident spending); arguments are ignored. */
    getResidentSpending(income: any, unused: any): any {
      return Math.imul(this.inhabitants, 0x32);
    }

    // Original: sub_4025f0 at 0x4025f0
    // vtable slot +0x68; fastcall (this), plain ret. Returns a sprite index chosen from the parent's slot +0x16c.
    getSpriteId(): any {
      if (this.parentBlock === 0) {
        return 0xc19;
      }
      const p = this.parentBlock;
      const districtClass = p.getDistrictClass();
      if (districtClass === 0) {
        return 0xc1e;
      }
      if (districtClass === 1) {
        return 0xc1d;
      }
      if (districtClass === 2) {
        return 0xc1b;
      }
      return 0xc19;
    }

    // Original: sub_402640 at 0x402640
    // vtable slot +0x14 (description text); fastcall (this), plain ret. Returns the char[0x100] buffer 0x4a0bbc.
    getDescription(): any {
      // for this class sub_4025b8, ret 8: balanced
      const spending = this.getResidentSpending(0, 0);
      // 0x47576a = "Building\nInhabitants %u\nSpending %u" (crt-library.md Appendix A); add esp, 0x10
      sprintf(G.data_4a0bbc, 0x47576a, this.inhabitants, spending);
      return G.data_4a0bbc;
    }

    // Original: sub_402680 at 0x402680
    // vtable slot +0x10; thiscall (this, arg2, arg3), ret 8 (0x4026be); only [ebp+8] (arg2) is read.
    drawInfoPanel(surface: any, shiftHeld: any): any {
      // loop push ebx
      // sub_437760 does not read ecx (0x437766 loads ecx from [0x477994]); stack arg = ebx.
      let i: any = 0;
      do {
        clearGameHudButton(i);
        i = (i + 1) | 0;
      } while (ult(i, 6));
      // vt+0x68 = sub_4025f0 (plain ret, no stack slots; _vtables.json: only 0x475790 has sub_402680 at +0x10),
      // so these three dwords stay on the stack and become sub_437780's stack args 2..4 (sub_437780 ret 0x10).
      const spriteId = this.getSpriteId();
      // its eax is returned
      return surface.drawSprite(i16(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_4026c1 at 0x4026c1
    // vtable slot +0x44; ecx not read (taken first per §7a Q1), no stack input, plain ret.
    getSaveTag(): any {
      // read-only, _globals.md: file value 0x47575c = ptr to "BUIL" tag
      return ro_u32(0x475764);
    }

    // Original: sub_4026d0 at 0x4026d0
    // vtable slot +0x3c (serialise); thiscall (this, uint8* buf), ret 4 (0x402704).
    // PseudoC drops the sub_414f27 call (disasm 0x4026de) and folds its constant 4.
    saveToBuffer(buffer: any): any {
      // call sub_414f27 (reads no ecx; 1 stack arg, ret 4;
      // vtable-slot target, takes ecx first per §7a Q1)
      const offset = super.saveToBuffer(buffer);
      // buf + n is a subarray view and this+0x44 a FieldPtr.
      memmove(buffer.subarray(i16(offset)), fieldPtr(this, 0x44), 4);
      return (offset + 4) | 0;
    }

    // Original: sub_402707 at 0x402707
    // vtable slot +0x40 (deserialise); thiscall (this, uint8* buf), ret 4 (0x40273b).
    loadFromBuffer(buffer: any): any {
      // call sub_414f33 (reads no ecx; 1 stack arg, ret 4;
      // vtable-slot target, takes ecx first per §7a Q1)
      const offset = super.loadFromBuffer(buffer);
      // this+0x44 is a FieldPtr and buf + n a subarray view.
      memmove(fieldPtr(this, 0x44), buffer.subarray(i16(offset)), 4);
      return (offset + 4) | 0;
    }

    // Original: sub_402880 at 0x402880
    // vtable slot +0x18 (GetName); ecx not read (taken first per §7a Q1), no stack input, plain ret.
    getTypeName(): any {
      // CStringTable, bss
      return G.data_4a0cc0.getString(0x15, 0);
    }

    // Original: sub_402b80 at 0x402b80
    // vtable slot +0x138; ecx not read (taken first per §7a Q1), no stack input, plain ret.
    getStructureClass(): any {
      return 4;
    }

    // Original: sub_402c40 at 0x402c40
    // vtable slot +0x168; ecx not read (taken first per §7a Q1), no stack input, plain ret.
    isSeeThrough(): any {
      return 0;
    }

    // Original: sub_402c50 at 0x402c50
    // vtable slot +0x17c; fastcall (this), plain ret.
    /** Returns the number of inhabitants (+0x44). */
    getInhabitants(): any {
      return this.inhabitants;
    }

    // Original: sub_4025d0 at 0x4025d0
    // Vtable slot +0x178 of 0x475790 / 0x475a90. thiscall, ret 4 (0x4025d9); neither ecx nor [ebp+8] is read.
    // _abi.json: params [ecx, s0] (Q1: vtable-slot target takes ecx).
    /** Whether residents may spend at the given business (always 1). */
    canShopAt(business: any): any {
      return 1;
    }

    // Original: sub_4025e0 at 0x4025e0
    // Vtable slot +0x0 of 0x475790 / 0x475a90. No stack args (ret at 0x4025e9); ecx not read.
    // _abi.json: params [ecx].
    getKind(): any {
      return 1;
    }

    // Original: sub_402673 at 0x402673
    // Vtable slot +0x64 of 0x475790 / 0x475a90. No stack args (ret at 0x40267c); ecx not read.
    // _abi.json: params [ecx].
    getFootprintSize(): any {
      return 1;
    }

    // Original: sub_4023f6 at 0x4023f6
    // Non-slot method: thiscall (this, CPtr* out), ret 4 (0x40242c). Stores a random int16 in out, returns out.
    /** Stores a random delay below 0x2760 in outDelay and returns it. */
    rollShoppingDelay(outDelay: any): any {
      const now = new CPtr();       // [ebp-4] stack CPtr (decision X2 / X3)
      this.world.copyGameTimeTo(now);
      // reads no ecx; returns sub_402cd0() = 0x2760
      const weekLen = getWeekLengthMinutes();
      // sub_43b187 reads no ecx, 1 stack arg, ret 4
      const delay = randomBelow(weekLen);
      // CPtr set, returns this = out
      return outDelay.setValue(i16(delay));
    }

    // Original: sub_4023d0 at 0x4023d0
    // ctor: thiscall (this, world, packedPos, inhabitants), ret 0xc (0x4023f3).
    /** Constructor (CResidentialBuilding). */
    initResidentialBuilding(world: any, packedPos: any, inhabitants: any): any {
      // base CStaticObject ctor, ret 8
      this.initStaticObject(world, packedPos);
      setClass(this, CResidentialBuilding);
      this.inhabitants = inhabitants >>> 0;
      return this;
    }

    // Original: sub_430200 at 0x430200
    // default/deserialise ctor; fastcall (this), plain ret (0x430217). Does not set inhabitants (+0x44) (slot +0x40 loads it).
    /** Default constructor (CResidentialBuilding). */
    initResidentialBuildingDefault(): any {
      this.initStaticObjectDefault();                           // CStaticObject default ctor
      setClass(this, CResidentialBuilding);
      return this;
    }


}

