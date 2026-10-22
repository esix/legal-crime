// CResidentialBuilding — vtable 0x475790, base CStaticObject, size 0x48 (StaticBuildings.md "CResidentialBuilding").
// Faithful port; see docs/specs/structs/_conventions.md.
// Fields: field_0x44 (u32, inhabitants) per _layouts.json CResidentialBuilding; inherited
// field_0x8 (world ptr), field_0x28 (i32 packed pos), field_0x40 (ptr parent) per CStaticObject/CMapObject.
//
// Reachability note (StaticBuildings.md "CResidentialBuilding2"): live map buildings are
// CResidentialBuilding2 (0x475a90), which overrides slots +0x10, +0x24 and +0x2c. So sub_402680,
// sub_402430 and sub_402490 (and through it sub_4024f4) run only for CResidentialBuilding objects
// built by the deserialise factory sub_42fd50 -> sub_430200.
//
// CResidentialBuilding — extra vtable methods (vtable 0x475790, also inherited by CResidentialBuilding2 0x475a90).
// Batch B_extra. Faithful port; see docs/specs/structs/_conventions.md.
// These three methods have no PseudoC sub_ file and no ghidra fcn file (_func_owner.json note:
// "present in vtable/ghidra/call graph only"); the disassembly (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { fieldPtr, i16, ult } from "../runtime/mem.js";
import { sub_437780 } from "./C437693.js";
import { sub_402cb0 } from "./CPtr.js";
import { sub_467000 } from "./CStringTable.js";
import { CStaticObject, setClass, sub_43ad83, sub_43b187 } from "./classes.ts";
import { sub_469380, sub_46956c } from "./crt.js";
import { sub_402ca0, sub_402ce0, sub_402d30 } from "./free_402000.js";
import { sub_402d20 } from "./free_402d20.js";
import { sub_437760 } from "./free_433b20.js";
// </imports>

// vtable 0x475790
export class CResidentialBuilding extends CStaticObject {
    // Port of sub_402430 — PseudoC-result/sub_402430.c; ghidra fcn.00402430.c (absent); disasm 0x402430
    // vtable slot +0x24; fastcall (this), plain ret (0x402489).
    onAddedToWorld(): any {
      super.onAddedToWorld();                          // 0x402439..0x40243b: ecx = ebx; call sub_438630
      const var_10 = zeroInit({}, 'CPtr');      // [ebp-0x10] stack CPtr (decision X2 / X3)
      const var_c = zeroInit({}, 'CPtr');       // [ebp-0xc] stack CPtr
      const var_8 = zeroInit({}, 'CPtr');       // [ebp-8] stack CPtr
      const var_4 = zeroInit({}, 'CPtr');       // [ebp-4] stack CPtr
      // 0x402440..0x402447: lea eax, [ebp-0x10]; push eax; ecx = [ebx+8]; call sub_43c150 (current time -> var_10)
      this.field_0x8.copyGameTimeTo(var_10);
      // 0x40244c..0x402457: lea eax, [ebp-8]; push eax; ecx = ebx; call sub_4023f6; push dword [eax]
      // (this dword stays on the stack as sub_402d20's 2nd cdecl arg)
      const s1 = this.rollShoppingDelay(var_8).field_0x0;
      // 0x402459..0x402465: lea eax, [ebp-0xc]; push eax; lea ecx, [ebp-0x10]; call sub_402ce0 (ret 4); push dword [eax]
      const s0 = sub_402ce0(var_10, var_c).field_0x0;
      // 0x402467..0x40246c: call sub_402d20 (cdecl, returns s0 + s1); add esp, 8
      const eax_3 = sub_402d20(s0, s1);
      // 0x40246f..0x402478: push eax; lea ecx, [ebp-4]; call sub_402cb0; push dword [eax]
      const v = sub_402cb0(var_4, eax_3).field_0x0;
      // 0x40247a..0x402480: push 1; push ebx; ecx = [ebx+8]; call sub_43af10 (ret 0xc); its eax is returned
      return this.field_0x8.scheduleEvent(this, 1, v);
    }

    // Port of sub_402490 — PseudoC-result/sub_402490.c; ghidra fcn.00402490.c (absent); disasm 0x402490
    // vtable slot +0x2c; thiscall (this, arg2), ret 4 (0x4024f1); [ebp+8] is never read.
    onTimerEvent(eventCode: any): any {
      const var_10 = zeroInit({}, 'CPtr');      // [ebp-0x10] stack CPtr (decision X2 / X3)
      const var_c = zeroInit({}, 'CPtr');       // [ebp-0xc] stack CPtr
      const var_8 = zeroInit({}, 'CPtr');       // [ebp-8] stack CPtr
      const var_4 = zeroInit({}, 'CPtr');       // [ebp-4] stack CPtr
      // 0x402499..0x4024a0: lea eax, [ebp-0x10]; push eax; ecx = [ebx+8]; call sub_43c150 (current time -> var_10)
      this.field_0x8.copyGameTimeTo(var_10);
      // 0x4024a5..0x4024a9: ecx = ebx; call [vt+0x170] (no pushes; for this class sub_4024f4, plain ret)
      this.spendAtCheapestBusiness();
      // 0x4024af..0x4024ba: lea eax, [ebp-8]; push eax; ecx = ebx; call sub_4023f6; push dword [eax]
      // (this dword stays on the stack as sub_402d20's 2nd cdecl arg)
      const s1 = this.rollShoppingDelay(var_8).field_0x0;
      // 0x4024bc..0x4024c8: lea eax, [ebp-0xc]; push eax; lea ecx, [ebp-0x10]; call sub_402d30 (ret 4); push dword [eax]
      const s0 = sub_402d30(var_10, var_c).field_0x0;
      // 0x4024ca..0x4024cf: call sub_402d20 (cdecl, returns s0 + s1); add esp, 8
      const eax_3 = sub_402d20(s0, s1);
      // 0x4024d2..0x4024db: push eax; lea ecx, [ebp-4]; call sub_402cb0; push dword [eax]
      const v = sub_402cb0(var_4, eax_3).field_0x0;
      // 0x4024dd..0x4024e3: push 1; push ebx; ecx = [ebx+8]; call sub_43af10 (ret 0xc)
      this.field_0x8.scheduleEvent(this, 1, v);
      return 1;                                 // 0x4024e8: mov eax, 1
    }

    // Port of sub_4024f4 — PseudoC-result/sub_4024f4.c; ghidra fcn.004024f4.c (absent); disasm 0x4024f4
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
      let edi: any = 0x2710;                         // 0x4024ff: mov edi, 0x2710
      let var_10: any = 0;                           // 0x402504..0x402506: xor ecx, ecx; mov [ebp-0x10], ecx
      let var_8: any = 0;                            // [ebp-8]: uninitialised in the original; only read when var_10 != 0
      let var_4: any = 0;                            // [ebp-4]: uninitialised in the original
      // 0x402509..0x402510: push 0 (ecx); push 4; push 0 (ecx); ecx = [esi+8]; call sub_43aef0.
      // sub_43aef0 (ret 4) pops only the last push (index 0); the dwords 4 and 0 stay on the stack and
      // are the stack args of the following list call (CObList slot +0 sub_4169b0, ret 8).
      const var_c = this.field_0x8.getCategoryList(0);   // 0x402515..0x402517: mov ecx, eax; mov [ebp-0xc], ecx
      let ebx: any = var_c.vt0(4, 0);     // 0x40251a..0x40251e: call [edx]; mov ebx, eax
      if (ebx !== 0) {                              // 0x402520..0x402522: test ebx, ebx; jne 0x402554
        do {
          // 0x402554..0x402561: push ebx; ecx = esi; call [vt+0x178]; test eax, eax; je 0x4025a2
          // 0x402563..0x402572: push dword [esi+0x28]; ecx = ebx; call [ebx.vt+0x170]; test eax, eax; je 0x4025a2
          if (this.canShopAt(ebx) && ebx.vt170(this.field_0x28)) {
            // 0x402574..0x40257e: ecx = ebx; call [ebx.vt+0x180] (no pushes); mov [ebp-4], eax
            var_4 = ebx.getFirstLinkedObject();
            // 0x402581..0x402583: cmp eax, edi; jl 0x402595 (signed)
            // 0x402585..0x402593: cmp eax, edi; jne 0x4025a2; ecx = [esi+8]; call sub_43ad83 (reads no ecx); test eax, eax; je
            if ((var_4 | 0) < (edi | 0) || ((var_4 | 0) === (edi | 0) && sub_43ad83())) {
              edi = var_4;                          // 0x402595: mov edi, [ebp-4]
              var_8 = ebx;                          // 0x402598: mov [ebp-8], ebx
              var_10 = 1;                           // 0x40259b: mov dword [ebp-0x10], 1
            }
          }
          // 0x4025a2..0x4025ad: push 0; push 5; ecx = [ebp-0xc]; call [edx] (list next); mov ebx, eax
          ebx = var_c.vt0(5, 0);
        } while (ebx !== 0);                        // 0x4025af..0x4025b1: test ebx, ebx; jne 0x402554
      }
      // 0x402524..0x402528: cmp dword [ebp-0x10], 0; je 0x40254d
      if (var_10 === 0) {
        return ebx;                                 // 0x40254d: eax = ebx = 0 (last list result)
      }
      // 0x40252a..0x402530: push edi; ecx = [ebp-8]; call [vt+0x184]
      const eax_1 = var_8.vt184(edi);
      // 0x402536..0x40253b: push eax; ecx = esi; call [vt+0x174] (for this class sub_4025b8, ret 8).
      // sub_4025b8 pops 2 slots (ret 8 @0x4025cb); the 2nd is the edi pushed at 0x40252a, because [ebp-8] can only be
      // a CBusinessBuilding here (the only list-0 class whose +0x170/+0x180 are code, see above) and its +0x184
      // sub_422224 is a plain `ret` (0x422243). sub_4025b8 never reads either slot.
      const eax_2 = this.getResidentSpending(eax_1, edi);
      // 0x402541..0x402547: push eax; ecx = [ebp-8]; call [vt+0x174]; its eax is returned
      return var_8.vt174(eax_2);
    }

    // Port of sub_4025b8 — PseudoC-result/sub_4025b8.c; ghidra fcn.004025b8.c (absent); disasm 0x4025b8
    // vtable slot +0x174; thiscall (this, arg2, arg3), ret 8 (0x4025cb); neither stack slot is read.
    // (`push eax` at 0x4025bb only reserves the local [ebp-4].)
    /** Returns inhabitants * 50 (resident spending); arguments are ignored. */
    getResidentSpending(income: any, unused: any): any {
      // 0x4025bc..0x4025c5: [ebp-4] = ecx; mov eax, [eax+0x44]; imul eax, eax, 0x32 (spending = inhabitants * 50)
      return Math.imul(this.field_0x44, 0x32);
    }

    // Port of sub_4025f0 — PseudoC-result/sub_4025f0.c; ghidra fcn.004025f0.c (absent); disasm 0x4025f0
    // vtable slot +0x68; fastcall (this), plain ret. Returns a sprite index chosen from the parent's slot +0x16c.
    getSpriteId(): any {
      // 0x4025fa..0x4025fe: cmp dword [eax+0x40], 0; je 0x402636
      if (this.field_0x40 === 0) {
        return 0xc19;                             // 0x402636: mov eax, 0xc19
      }
      // 0x402600..0x402605: ecx = [eax+0x40]; call [vt+0x16c]
      const p = this.field_0x40;
      const eax = p.vt16c();
      if (eax === 0) {                            // 0x40260b..0x40260d: test eax, eax; je 0x40261b
        return 0xc1e;                             // 0x40261b: mov eax, 0xc1e
      }
      if (eax === 1) {                            // 0x40260f..0x402612: cmp eax, 1; je 0x402624
        return 0xc1d;                             // 0x402624: mov eax, 0xc1d
      }
      if (eax === 2) {                            // 0x402614..0x402617: cmp eax, 2; je 0x40262d
        return 0xc1b;                             // 0x40262d: mov eax, 0xc1b
      }
      return 0xc19;                               // 0x402619: jmp 0x402636; mov eax, 0xc19
    }

    // Port of sub_402640 — PseudoC-result/sub_402640.c; ghidra fcn.00402640.c (absent); disasm 0x402640
    // vtable slot +0x14 (description text); fastcall (this), plain ret. Returns the char[0x100] buffer 0x4a0bbc.
    getDescription(): any {
      // 0x402646..0x40264e: push 0; push 0; ecx = ebx; call [vt+0x174] (for this class sub_4025b8, ret 8: balanced)
      const eax = this.getResidentSpending(0, 0);
      // 0x402654..0x402663: push eax; push dword [ebx+0x44]; push 0x47576a; push 0x4a0bbc; call sub_46956c (sprintf)
      // 0x47576a = "Building\nInhabitants %u\nSpending %u" (crt-library.md Appendix A); add esp, 0x10
      sub_46956c(G.data_4a0bbc, 0x47576a, this.field_0x44, eax);
      return G.data_4a0bbc;                       // 0x40266b: mov eax, 0x4a0bbc
    }

    // Port of sub_402680 — PseudoC-result/sub_402680.c; ghidra fcn.00402680.c (absent); disasm 0x402680
    // vtable slot +0x10; thiscall (this, arg2, arg3), ret 8 (0x4026be); only [ebp+8] (arg2) is read.
    drawInfoPanel(surface: any, shiftHeld: any): any {
      // 0x40268c..0x40269a: xor ebx, ebx; loop push ebx; ecx = esi; call sub_437760; inc ebx; cmp ebx, 6; jb
      // sub_437760 does not read ecx (0x437766 loads ecx from [0x477994]); stack arg = ebx.
      let ebx: any = 0;
      do {
        sub_437760(ebx);
        ebx = (ebx + 1) | 0;
      } while (ult(ebx, 6));
      // 0x40269c..0x4026ad: push -1; push 0x1e8; push 0x113; ecx = [ebp-4]; call [vt+0x68].
      // vt+0x68 = sub_4025f0 (plain ret, no stack slots; _vtables.json: only 0x475790 has sub_402680 at +0x10),
      // so these three dwords stay on the stack and become sub_437780's stack args 2..4 (sub_437780 ret 0x10).
      const eax = this.getSpriteId();
      // 0x4026b0..0x4026b4: cwde; push eax; ecx = esi; call sub_437780; its eax is returned
      return sub_437780(surface, i16(eax), 0x113, 0x1e8, -1);
    }

    // Port of sub_4026c1 — PseudoC-result/sub_4026c1.c; ghidra fcn.004026c1.c (absent); disasm 0x4026c1
    // vtable slot +0x44; ecx not read (taken first per §7a Q1), no stack input, plain ret.
    getSaveTag(): any {
      // 0x4026c4: mov eax, dword [0x475764] (read-only, _globals.md: file value 0x47575c = ptr to "BUIL" tag)
      return ro_u32(0x475764);
    }

    // Port of sub_4026d0 — PseudoC-result/sub_4026d0.c; ghidra fcn.004026d0.c (absent); disasm 0x4026d0
    // vtable slot +0x3c (serialise); thiscall (this, uint8* buf), ret 4 (0x402704).
    // PseudoC drops the sub_414f27 call (disasm 0x4026de) and folds its constant 4.
    saveToBuffer(buffer: any): any {
      // 0x4026d8..0x4026de: push [ebp+8]; ecx = [ebp-4]; call sub_414f27 (reads no ecx; 1 stack arg, ret 4;
      // vtable-slot target, takes ecx first per §7a Q1)
      const ebx = super.saveToBuffer(buffer);               // 0x4026e3: mov ebx, eax
      // 0x4026e5..0x4026f5: push 4; push (this+0x44); push (buf + movsx(bx)); call sub_469380 (memmove); add esp, 0xc
      // buf + n is a subarray view and this+0x44 a FieldPtr (§12b).
      sub_469380(buffer.subarray(i16(ebx)), fieldPtr(this, 0x44), 4);
      return (ebx + 4) | 0;                       // 0x4026fd: lea eax, [ebx+4]
    }

    // Port of sub_402707 — PseudoC-result/sub_402707.c; ghidra fcn.00402707.c (absent); disasm 0x402707
    // vtable slot +0x40 (deserialise); thiscall (this, uint8* buf), ret 4 (0x40273b).
    loadFromBuffer(buffer: any): any {
      // 0x40270f..0x402715: push [ebp+8]; ecx = [ebp-4]; call sub_414f33 (reads no ecx; 1 stack arg, ret 4;
      // vtable-slot target, takes ecx first per §7a Q1)
      const ebx = super.loadFromBuffer(buffer);               // 0x40271a: mov ebx, eax
      // 0x40271c..0x40272c: push 4; push (buf + movsx(bx)); push (this+0x44); call sub_469380 (memmove); add esp, 0xc
      // this+0x44 is a FieldPtr and buf + n a subarray view (§12b).
      sub_469380(fieldPtr(this, 0x44), buffer.subarray(i16(ebx)), 4);
      return (ebx + 4) | 0;                       // 0x402734: lea eax, [ebx+4]
    }

    // Port of sub_402880 — PseudoC-result/sub_402880.c; ghidra fcn.00402880.c (absent); disasm 0x402880
    // vtable slot +0x18 (GetName); ecx not read (taken first per §7a Q1), no stack input, plain ret.
    getTypeName(): any {
      // 0x402883..0x40288c: push 0; push 0x15; ecx = 0x4a0cc0 (CStringTable, bss); call sub_467000
      return sub_467000(G.data_4a0cc0, 0x15, 0);
    }

    // Port of sub_402b80 — PseudoC-result/sub_402b80.c; ghidra fcn.00402b80.c (absent); disasm 0x402b80
    // vtable slot +0x138; ecx not read (taken first per §7a Q1), no stack input, plain ret.
    getStructureClass(): any {
      return 4;                                   // 0x402b83: mov eax, 4
    }

    // Port of sub_402c40 — PseudoC-result/sub_402c40.c; ghidra fcn.00402c40.c (absent); disasm 0x402c40
    // vtable slot +0x168; ecx not read (taken first per §7a Q1), no stack input, plain ret.
    isSeeThrough(): any {
      return 0;                                   // 0x402c43: xor eax, eax
    }

    // Port of sub_402c50 — PseudoC-result/sub_402c50.c; ghidra fcn.00402c50.c (absent); disasm 0x402c50
    // vtable slot +0x17c; fastcall (this), plain ret.
    /** Returns the number of inhabitants (+0x44). */
    getInhabitants(): any {
      return this.field_0x44;                     // 0x402c54..0x402c5a: [ebp-4] = ecx; mov eax, [eax+0x44]
    }

    // Port of sub_4025d0 — PseudoC-result/sub_4025d0.c (absent); ghidra fcn.004025d0.c (absent); disasm 0x4025d0
    // Vtable slot +0x178 of 0x475790 / 0x475a90. thiscall, ret 4 (0x4025d9); neither ecx nor [ebp+8] is read.
    // _abi.json: params [ecx, s0] (Q1: vtable-slot target takes ecx).
    /** Whether residents may spend at the given business (always 1). */
    canShopAt(business: any): any {
      return 1; // 0x4025d3: mov eax, 0x1; 0x4025d9: ret 0x4
    }

    // Port of sub_4025e0 — PseudoC-result/sub_4025e0.c (absent); ghidra fcn.004025e0.c (absent); disasm 0x4025e0
    // Vtable slot +0x0 of 0x475790 / 0x475a90. No stack args (ret at 0x4025e9); ecx not read.
    // _abi.json: params [ecx] (Q1).
    getKind(): any {
      return 1; // 0x4025e3: mov eax, 0x1; 0x4025e9: ret
    }

    // Port of sub_402673 — PseudoC-result/sub_402673.c (absent); ghidra fcn.00402673.c (absent); disasm 0x402673
    // Vtable slot +0x64 of 0x475790 / 0x475a90. No stack args (ret at 0x40267c); ecx not read.
    // _abi.json: params [ecx] (Q1).
    getFootprintSize(): any {
      return 1; // 0x402676: mov eax, 0x1; 0x40267c: ret
    }

    // Port of sub_4023f6 — PseudoC-result/sub_4023f6.c; ghidra fcn.004023f6.c; disasm 0x4023f6
    // Non-slot method: thiscall (this, CPtr* out), ret 4 (0x40242c). Stores a random int16 in out, returns out.
    /** Stores a random delay below 0x2760 in outDelay and returns it. */
    rollShoppingDelay(outDelay: any): any {
      const var_4 = zeroInit({}, 'CPtr');       // [ebp-4] stack CPtr (decision X2 / X3)
      // 0x4023ff..0x402409: lea eax, [ebp-4]; push eax; ecx = [this+8]; call sub_43c150 (result unused)
      this.field_0x8.copyGameTimeTo(var_4);
      // 0x40240e: call sub_402ca0 (reads no ecx; returns sub_402cd0() = 0x2760)
      const eax_1 = sub_402ca0();
      // 0x402413..0x40241a: push eax; ecx = [this+8]; call sub_43b187 (sub_43b187 reads no ecx, 1 stack arg, ret 4)
      const eax_2 = sub_43b187(eax_1);
      // 0x40241f: cwde
      // 0x402420..0x402424: push eax; ecx = [ebp+8]; call sub_402cb0 (CPtr set, returns this = out)
      return sub_402cb0(outDelay, i16(eax_2));
    }

    // Port of sub_4023d0 — PseudoC-result/sub_4023d0.c; ghidra fcn.004023d0.c; disasm 0x4023d0
    // ctor: thiscall (this, world, packedPos, inhabitants), ret 0xc (0x4023f3).
    /** Constructor (CResidentialBuilding). */
    initResidentialBuilding(world: any, packedPos: any, inhabitants: any): any {
      // 0x4023d6..0x4023de: push [ebp+0xc]; push [ebp+8]; ecx = this; call sub_4027e0 (base CStaticObject ctor, ret 8)
      this.initStaticObject(world, packedPos);
      setClass(this, CResidentialBuilding);          // 0x4023e3: mov dword [ebx], 0x475790
      this.field_0x44 = inhabitants >>> 0;     // 0x4023e9..0x4023ec: mov eax, [ebp+0x10]; mov dword [ebx+0x44], eax (u32)
      return this;                      // 0x4023ef: mov eax, ebx
    }

    // Port of sub_430200 — PseudoC-result/sub_430200.c; ghidra fcn.00430200.c; disasm 0x430200
    // default/deserialise ctor; fastcall (this), plain ret (0x430217). Does not set field_0x44 (slot +0x40 loads it).
    /** Default constructor (CResidentialBuilding). */
    initResidentialBuildingDefault(): any {
      this.initStaticObjectDefault();                           // 0x430206..0x430208: ecx = ebx; call sub_430220 (CStaticObject default ctor)
      setClass(this, CResidentialBuilding);                    // 0x43020d: mov dword [ebx], 0x475790
      return this;                                // 0x430213: mov eax, ebx
    }

    vt170(...args: any[]): any { return (this as any).spendAtCheapestBusiness(...args); }   // call sites not yet resolved

    vt17c(...args: any[]): any { return (this as any).getInhabitants(...args); }   // call sites not yet resolved
}

