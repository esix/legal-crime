// CPlayer — vtable 0x488858, size 0x1d4, base CGameObject (docs/specs/structs/Players.md §1).
// Part 1: ctor, finances, scheduled events, recompute, requirement tables, relation table
// (sub_4305a0 .. sub_4311c3). Faithful port; see docs/specs/structs/_conventions.md.
//
//
// Iterator idiom (§7a stack-sharing): `push 0; push 4; push N; ecx = world; call sub_43aef0` — sub_43aef0
// pops only N (ret 4); the dwords 4 and 0 stay on the stack and are the stack args of the list call
// [vt+0] that follows (_abi.md §8 proven: sub_4308f0 0x43090c). Ported as it.vtable[0x0](it, 4, 0).
//
// CPlayer (part 2) — vtable 0x488858, base CGameObject, size 0x1d4 (docs/specs/structs/Players.md §1).
// Batch B_431244. Strict port of: sub_431244, sub_4313c6, sub_431542, sub_431df3, sub_431e63, sub_431fb4,
// sub_431fd3, sub_432384, sub_4323f0 (with its jump-table fragments sub_432439, sub_432466, sub_432493,
// sub_4324c0, sub_4324ed, sub_43251a, sub_432544, sub_43256e, sub_432598 ported inline), sub_4325c7,
// sub_432608, sub_432650, sub_432691, sub_432723.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Layout used (_layouts.json "CPlayer"): field_0x8 world (CWorld), field_0xce u16 cached HQ id,
// field_0x120 / field_0x124 / field_0x128 i32 game-time stamps, field_0x1b0 CPtr[8] ({ field_0x0 }, X3).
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
// ABI: docs/specs/structs/_abi.json (_conventions.md §7a); vtable-slot targets take ecx first (Q1) even if unread.
//
// CPlayer — vtable 0x488858, base CGameObject, size 0x1d4 (Players.md §1 "CPlayer"), part 3:
// slots 0x10c..0x11c and the small getters/setters 0x432b50..0x432da0.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_f64, ro_i16, ro_i32, ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { i16, lo16s, lo16u, localRef, setLo16, ugt, ult, unported, urem32 } from "../runtime/mem.js";
import { add, div, fcomSW, fromDouble, fromInt32, mul, sub, toDouble, toFloat32 } from "../runtime/x87.js";
import { sub_414d80 } from "./CList.js";
import { sub_402cb0, sub_403430, sub_420a90 } from "./CPtr.js";
import { sub_467000 } from "./CStringTable.js";
import { CGameObject, setClass, sub_43b187 } from "./classes.ts";
import { sub_469170, sub_469210, sub_46956c, sub_469ecf, sub_469efb, sub_46a378, sub_46a388, sub_46b8e8, sub_46c675 } from "./crt.js";
import { sub_402cd0 } from "./free_402000.js";
import { sub_402d20 } from "./free_402d20.js";
import { sub_408a70, sub_408a92, sub_408ad0, sub_408b87, sub_408c10, sub_408c42 } from "./free_407e51.js";
import { sub_416790 } from "./free_40f126.js";
import { sub_420b10, sub_420b20, sub_4212c2 } from "./free_41bf1c.js";
import { sub_430be8, sub_432dc0 } from "./free_42ff42.js";
import { sub_437760, sub_4383b0 } from "./free_433b20.js";
// </imports>

// vtable 0x488858
export class CPlayer extends CGameObject {
    // Port of sub_430790 — PseudoC-result/sub_430790.c; ghidra fcn.00430790.c (absent); disasm 0x430790
    // vtable slot +0x68 (add income): thiscall (this, s0 = amount), ret 4 (0x430859). Returns the adjusted amount.
    /** Add income to cash after diverting bribe shares into per-body bribe totals and favour points. */
    addIncome(amount: any): any {
      let arg: any = amount | 0;                                   // [ebp+0x8]
      const eax = this.field_0x14;                         // 0x43079b: mov eax, [esi+0x14]
      if (eax > 0) {                                      // 0x43079e..0x4307a0: test eax, eax; jle 0x43084d (signed)
        // 0x4307a6..0x4307af: [ebp-0x20] = eax; fild [ebp-0x20]; fild dword [esi+0x18]; fdivp st(1), st  (net / gross)
        // 0x4307b1..0x4307b4: fild dword [ebp+8]; fmulp st(1), st
        // 0x4307b6: call sub_469efb (ftol, chop)
        const eax_1 = sub_469efb(mul(div(fromInt32(eax), fromInt32(this.field_0x18)), fromInt32(arg)));
        const var_18 = eax_1;                             // 0x4307bb: mov [ebp-0x18], eax
        let var_14: any = eax_1;                               // 0x4307be: mov [ebp-0x14], eax
        let ebx: any = 1;                                      // 0x4307c1: mov ebx, 1 (the loop starts at category 1)
        const var_10 = toFloat32(fromInt32(var_18));      // 0x4307c6..0x4307c9: fild [ebp-0x18]; fstp dword [ebp-0x10]
        let eax_3: any;
        do {
          const i = i16(ebx);                             // 0x4307cc: movsx ecx, bx
          // 0x4307cf..0x4307da: ecx <<= 2; [ebp-8] = ecx; ecx += esi; [ebp-4] = ecx; ecx += 0x90 (ecx = &field_0x90[i])
          // 0x4307e0..0x4307e5: fld dword [ecx]; fmul dword [ebp-0x10]; fdiv dword [0x48879c] (100.0f)
          // 0x4307eb..0x4307f6: edi = &field_0xa4[i]; fild dword [edi]; faddp st(1), st
          // 0x4307f8..0x4307fd: call sub_469efb; mov [edi], eax
          this.field_0xa4[i] = sub_469efb(add(div(mul(fromDouble(this.field_0x90[i]), fromDouble(var_10)),
            fromDouble(ro_f32(0x48879c))), fromInt32(this.field_0xa4[i])));
          // 0x4307ff..0x430804: fld dword [ecx]; fmul dword [ebp-0x10]; fdiv dword [0x48879c]
          // 0x43080a..0x430813: edx = [ebp-8] (4*i); fild dword [edx+0x488254]; fdivp st(1), st
          // 0x430815..0x43081e: edx = [ebp-4]; fadd dword [edx+0xb8]; fstp dword [edx+0xb8]
          this.field_0xb8[i] = toFloat32(add(div(div(mul(fromDouble(this.field_0x90[i]), fromDouble(var_10)),
            fromDouble(ro_f32(0x48879c))), fromInt32(ro_i32(0x488254 + (i << 2)))), fromDouble(this.field_0xb8[i])));
          // 0x430824..0x430832: fild [ebp-0x14]; fld dword [ecx]; fmul dword [ebp-0x10]; fdiv dword [0x48879c];
          // fsubp st(1), st  (var_14 - share)
          // 0x430834..0x430839: call sub_469efb; mov [ebp-0x14], eax
          eax_3 = sub_469efb(sub(fromInt32(var_14), div(mul(fromDouble(this.field_0x90[i]), fromDouble(var_10)),
            fromDouble(ro_f32(0x48879c)))));
          var_14 = eax_3;
          ebx = (ebx + 1) & 0xffff;                       // 0x43083c: inc bx
        } while (ebx < 0x5);                              // 0x43083e..0x430842: cmp bx, 5; jb 0x4307cc (unsigned)
        arg = (arg - var_18) | 0;                         // 0x430844..0x430847: ecx = [ebp-0x18]; sub [ebp+8], ecx
        arg = (arg + eax_3) | 0;                          // 0x43084a: add [ebp+8], eax (eax = last sub_469efb result)
      }
      // 0x43084d..0x430850: eax = [ebp+8]; add [esi+0x10], eax
      this.field_0x10 = (this.field_0x10 + arg) | 0;
      return arg;                                         // eax = [ebp+8]; 0x430859: ret 4
    }

    // Port of sub_430860 — PseudoC-result/sub_430860.c; ghidra fcn.00430860.c (absent); disasm 0x430860
    // vtable slot +0x6c (spend): thiscall (this, s0 = amount), ret 4 (0x4308e8). Returns old cash - new cash.
    /** Deduct money from cash; triggers bankruptcy elimination when unaffordable; returns amount spent. */
    spendMoney(amount: any): any {
      const esi = this.field_0x10;                         // 0x430868: mov esi, [ebx+0x10]
      const edi = ro_i32(0x4887a4);                       // 0x43086b: mov edi, dword [0x4887a4] (read-only, _globals.json)
      // 0x430871..0x430878: push [ebp+8]; ecx = ebx; call [vt+0x70] (can-afford); test eax, eax; jne 0x43089f
      let doSub: any;
      if (this.canAfford(amount) !== 0) {
        doSub = 1;
      } else if (this.isAlive() === 0) {           // 0x43087f..0x430888: call [vt+0x54]; test eax, eax; je 0x4308df
        doSub = 0;
      } else if (this.field_0x14 >= 0) {                   // 0x43088a..0x43088f: xor ecx, ecx; cmp [ebx+0x14], ecx; jns 0x43089f
        doSub = 1;
      } else if (this.hasGangsters() !== 0) {           // 0x430891..0x43089d: call [vt+0xd8]; test eax, eax; je 0x4308a7
        doSub = 1;
      } else {
        // 0x4308a7..0x4308b1: ecx = [ebx+8]; call sub_43c184 (local player); cmp eax, ebx; jne 0x4308d6
        if (this.field_0x8.getLocalPlayer() === this) {
          sub_408a92(0x18, 0);                            // 0x4308b3..0x4308b7: push 0; push 0x18; call sub_408a92 (cdecl)
          const eax = sub_467000(G.data_4a0cc0, 0x14, 0); // 0x4308bc..0x4308c5: push 0; push 0x14; ecx = 0x4a0cc0; call sub_467000
          // 0x4308ca..0x4308d3: push eax; push edi; push 1; call sub_408a70; add esp, 0x14 (cleans these 3 slots
          // and sub_408a92's 2; those 2 lie beneath as slots 3..4, sub_408a70 reads only s0..s2)
          sub_408a70(1, edi, eax);
        }
        this.field_0x8.eliminatePlayerWithMessage(this);                   // 0x4308d6..0x4308da: push ebx; ecx = [ebx+8]; call sub_43b677
        doSub = 0;
      }
      if (doSub) {
        this.field_0x10 = (this.field_0x10 - amount) | 0;       // 0x43089f..0x4308a2: ecx = [ebp+8]; sub [ebx+0x10], ecx; jmp 0x4308df
      }
      return (esi - this.field_0x10) | 0;                  // 0x4308df..0x4308e1: mov eax, esi; sub eax, [ebx+0x10]
    }

    // Port of sub_4308f0 — PseudoC-result/sub_4308f0.c; ghidra fcn.004308f0.c (absent); disasm 0x4308f0
    // vtable slot +0xd8: fastcall (this), plain ret. 1 if the player owns a list-1 object whose vt+0x18c != 7.
    /** True if the player owns any unit that is not a Cadillac (type 7). */
    hasGangsters(): any {
      // 0x4308f8..0x430901: push 0; push 4; push 1; ecx = [edi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
      const esi = this.field_0x8.getCategoryList(1);
      let ebx: any = esi.vt0(4, 0);               // 0x430906..0x43090e: mov esi, eax; call [edx]; mov ebx, eax
      if (ebx === 0) {                                    // 0x430910..0x430912: test ebx, ebx; jne 0x43091b
        return 0;                                         // 0x430914: xor eax, eax
      }
      do {
        // 0x43091b..0x430924: ecx = ebx; call [vt+0x78]; cmp eax, edi; jne 0x43093f
        if (ebx.vt78() === this) {
          // 0x430926..0x430933: call [vt+0x18c]; cmp eax, 7; je 0x43093f
          if (ebx.vt18c() !== 0x7) {
            return 1;                                     // 0x430935: mov eax, 1
          }
        }
        ebx = esi.vt0(5, 0);                 // 0x43093f..0x430949: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
      } while (ebx !== 0);                                // 0x43094b..0x43094d: test ebx, ebx; jne 0x43091b
      return 0;                                           // 0x43094f: jmp 0x430914 (xor eax, eax)
    }

    // Port of sub_430951 — PseudoC-result/sub_430951.c; ghidra fcn.00430951.c (absent); disasm 0x430951
    // vtable slot +0x70 (can-afford): thiscall (this, s0 = amount), ret 4. (cash - amount) >= -200000.
    /** True if cash minus amount stays at or above -200000. */
    canAfford(amount: any): any {
      let edx: any = (this.field_0x10 - amount) | 0;               // 0x430958..0x43095e: edx = [eax+0x10]; sub edx, [ebp+8]
      if (edx >= 0) {                                     // 0x430961..0x430965: xor eax, eax; cmp edx, eax; jns 0x430971
        return 1;                                         // 0x430971: inc eax
      }
      edx = (edx + 0x30d40) | 0;                          // 0x430967: add edx, 0x30d40
      if (edx < 0) {                                      // 0x43096d..0x43096f: cmp edx, eax; js 0x430978
        return 0;                                         // 0x430978: eax = 0
      }
      return 1;                                           // 0x430971: inc eax
    }

    // Port of sub_430980 — PseudoC-result/sub_430980.c; ghidra fcn.00430980.c; disasm 0x430980
    // vtable slot +0x24 (on add-to-world): fastcall (this), plain ret. Schedules events 0x64, 0x66, 0x67.
    onAddedToWorld(): any {
      // 0x430989..0x430994: push 2; push ebx; lea eax, [ebx+8] ([ebp-4], register-local &field_0x8); ecx = [eax];
      // call sub_43ae61
      this.field_0x8.addToCategoryList(this, 2);
      const var_1c = zeroInit({}, 'CPtr');                // [ebp-0x1c] stack CPtr (decision X2 / X3)
      const var_18 = zeroInit({}, 'CPtr');                // [ebp-0x18]
      const var_14 = zeroInit({}, 'CPtr');                // [ebp-0x14]
      const var_10 = zeroInit({}, 'CPtr');                // [ebp-0x10]
      const var_c = zeroInit({}, 'CPtr');                 // [ebp-0xc]
      const var_8 = zeroInit({}, 'CPtr');                 // [ebp-0x8]
      // 0x430999..0x4309a2: lea eax, [ebp-0x1c]; push eax; ecx = world; call sub_43c150
      const eax_1 = this.field_0x8.copyGameTimeTo(var_1c);
      const eax_2 = sub_403430(eax_1);                    // 0x4309a7..0x4309a9: ecx = eax; call sub_403430
      // 0x4309ae..0x4309b3: inc eax; push eax; lea ecx, [ebp-0x18]; call sub_402cb0
      const eax_3 = sub_402cb0(var_18, (eax_2 + 1) | 0);
      // 0x4309b8..0x4309c2: push dword [eax]; push 0x64; push ebx; ecx = world; call sub_43af10
      this.field_0x8.scheduleEvent(this, 0x64, eax_3.field_0x0);
      // 0x4309c7..0x4309d0: lea eax, [ebp-0x14]; push eax; ecx = world; call sub_43c150
      const eax_4 = this.field_0x8.copyGameTimeTo(var_14);
      const eax_5 = sub_403430(eax_4);                    // 0x4309d5..0x4309d7: ecx = eax; call sub_403430
      // 0x4309dc..0x4309e1: inc eax; push eax; lea ecx, [ebp-0x10]; call sub_402cb0
      const eax_6 = sub_402cb0(var_10, (eax_5 + 1) | 0);
      // 0x4309e6..0x4309f0: push dword [eax]; push 0x66; push ebx; ecx = world; call sub_43af10
      this.field_0x8.scheduleEvent(this, 0x66, eax_6.field_0x0);
      // 0x4309f5..0x4309fe: lea eax, [ebp-0xc]; push eax; ecx = world; call sub_43c150
      const eax_7 = this.field_0x8.copyGameTimeTo(var_c);
      const now = sub_403430(eax_7);                      // 0x430a03..0x430a05: ecx = eax; call sub_403430
      // 0x430a0a: push eax (now, saved)
      const tick = sub_408b87();                          // 0x430a0b: call sub_408b87 (GetTickCount); 0x430a10: push eax (saved)
      const ecx = sub_402cd0();                           // 0x430a11..0x430a16: call sub_402cd0; mov ecx, eax
      // 0x430a18..0x430a1b: pop eax (= tick); xor edx, edx; div ecx (unsigned)
      const edx = urem32(tick, ecx, 0x430a1b);
      const eax_8 = (now + edx) | 0;                      // 0x430a1d..0x430a1e: pop eax (= now); add eax, edx
      // 0x430a20..0x430a24: push eax; lea ecx, [ebp-8]; call sub_402cb0
      const eax_9 = sub_402cb0(var_8, eax_8);
      // 0x430a29..0x430a33: push dword [eax]; push 0x67; push ebx; ecx = world; call sub_43af10
      return this.field_0x8.scheduleEvent(this, 0x67, eax_9.field_0x0);   // eax of sub_43af10 is returned (0x430a3c: ret)
    }

    // Port of sub_430a40 — PseudoC-result/sub_430a40.c; ghidra fcn.00430a40.c (absent); disasm 0x430a40
    // vtable slot +0x28: fastcall (this), plain ret. +0x88 = 0.
    onRemovedFromWorld(): any {
      this.field_0x88 = 0;                                 // 0x430a4a: mov dword [eax+0x88], 0
      return this;                                         // eax = this at 0x430a57: ret
    }

    // Port of sub_430a58 — PseudoC-result/sub_430a58.c; ghidra fcn.00430a58.c; disasm 0x430a58
    // vtable slot +0x2c (scheduled-event handler): thiscall (this, s0 = event code (word)), ret 4. Returns 1.
    onTimerEvent(eventCode: any): any {
      const dx = lo16u(eventCode);                               // 0x430a61: mov dx, word [ebp+8]
      if (dx === 0x66) {                                  // 0x430a65..0x430a69: cmp dx, 0x66; jne 0x430ad4
        let eax: any = this.field_0x10;                         // 0x430a6b: mov eax, [ebx+0x10]
        if (eax < 0) {                                    // 0x430a6e..0x430a70: test eax, eax; jns 0x430a8d
          eax = (-eax) | 0;                               // 0x430a72: neg eax
          // 0x430a74..0x430a80: [ebp-0x34] = eax; fild [ebp-0x34]; fdiv dword [0x4887a8] (10.0f); call sub_469efb
          const eax_1 = sub_469efb(div(fromInt32(eax), fromDouble(ro_f32(0x4887a8))));
          this.spendMoney(eax_1);                   // 0x430a85..0x430a8a: push eax; ecx = ebx; call [vt+0x6c] (spend)
        }
        const var_28 = zeroInit({}, 'CPtr');              // [ebp-0x28] stack CPtr (decision X2 / X3)
        const var_2c = zeroInit({}, 'CPtr');              // [ebp-0x2c]
        const var_24 = zeroInit({}, 'CPtr');              // [ebp-0x24]
        const eax_2 = sub_402cd0();                       // 0x430a8d: call sub_402cd0
        // 0x430a92..0x430a99: mov ecx, 0xa; xor edx, edx; div ecx (unsigned)
        const q = ((eax_2 >>> 0) / 0xa) >>> 0;
        const eax_3 = sub_402cb0(var_28, q);              // 0x430a9b..0x430a9f: push eax; lea ecx, [ebp-0x28]; call sub_402cb0
        const s1 = eax_3.field_0x0;                       // 0x430aa4: push dword [eax] (becomes sub_402d20's 2nd slot, _abi.md §8)
        // 0x430aa6..0x430aad: lea eax, [ebp-0x2c]; push eax; ecx = [ebx+8]; call sub_43c150
        const eax_4 = this.field_0x8.copyGameTimeTo(var_2c);
        // 0x430ab2..0x430ab9: push dword [eax]; call sub_402d20 (cdecl); add esp, 8
        const eax_5 = sub_402d20(eax_4.field_0x0, s1);
        const eax_6 = sub_402cb0(var_24, eax_5);          // 0x430abc..0x430ac0: push eax; lea ecx, [ebp-0x24]; call sub_402cb0
        // 0x430ac5..0x430acd: push dword [eax]; push 0x66; push ebx; ecx = [ebx+8]; call sub_43af10
        this.field_0x8.scheduleEvent(this, 0x66, eax_6.field_0x0);
        return 1;                                         // 0x430ad2: jmp 0x430b3f (mov eax, 1)
      }
      if (dx === 0x64) {                                  // 0x430ad4..0x430ad8: cmp dx, 0x64; je 0x430b4b
        this.recomputeEconomy();                            // 0x430b4b..0x430b4f: ecx = ebx; call [vt+0x5c] (recompute)
        // 0x430b52..0x430b5c: ecx = [ebx+8]; call sub_43c184; cmp eax, ebx; jne 0x430b8a
        if (this.field_0x8.getLocalPlayer() === this) {
          // 0x430b5e..0x430b6a: ecx = ebx; call [vt+0x104]; test eax, eax; je 0x430b85
          if (this.isFbiRaidActive() !== 0) {
            // 0x430b6c..0x430b80: push 2; push 0x14; ecx = 0x4a0cc0; call sub_467000; push eax; call sub_408c10; add esp, 4
            sub_408c10(sub_467000(G.data_4a0cc0, 0x14, 2));
          } else {
            sub_408c42();                                 // 0x430b85: call sub_408c42
          }
        }
        const var_1c = zeroInit({}, 'CPtr');              // [ebp-0x1c] stack CPtr (decision X2 / X3)
        const var_20 = zeroInit({}, 'CPtr');              // [ebp-0x20]
        const var_18 = zeroInit({}, 'CPtr');              // [ebp-0x18]
        const eax_7 = sub_416790();                       // 0x430b8a: call sub_416790
        const eax_8 = sub_402cb0(var_1c, eax_7);          // 0x430b8f..0x430b93: push eax; lea ecx, [ebp-0x1c]; call sub_402cb0
        const s1 = eax_8.field_0x0;                       // 0x430b98: push dword [eax] (becomes sub_402d20's 2nd slot, _abi.md §8)
        // 0x430b9a..0x430ba1: lea eax, [ebp-0x20]; push eax; ecx = [ebx+8]; call sub_43c150
        const eax_9 = this.field_0x8.copyGameTimeTo(var_20);
        // 0x430ba6..0x430bad: push dword [eax]; call sub_402d20; add esp, 8
        const eax_10 = sub_402d20(eax_9.field_0x0, s1);
        const eax_11 = sub_402cb0(var_18, eax_10);        // 0x430bb0..0x430bb4: push eax; lea ecx, [ebp-0x18]; call sub_402cb0
        // 0x430bb9..0x430bc1: push dword [eax]; push 0x64; push ebx; ecx = [ebx+8]; call sub_43af10
        this.field_0x8.scheduleEvent(this, 0x64, eax_11.field_0x0);
        return 1;                                         // 0x430bc6: jmp 0x430b3f (mov eax, 1)
      }
      if (dx === 0x67) {                                  // 0x430ada..0x430ae2: mov eax, 0x67; cmp dx, ax; jne 0x430b3f
        // 0x430ae4..0x430af3: lea ecx, [ebx+8] ([ebp-4], register-local &field_0x8); ecx = [ecx]; call sub_43c184;
        // cmp eax, ebx; jne 0x430b3f
        if (this.field_0x8.getLocalPlayer() === this) {
          this.runTimedSkillEffects();                          // 0x430af5..0x430af9: ecx = ebx; call [vt+0xd4] (timed tech events)
          const var_10 = zeroInit({}, 'CPtr');            // [ebp-0x10] stack CPtr (decision X2 / X3)
          const var_14 = zeroInit({}, 'CPtr');            // [ebp-0x14]
          const var_c = zeroInit({}, 'CPtr');             // [ebp-0xc]
          const eax_12 = sub_420b20();                    // 0x430aff: call sub_420b20
          const eax_13 = sub_402cb0(var_10, eax_12);      // 0x430b04..0x430b08: push eax; lea ecx, [ebp-0x10]; call sub_402cb0
          const s1 = eax_13.field_0x0;                    // 0x430b0d: push dword [eax] (becomes sub_402d20's 2nd slot, _abi.md §8)
          // 0x430b0f..0x430b18: lea eax, [ebp-0x14]; push eax; ecx = [[ebp-4]] (world); call sub_43c150
          const eax_14 = this.field_0x8.copyGameTimeTo(var_14);
          // 0x430b1d..0x430b24: push dword [eax]; call sub_402d20; add esp, 8
          const eax_15 = sub_402d20(eax_14.field_0x0, s1);
          const eax_16 = sub_402cb0(var_c, eax_15);       // 0x430b27..0x430b2b: push eax; lea ecx, [ebp-0xc]; call sub_402cb0
          // 0x430b30..0x430b3a: push dword [eax]; push 0x67; push ebx; ecx = [[ebp-4]] (world); call sub_43af10
          this.field_0x8.scheduleEvent(this, 0x67, eax_16.field_0x0);
        }
      }
      return 1;                                           // 0x430b3f: mov eax, 1; 0x430b48: ret 4
    }

    // Port of sub_430bd0 — PseudoC-result/sub_430bd0.c; ghidra fcn.00430bd0.c (absent); disasm 0x430bd0
    // vtable slot +0x80: no-op, ret 0xc (0x430bd4). ecx is never read; as a vtable-slot target it takes ecx
    // first (§7a Q1; _abi.json vslot_ecx_added). s0..s2 are not read.
    /** Owner hook from a unit; local player refreshes target's relation cache for codes 1/2. */
    onUnitNotify(unit: any, code: any, target: any): any {
      return; // eax not set: original returns caller's stale eax (0x430bd4: ret 0xc; _abi.json returns "none")
    }

    // Port of sub_430bd7 — PseudoC-result/sub_430bd7.c; ghidra fcn.00430bd7.c (absent); disasm 0x430bd7
    // vtable slot +0x64: fastcall (this), plain ret. Returns +0x14 (net income of the last recompute).
    /** Return net income computed by the last economy recompute (+0x14). */
    getNetIncome(): any {
      return this.field_0x14;                             // 0x430bde..0x430be1: eax = [ebp-4]; mov eax, [eax+0x14]
    }

    // Port of sub_430c30 — PseudoC-result/sub_430c30.c; ghidra fcn.00430c30.c (absent); disasm 0x430c30
    // vtable slot +0x5c (recompute finances and stats): fastcall (this), plain ret (0x430e43).
    // eax at return = cwde of the last sub_43c113 result (0x430e1c); nothing writes eax after it.
    /** Recompute income, salaries, net cash flow, per-category income, market share and multipliers. */
    recomputeEconomy(): any {
      let var_60: any = 0;                                     // 0x430c3b: mov dword [ebp-0x60], 0
      let si: any = 0;                                         // 0x430c42: xor esi, esi
      // 0x430c44: jmp 0x430e44
      do {
        // 0x430e44..0x430e49: xor ecx, ecx; movsx edx, si; lea edx, [edi+4*edx]
        this.field_0xd0[i16(si)] = 0;                      // 0x430e4c: mov [edx+0xd0], ecx
        this.field_0xe4[i16(si)] = 0;                      // 0x430e52: mov [edx+0xe4], ecx
        si = (si + 1) & 0xffff;                           // 0x430e58: inc si
      } while (si < 0x5);                                 // 0x430e5a..0x430e5e: cmp si, 5; jb 0x430e44 (unsigned)
      // 0x430e60: jmp 0x430c49 (ecx = 0)
      this.field_0x1c = 0;                                 // 0x430c49: mov [edi+0x1c], ecx
      this.field_0x18 = 0;                                 // 0x430c4c: mov [edi+0x18], ecx
      // 0x430c4f..0x430c57: push ecx (0); push 4; push 1; ecx = [edi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
      let esi: any = this.field_0x8.getCategoryList(1);
      let ebx: any = esi.seek(4, 0);               // 0x430c5c..0x430c64: mov esi, eax; call [edx]; mov ebx, eax
      if (ebx !== 0) {                                    // 0x430c66..0x430c68: test ebx, ebx; jne 0x430e65
        // 0x430e65..0x430e68: lea ecx, [edi+0x1c]; [ebp-0x44] = ecx (register/stack-local &field_0x1c)
        do {
          // 0x430e6b..0x430e74: ecx = ebx; call [vt+0x78]; cmp eax, edi; jne 0x430e92
          if (ebx.getOwner() === this) {
            var_60 = (var_60 - ebx.getSalary()) | 0;               // 0x430e76..0x430e80: call [vt+0x170]; sub [ebp-0x60], eax
            this.field_0x1c = (this.field_0x1c + ebx.getSalary()) | 0; // 0x430e83..0x430e90: call [vt+0x170]; ecx = [ebp-0x44]; add [ecx], eax
          }
          ebx = esi.seek(5, 0);               // 0x430e92..0x430e9c: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
        } while (ebx !== 0);                              // 0x430e9e..0x430ea0: test ebx, ebx; jne 0x430e6b
        // 0x430ea2: jmp 0x430c6e
      }
      this.field_0x8c = 0;                                 // 0x430c6e..0x430c70: xor ecx, ecx; mov [edi+0x8c], ecx
      // 0x430c76..0x430c7d: push ecx (0); push 4; push ecx (0); ecx = [edi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
      esi = this.field_0x8.getCategoryList(0);
      ebx = esi.seek(4, 0);                   // 0x430c82..0x430c8a: mov esi, eax; call [edx]; mov ebx, eax
      if (ebx !== 0) {                                    // 0x430c8c..0x430c8e: test ebx, ebx; jne 0x430ea7
        // 0x430ea7..0x430ec5: [ebp-0x40] = &field_0x18; [ebp-0x3c] = &field_0xd0; [ebp-0x38] = &field_0xe4;
        // [ebp-0x34] = &field_0x8c (register/stack-local base pointers, Players.md §1 pointer-to-field)
        do {
          // 0x430ec8..0x430ed1: ecx = ebx; call [vt+0x78]; cmp eax, edi; jne 0x430f72
          // 0x430ed7..0x430edf: ecx = ebx; call [vt+0x0]; test eax, eax; jne 0x430f72
          if (ebx.getOwner() === this && ebx.getKind() === 0) {
            // 0x430ee5..0x430ef1: call [vt+0x1ac]; test eax, eax; je 0x430f63
            if (ebx.getCollectorStatus() !== 0) {
              // 0x430ef3..0x430f09: call [vt+0x8c]; ecx = eax; call [eax.vt+0x18c]; test eax, eax; je 0x430f63
              const eax_1 = ebx.getParentBlock();
              if (eax_1.isBlockTimerExpired() !== 0) {
                // 0x430f0b..0x430f17: call [vt+0xa0]; test eax, eax; jne 0x430f63
                if (ebx.getCurrentCommand() === 0) {
                  var_60 = (var_60 + ebx.computeIncome()) | 0;                 // 0x430f19..0x430f23: call [vt+0x188]; add [ebp-0x60], eax
                  this.field_0x18 = (this.field_0x18 + ebx.computeIncome()) | 0; // 0x430f26..0x430f33: call [vt+0x188]; ecx = [ebp-0x40]; add [ecx], eax
                  const eax_2 = ebx.computeIncomeWithoutOwnerBonus();   // 0x430f35..0x430f3f: call [vt+0x18c]; push eax (saved)
                  const ecx = ebx.getIllegalKind();     // 0x430f40..0x430f4c: call [vt+0x190]; mov ecx, eax; pop eax
                  // 0x430f4d..0x430f50: edx = [ebp-0x3c]; add [edx+4*ecx], eax
                  // UNVERIFIED: index ecx comes from vt+0x190; no range check in the original (literal index, §7b)
                  this.field_0xd0[ecx] = (this.field_0xd0[ecx] + eax_2) | 0;
                  const eax_3 = ebx.getIllegalKind();   // 0x430f53..0x430f57: call [vt+0x190]
                  // 0x430f5d..0x430f60: ecx = [ebp-0x38]; inc dword [ecx+4*eax]
                  this.field_0xe4[eax_3] = (this.field_0xe4[eax_3] + 1) | 0;
                }
              }
            }
            // 0x430f63..0x430f70: call [vt+0x178]; ecx = [ebp-0x34]; add [ecx], eax
            this.field_0x8c = (this.field_0x8c + ebx.getPropertyValue()) | 0;
          }
          ebx = esi.seek(5, 0);               // 0x430f72..0x430f7c: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
        } while (ebx !== 0);                              // 0x430f7e..0x430f80: test ebx, ebx; jne 0x430ec8
        // 0x430f86: jmp 0x430c94
      }
      const eax_4 = this.field_0x10;                       // 0x430c94: mov eax, [edi+0x10]
      const var_1c = eax_4;                               // 0x430c99: mov [ebp-0x1c], eax
      if (eax_4 < 0) {                                    // 0x430c97/0x430c9c: test eax, eax; jns 0x430cc3
        // 0x430c9e..0x430ca9: [ebp-0x68] = eax; fild [ebp-0x68]; call sub_469efb; add [ebp-0x60], eax
        var_60 = (var_60 + sub_469efb(fromInt32(eax_4))) | 0;
        // 0x430cac..0x430cc1: lea ebx, [edi+0x1c]; fild dword [ebx]; fild [ebp-0x1c] (via [ebp-0x68]);
        // fsubp st(1), st (field_0x1c - cash); call sub_469efb; mov [ebx], eax
        this.field_0x1c = sub_469efb(sub(fromInt32(this.field_0x1c), fromInt32(var_1c)));
      }
      this.field_0x14 = var_60;                            // 0x430cc3..0x430cc6: ecx = [ebp-0x60]; mov [edi+0x14], ecx
      const var_5c = new Int32Array(5);                   // [ebp-0x5c..-0x4c] local int32[5]
      si = 0;                                             // 0x430cc9: xor esi, esi
      do {
        var_5c[i16(si)] = 0;                              // 0x430ccb..0x430cce: movsx ecx, si; mov dword [ebp+4*ecx-0x5c], 0
        si = (si + 1) & 0xffff;                           // 0x430cd6: inc si
      } while (si < 0x5);                                 // 0x430cd8..0x430cdc: cmp si, 5; jb 0x430ccb (unsigned)
      // 0x430cde..0x430ce7: push 0; push 4; push 2; ecx = [edi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
      const var_48 = this.field_0x8.getCategoryList(2);        // 0x430cec..0x430cee: mov ecx, eax; mov [ebp-0x48], ecx
      ebx = var_48.seek(4, 0);             // 0x430cf1..0x430cf5: call [edx]; mov ebx, eax
      if (ebx !== 0) {                                    // 0x430cf7..0x430cf9: test ebx, ebx; jne 0x430f8b
        do {
          si = 0;                                         // 0x430f8b: xor esi, esi
          do {
            const ecx = i16(si);                          // 0x430f8d: movsx ecx, si
            // 0x430f90..0x430fa1: push ecx; [ebp-0x18] = ecx; ecx = ebx; call [vt+0xa8]; add [ebp+4*ecx-0x5c], eax
            var_5c[ecx] = (var_5c[ecx] + ebx.getCategoryIncome(ecx)) | 0;
            si = (si + 1) & 0xffff;                       // 0x430fa5: inc si
          } while (si < 0x5);                             // 0x430fa7..0x430faf: mov ecx, 5; cmp si, cx; jb 0x430f8d (unsigned)
          // 0x430fb1..0x430fbb: push 0; push ecx (5); ecx = [ebp-0x48]; call [edx]; mov ebx, eax
          ebx = var_48.seek(5, 0);
        } while (ebx !== 0);                              // 0x430fbd..0x430fbf: test ebx, ebx; jne 0x430f8b
        // 0x430fc1: jmp 0x430cff
      }
      si = 0;                                             // 0x430cff: xor esi, esi
      // 0x430d01..0x430d10: [ebp-0x30] = &field_0xd0; [ebp-0x2c] = &field_0xf8 (stack-local base pointers)
      do {
        const i = i16(si);                                // 0x430d13: movsx ecx, si
        // 0x430d16..0x430d23: lea ebx, [ebp+4*ecx-0x5c]; mov ecx, 0x4c4b40; cmp [ebx], ecx; jge 0x430d25; mov [ebx], ecx
        if (var_5c[i] < 0x4c4b40) {
          var_5c[i] = 0x4c4b40;
        }
        const edx = var_5c[i];                            // 0x430d25..0x430d2b: movsx ecx, si; shl ecx, 2; mov edx, [ebp+ecx-0x5c]
        if (edx !== 0) {                                  // 0x430d2f..0x430d31: test edx, edx; je 0x430d49
          // 0x430d33..0x430d44: fild dword [field_0xd0 + 4i]; [ebp-0x68] = edx; fild [ebp-0x68]; fdivp st(1), st;
          // fstp dword [field_0xf8 + 4i]
          this.field_0xf8[i] = toFloat32(div(fromInt32(this.field_0xd0[i]), fromInt32(edx)));
        } else {
          this.field_0xf8[i16(si)] = toFloat32(fromInt32(0));   // 0x430d49..0x430d51: fldz; movsx ecx, si; fstp dword [edx+4*ecx]
        }
        // 0x430d54..0x430d68: movsx ecx, si; lea ecx, [edi+4*ecx]; push dword [ecx+0xe4]; push 0x4881cc;
        // [ebp-8] = ecx; call sub_430be8 (cdecl, st0 result)
        const st0_a = sub_430be8(0x4881cc, this.field_0xe4[i]);
        // 0x430d6d..0x430d7c: fld dword [ecx+0xf8]; fmul dword [0x48879c] (100.0f); call sub_469efb
        const eax_5 = sub_469efb(mul(fromDouble(this.field_0xf8[i]), fromDouble(ro_f32(0x48879c))));
        // 0x430d81..0x430d8a: push eax; push 0x4881f4; fstp tbyte [ebp-0x28] (st0_a kept as X87); call sub_430be8
        const st0_b = sub_430be8(0x4881f4, eax_5);
        // 0x430d8f..0x430d97: fld tbyte [ebp-0x28]; fmulp st(1), st (st0_b * st0_a); fstp dword [ecx+0x10c]
        this.field_0x10c[i] = toFloat32(mul(st0_b, st0_a));
        si = (si + 1) & 0xffff;                           // 0x430d9d: inc si; 0x430d9f: add esp, 0x10
      } while (si < 0x5);                                 // 0x430da2..0x430da6: cmp si, 5; jb 0x430d13 (unsigned)
      this.field_0x10c[0] = toFloat32(fromInt32(1));       // 0x430dac..0x430dae: fld1; fstp dword [edi+0x10c]
      this.field_0x10c[4] = toFloat32(fromInt32(1));       // 0x430db4..0x430db6: fld1; fstp dword [edi+0x11c]
      si = 1;                                             // 0x430dbc: mov esi, 1
      // 0x430dc1: lea ebx, [edi+0x8] (register-local &field_0x8)
      let eax_6: any = 0;
      do {
        // 0x430dc4..0x430dd0: ecx = edi; call [vt+0xfc]; test eax, eax; je 0x430de9
        if (this.isRumourActive() !== 0) {
          // 0x430dd2..0x430de2: fld dword [0x4887ac] (0.7f); movsx ecx, si; fmul dword [edi+4*ecx+0x10c]; fstp dword [..]
          this.field_0x10c[i16(si)] = toFloat32(mul(fromDouble(ro_f32(0x4887ac)), fromDouble(this.field_0x10c[i16(si)])));
        }
        // 0x430de9..0x430df5: ecx = edi; call [vt+0x100]; test eax, eax; je 0x430e0e
        if (this.isInvestigationActive() !== 0) {
          // 0x430df7..0x430e07: fld dword [0x4887b0] (0.85f); movsx ecx, si; fmul dword [edi+4*ecx+0x10c]; fstp dword [..]
          this.field_0x10c[i16(si)] = toFloat32(mul(fromDouble(ro_f32(0x4887b0)), fromDouble(this.field_0x10c[i16(si)])));
        }
        const var_4 = i16(si);                            // 0x430e0e..0x430e12: movsx ecx, si; push ecx; [ebp-4] = ecx
        // 0x430e15..0x430e1c: ecx = [ebx] (world); call sub_43c113; cwde
        eax_6 = i16(this.field_0x8.getCategoryLevel(var_4));
        // 0x430e1d..0x430e2e: fld dword [4*eax+0x485b7c]; ecx = [ebp-4]; fmul dword [edi+4*ecx+0x10c]; fstp dword [..]
        this.field_0x10c[var_4] = toFloat32(mul(fromDouble(ro_f32(0x485b7c + (eax_6 << 2))), fromDouble(this.field_0x10c[var_4])));
        si = (si + 1) & 0xffff;                           // 0x430e35: inc si
      } while (si < 0x5);                                 // 0x430e37..0x430e3b: cmp si, 5; jb 0x430dc4 (unsigned)
      return eax_6;                                       // 0x430e43: ret (eax = cwde of last sub_43c113 result)
    }

    // Port of sub_430fc6 — PseudoC-result/sub_430fc6.c; ghidra fcn.00430fc6.c (absent); disasm 0x430fc6
    // vtable slot +0xb0: thiscall (this, s0 = float* out, s1 = float* out), ret 8 (0x431096). Two piecewise
    // lookups: table 0x48814c (8-byte {int32, float}) on +0x18, table 0x48817c on +0xa4[4] (+0xb4).
    // s0 / s1 are scalar out-params (mem.js ref/localRef, written with .set). Returns eax = [ecx+0x48817c] (0x431064).
    /** Piecewise-linear lookups: heat from gross income and relief from police bribes total. */
    getHeatFactors(incomeHeatOut: any, policeReliefOut: any): any {
      let si: any = 0;                                         // 0x430fd0: xor esi, esi
      let ecx: any = this.field_0x18;                           // 0x430fd2: mov ecx, [edi+0x18]
      if (ecx > ro_i32(0x488154)) {                       // 0x430fd5..0x430fdb: cmp ecx, [0x488154]; jle 0x430ff0 (signed)
        // 0x430fdd: lea edx, [edi+0x18] (register-local compare base)
        do {
          si = i16(si + 1);                               // 0x430fe0: inc si
          ecx = ro_i32(0x488154 + (i16(si) << 3));        // 0x430fe2..0x430fe5: movsx ecx, si; mov ecx, [8*ecx+0x488154]
        } while (ecx < this.field_0x18);                   // 0x430fec..0x430fee: cmp ecx, [edx]; jl 0x430fe0 (signed)
      }
      ecx = i16(si) << 3;                                 // 0x430ff0..0x430ff3: movsx ecx, si; shl ecx, 3
      // 0x430ff6: fld dword [ecx+0x488158]
      let eax: any = ro_i32(0x48814c + ecx);                   // 0x430ffc..0x430fff: edx = [edi+0x18]; mov eax, [ecx+0x48814c]
      let edx: any = (this.field_0x18 - eax) | 0;               // 0x431005: sub edx, eax
      // 0x431007..0x43100d: [ebp-8] = edx; fild [ebp-8]; fmulp st(1), st
      let st0: any = mul(fromDouble(ro_f32(0x488158 + ecx)), fromInt32(edx));
      edx = (ro_i32(0x488154 + ecx) - eax) | 0;           // 0x43100f..0x431015: mov edx, [ecx+0x488154]; sub edx, eax
      st0 = div(st0, fromInt32(edx));                     // 0x431017..0x43101d: [ebp-8] = edx; fild [ebp-8]; fdivp st(1), st
      st0 = add(st0, fromDouble(ro_f32(0x488150 + ecx))); // 0x43101f..0x431025: fld dword [ecx+0x488150]; faddp st(1), st
      incomeHeatOut.set(toFloat32(st0));                             // 0x431027..0x43102a: ecx = [ebp+8]; fstp dword [ecx]
      si = 0;                                             // 0x43102c: xor esi, esi
      ecx = this.field_0xa4[4];                            // 0x43102e: mov ecx, [edi+0xb4] (= field_0xa4[4])
      if (ecx > ro_i32(0x488184)) {                       // 0x431034..0x43103a: cmp ecx, [0x488184]; jle 0x431052 (signed)
        // 0x43103c: lea edx, [edi+0xb4] (register-local compare base)
        do {
          si = i16(si + 1);                               // 0x431042: inc si
          ecx = ro_i32(0x488184 + (i16(si) << 3));        // 0x431044..0x431047: movsx ecx, si; mov ecx, [8*ecx+0x488184]
        } while (ecx < this.field_0xa4[4]);                // 0x43104e..0x431050: cmp ecx, [edx]; jl 0x431042 (signed)
      }
      ecx = i16(si) << 3;                                 // 0x431052..0x431055: movsx ecx, si; shl ecx, 3
      // 0x431058: fld dword [ecx+0x488188]
      eax = ro_i32(0x48817c + ecx);                       // 0x43105e..0x431064: edx = [edi+0xb4]; mov eax, [ecx+0x48817c]
      edx = (this.field_0xa4[4] - eax) | 0;                // 0x43106a: sub edx, eax
      // 0x43106c..0x431072: [ebp-8] = edx; fild [ebp-8]; fmulp st(1), st
      st0 = mul(fromDouble(ro_f32(0x488188 + ecx)), fromInt32(edx));
      edx = (ro_i32(0x488184 + ecx) - eax) | 0;           // 0x431074..0x43107a: mov edx, [ecx+0x488184]; sub edx, eax
      st0 = div(st0, fromInt32(edx));                     // 0x43107c..0x431082: [ebp-8] = edx; fild [ebp-8]; fdivp st(1), st
      st0 = add(st0, fromDouble(ro_f32(0x488180 + ecx))); // 0x431084..0x43108a: fld dword [ecx+0x488180]; faddp st(1), st
      policeReliefOut.set(toFloat32(st0));                             // 0x43108c..0x43108f: ecx = [ebp+0xc]; fstp dword [ecx]
      return eax;                                         // 0x431096: ret 8 (eax = [ecx+0x48817c] from 0x431064)
    }

    // Port of sub_4310a0 — PseudoC-result/sub_4310a0.c; ghidra fcn.004310a0.c (absent); disasm 0x4310a0
    // vtable slot +0xb8 (requirement check): thiscall (this, s0 = requirement index), ret 4 (0x4310f3).
    // Table 0x488268: 12-byte entries {+0 int16 category, +4 int32 min level, +8 float min points}.
    /** True if bribe total and favour points for the action's body meet table 0x488268. */
    hasFavoursFor(actionId: any): any {
      const eax_1 = Math.imul(actionId, 0xc);                  // 0x4310ac..0x4310ae: mov eax, esi; imul eax, eax, 0xc
      const ecx = ro_i32(0x48826c + eax_1);               // 0x4310b1: mov ecx, [eax+0x48826c]
      const edx = ro_i16(0x488268 + eax_1);               // 0x4310b7: movsx edx, word [eax+0x488268]
      // 0x4310c1: lea edx, [ebx+4*edx]
      // UNVERIFIED: no range check in the original (literal index, §7b). Rows 0..0x35 of 0x488268 (0x488268..0x4884ef)
      // all hold category 1..4, inside the 5-element arrays; only an s0 > 0x35 (the bytes from 0x4884f0 on are other
      // data) would index past field_0xa4 / field_0xb8.
      let eax: any;
      if (ecx > this.field_0xa4[edx]) {                    // 0x4310c4..0x4310ca: cmp ecx, [edx+0xa4]; jg 0x4310df (signed)
        eax = 0;                                          // 0x4310df: xor eax, eax
      } else {
        // 0x4310cc..0x4310dd: fld dword [eax+0x488270]; fld dword [edx+0xb8]; fcompp (st0 = points vs st1 = table);
        // fnstsw ax; sahf; jae 0x4310e3 (CF = C0 clear)
        const sw = fcomSW(fromDouble(this.field_0xb8[edx]), fromDouble(ro_f32(0x488270 + eax_1)));
        if ((sw & 0x100) === 0) {
          eax = 1;                                        // 0x4310e3: mov eax, 1
        } else {
          eax = 0;                                        // 0x4310df: xor eax, eax
        }
      }
      // 0x4310e8..0x4310ed: cmp eax, 1; sbb eax, eax; inc eax
      const cf = ult(eax, 1) ? 1 : 0;
      eax = ((0 - cf) + 1) | 0;
      return eax;                                         // 0x4310f3: ret 4
    }

    // Port of sub_4310f6 — PseudoC-result/sub_4310f6.c; ghidra fcn.004310f6.c (absent); disasm 0x4310f6
    // vtable slot +0xbc: thiscall (this, s0 = requirement index), ret 4. If vt+0xb8 passes, subtract the table's
    // points from +0xb8[category] and return 1; else 0.
    /** If requirements met, subtract the action's favour-point cost and return 1; else 0. */
    spendFavoursFor(actionId: any): any {
      // 0x431100..0x43110d: push esi; ecx = ebx; call [vt+0xb8]; test eax, eax; je 0x43113a
      if (this.hasFavoursFor(actionId) !== 0) {
        const ecx = Math.imul(actionId, 0xc);                  // 0x43110f..0x431111: mov ecx, esi; imul ecx, ecx, 0xc
        const st0 = fromDouble(ro_f32(0x488270 + ecx));   // 0x431114: fld dword [ecx+0x488270]
        const edx = ro_i16(0x488268 + ecx);               // 0x43111a: movsx edx, word [ecx+0x488268]
        // 0x431121..0x431128: fsubr dword [ebx+4*edx+0xb8] (st0 = m - st0); fstp dword [ebx+4*edx+0xb8]
        // UNVERIFIED: no range check in the original (literal index, §7b). Rows 0..0x35 of 0x488268 all hold category
        // 1..4 (inside the 5-element field_0xb8); only an s0 > 0x35 would index past it.
        this.field_0xb8[edx] = toFloat32(sub(fromDouble(this.field_0xb8[edx]), st0));
        return 1;                                         // 0x43112f: mov eax, 1
      }
      return 0;                                           // 0x43113a: xor eax, eax
    }

    // Port of sub_431142 — PseudoC-result/sub_431142.c; ghidra fcn.00431142.c (absent); disasm 0x431142
    // vtable slot +0xdc (set relation): thiscall (this, s0 = other player, s1 = value), ret 8.
    // Table +0x130: 16 entries {+0 int16 id, +4 int32 value}, keyed by the other player's vt+8 id.
    // Return: on the NULL path eax is never written (stale); on every other path eax = the vt+8 result
    // (no instruction after 0x431156 writes eax).
    /** Store the relation value toward another player in the 16-entry table. */
    setRelation(otherPlayer: any, relation: any): any {
      let bx: any = 0;                                         // 0x43114a: xor ebx, ebx
      if (otherPlayer === 0) {                                     // 0x43114c..0x43114f: cmp [ebp+8], ebx; je 0x431180
        return; // eax not set: original returns caller's stale eax (0x431184: ret 8)
      }
      const edi = otherPlayer.vt8();                     // 0x431151..0x431159: ecx = [ebp+8]; call [vt+0x8]; mov edi, eax
      // 0x43115b..0x431162: cmp word [esi+0x130], bx; jne 0x431187
      if (lo16u(this.field_0x130[0].field_0x0) !== 0) {
        for (;;) {
          // 0x431187..0x431195: movsx ecx, bx; mov cx, word [esi+8*ecx+0x130]; cmp cx, di; je 0x4311af
          if (lo16u(this.field_0x130[i16(bx)].field_0x0) === lo16u(edi)) {
            // 0x4311af..0x4311b5: ecx = [ebp+0xc]; movsx edx, bx; mov [esi+8*edx+0x134], ecx
            this.field_0x130[i16(bx)].field_0x4 = relation | 0;
            return edi;                                   // 0x4311c0: ret 8 (eax = vt+8 result)
          }
          bx = (bx + 1) & 0xffff;                         // 0x431197: inc bx
          // 0x431199..0x4311a5: movsx ecx, bx; cmp word [esi+8*ecx+0x130], 0; je 0x431164
          // UNVERIFIED: original reads past the end of field_0x130 here when bx == 0x10: the word at +0x1b0, i.e.
          // the low word of field_0x1b0[0] (CPtr). Both outcomes of that compare reach 0x431164 (je, or
          // 0x4311a7 cmp bx, 0x10; jb not taken; jmp 0x431164), so only the read itself is modelled.
          const w = (bx === 0x10) ? lo16u(this.field_0x1b0[0].field_0x0) : lo16u(this.field_0x130[i16(bx)].field_0x0);
          if (w === 0) break;
          if (!(bx < 0x10)) break;                        // 0x4311a7..0x4311ad: cmp bx, 0x10; jb 0x431187; jmp 0x431164
        }
      }
      // 0x431164..0x431168: cmp bx, 0x10; jae 0x431180 (unsigned)
      if (bx < 0x10) {
        // 0x43116a..0x43117a: movsx ecx, bx; lea ecx, [esi+8*ecx]; mov word [ecx+0x130], di; mov [ecx+0x134], [ebp+0xc]
        this.field_0x130[i16(bx)].field_0x0 = lo16s(edi);
        this.field_0x130[i16(bx)].field_0x4 = relation | 0;
      }
      return edi;                                         // 0x431184: ret 8 (eax = vt+8 result on this path)
    }

    // Port of sub_4311c3 — PseudoC-result/sub_4311c3.c; ghidra fcn.004311c3.c (absent); disasm 0x4311c3
    // vtable slot +0xe0 (get relation): thiscall (this, s0 = other player), ret 4.
    // Returns 3 for NULL, 0 for self, the stored value if present, 1 if absent.
    /** Return relation toward another player: 3 for none, 0 for self, stored or 1. */
    getRelation(otherPlayer: any): any {
      let bx: any = 0;                                         // 0x4311cb: xor ebx, ebx
      if (otherPlayer === 0) {                                     // 0x4311cd..0x4311d0: cmp [ebp+8], ebx; jne 0x4311de
        return 0x3;                                       // 0x4311d2: mov eax, 3
      }
      if (otherPlayer === this) {                                   // 0x4311de..0x4311e3: ecx = [ebp+8]; cmp ecx, esi; jne 0x4311ee
        return 0;                                         // 0x4311e5: xor eax, eax
      }
      const edi = otherPlayer.getObjectId();                     // 0x4311ee..0x4311f6: ecx = [ebp+8]; call [vt+0x8]; mov edi, eax
      // 0x4311f8..0x4311ff: cmp word [esi+0x130], bx; jne 0x43120d
      if (lo16u(this.field_0x130[0].field_0x0) === 0) {
        return 0x1;                                       // 0x431201: mov eax, 1
      }
      for (;;) {
        // 0x43120d..0x43121d: movsx ecx, bx; lea ecx, [esi+8*ecx]; mov dx, word [ecx+0x130]; cmp dx, di; jne 0x43122c
        if (lo16u(this.field_0x130[i16(bx)].field_0x0) === lo16u(edi)) {
          return this.field_0x130[i16(bx)].field_0x4;      // 0x43121f: mov eax, [ecx+0x134]
        }
        bx = (bx + 1) & 0xffff;                           // 0x43122c: inc bx
        // 0x43122e..0x43123a: movsx ecx, bx; cmp word [esi+8*ecx+0x130], 0; je 0x431201
        // UNVERIFIED: original reads past the end of field_0x130 here when bx == 0x10: the word at +0x1b0, i.e.
        // the low word of field_0x1b0[0] (CPtr). Both outcomes of that compare reach 0x431201 (je, or
        // 0x43123c cmp bx, 0x10; jb not taken; jmp 0x431201), so only the read itself is modelled.
        const w = (bx === 0x10) ? lo16u(this.field_0x1b0[0].field_0x0) : lo16u(this.field_0x130[i16(bx)].field_0x0);
        if (w === 0) {
          return 0x1;                                     // 0x431201: mov eax, 1
        }
        if (!(bx < 0x10)) {                               // 0x43123c..0x431240: cmp bx, 0x10; jb 0x43120d
          return 0x1;                                     // 0x431242: jmp 0x431201
        }
      }
    }

    // Port of sub_431244 — PseudoC-result/sub_431244.c; ghidra fcn.00431244.c (absent); disasm 0x431244
    // vtable slot +0xcc (business-type availability test); thiscall (this, s0 = business index), ret 4 (0x4313c3).
    /** True if the player's favours allow opening this business type at its wealth level. */
    canOpenBusiness(businessType: any): any {
      // 0x431250..0x431255: mov ecx, esi; imul edx, ecx, 0x30; lea ebx, [edx+0x4862dc]
      const edx = Math.imul(businessType, 0x30);
      const ebx = (edx + 0x4862dc) | 0;     // VA of the table dword (read-only image table, _globals.md 0x4862dc)
      const var_4 = edx;                    // 0x43125e: mov [ebp-0x4], edx
      let ecx: any;
      L: {
        // 0x43125b..0x431261: cmp dword [ebx], 0; jne 0x431274
        if (ro_i32(ebx) === 0) {
          // 0x431263..0x43126e: push ecx (= esi); call sub_4212c2; add esp, 4; test eax, eax; je 0x4313b2
          if (sub_4212c2(businessType) === 0) { ecx = 1; break L; }
        }
        // 0x431274..0x431277: cmp dword [ebx], 0; jne 0x43129b
        // 0x431279..0x431285: push esi; call sub_4212c2; add esp, 4; cmp eax, 1; jne 0x43129b
        // 0x431287..0x431295: push 0x23; ecx = edi; call [vt+0xb8]; test eax, eax; jne 0x4313b2
        if (ro_i32(ebx) === 0 && sub_4212c2(businessType) === 1 && this.hasFavoursFor(0x23) !== 0) { ecx = 1; break L; }
        // 0x43129b..0x4312bc: [ebx] == 0, sub_4212c2 == 2, vt+0xb8(0x28)
        if (ro_i32(ebx) === 0 && sub_4212c2(businessType) === 2 && this.hasFavoursFor(0x28) !== 0) { ecx = 1; break L; }
        // 0x4312c2..0x4312e6: mov ecx, 1; cmp [ebx], ecx; jne; sub_4212c2 == 0 (test eax, eax; jne); vt+0xb8(0x25)
        if (ro_i32(ebx) === 1 && sub_4212c2(businessType) === 0 && this.hasFavoursFor(0x25) !== 0) { ecx = 1; break L; }
        // 0x4312ec..0x43130d: [ebx] == 1, sub_4212c2 == 1, vt+0xb8(0x2a)
        if (ro_i32(ebx) === 1 && sub_4212c2(businessType) === 1 && this.hasFavoursFor(0x2a) !== 0) { ecx = 1; break L; }
        // 0x431313..0x431334: [ebx] == 1, sub_4212c2 == 2, vt+0xb8(0x30)
        if (ro_i32(ebx) === 1 && sub_4212c2(businessType) === 2 && this.hasFavoursFor(0x30) !== 0) { ecx = 1; break L; }
        // 0x431336..0x43135a: mov ecx, 2; cmp [ebx], ecx; sub_4212c2 == 0; vt+0xb8(0x2e)
        if (ro_i32(ebx) === 2 && sub_4212c2(businessType) === 0 && this.hasFavoursFor(0x2e) !== 0) { ecx = 1; break L; }
        // 0x43135c..0x43137d: [ebx] == 2, sub_4212c2 == 1, vt+0xb8(0x33)
        if (ro_i32(ebx) === 2 && sub_4212c2(businessType) === 1 && this.hasFavoursFor(0x33) !== 0) { ecx = 1; break L; }
        // 0x43137f..0x4313a0: [ebx] == 2, sub_4212c2 == 2, vt+0xb8(0x1f)
        if (ro_i32(ebx) === 2 && sub_4212c2(businessType) === 2 && this.hasFavoursFor(0x1f) !== 0) { ecx = 1; break L; }
        // 0x4313a2..0x4313ac: mov ecx, [ebp-0x4]; cmp dword [ecx+0x4862c8], 5; je 0x4313b2
        if (ro_i32(0x4862c8 + var_4) === 5) { ecx = 1; break L; }
        ecx = 0;                            // 0x4313ae..0x4313b0: xor ecx, ecx; jmp 0x4313b7
      }
      // 0x4313b7..0x4313bc: cmp ecx, 1; sbb eax, eax; inc eax  (eax = ecx <u 1 ? 0 : 1)
      return ult(ecx, 1) ? 0 : 1;
    }

    // Port of sub_4313c6 — PseudoC-result/sub_4313c6.c; ghidra fcn.004313c6.c (absent); disasm 0x4313c6
    // vtable slot +0xd0 (per business type constant); ecx is never read but taken first (§7a Q1;
    // _abi.json vslot_ecx_added); s0 = business index; ret 4.
    /** Return the favour-point constant required for a business type and level. */
    getBusinessPolicePoints(businessType: any): any {
      // 0x4313cd..0x4313d9: mov eax, ebx; imul ecx, eax, 0x30; cmp dword [ecx+0x4862dc], 0; jne 0x4313f9
      // 0x4313db..0x4313e7: push eax; call sub_4212c2; add esp, 4; cmp eax, 1; jne 0x4313f9
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 0 && sub_4212c2(businessType) === 1) {
        // 0x4313e9: fld dword [0x488414] (ro float32 1.0); 0x4313ef: call sub_469efb (ftol, chop)
        return sub_469efb(fromDouble(ro_f32(0x488414)));
      }
      // 0x4313f9..0x431413: table == 0, sub_4212c2 == 2
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 0 && sub_4212c2(businessType) === 2) {
        return sub_469efb(fromDouble(ro_f32(0x488450)));   // 0x431415..0x43141b: fld dword [0x488450] (20.0); ftol
      }
      // 0x431425..0x43143e: table == 1, sub_4212c2 == 0 (test eax, eax; jne)
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 1 && sub_4212c2(businessType) === 0) {
        return sub_469efb(fromDouble(ro_f32(0x48842c)));   // 0x431440..0x431446: fld dword [0x48842c] (6.0); ftol
      }
      // 0x431450..0x431472: mov edx, 1; table == edx; mov ecx, 1; sub_4212c2 == ecx
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 1 && sub_4212c2(businessType) === 1) {
        return sub_469efb(fromDouble(ro_f32(0x488468)));   // 0x431474..0x43147a: fld dword [0x488468] (30.0); ftol
      }
      // 0x431484..0x43149e: table == 1, sub_4212c2 == 2
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 1 && sub_4212c2(businessType) === 2) {
        return sub_469efb(fromDouble(ro_f32(0x4884b0)));   // 0x4314a0..0x4314a6: fld dword [0x4884b0] (40.0); ftol
      }
      // 0x4314b0..0x4314c9: table == 2, sub_4212c2 == 0
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 2 && sub_4212c2(businessType) === 0) {
        return sub_469efb(fromDouble(ro_f32(0x488498)));   // 0x4314cb..0x4314d1: fld dword [0x488498] (30.0); ftol
      }
      // 0x4314db..0x4314f5: table == 2, sub_4212c2 == 1
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 2 && sub_4212c2(businessType) === 1) {
        return sub_469efb(fromDouble(ro_f32(0x4884d4)));   // 0x4314f7..0x4314fd: fld dword [0x4884d4] (100.0); ftol
      }
      // 0x431507..0x431529: mov edx, 2; table == edx; mov ecx, 2; sub_4212c2 == ecx
      if (ro_i32(0x4862dc + Math.imul(businessType, 0x30)) === 2 && sub_4212c2(businessType) === 2) {
        return sub_469efb(fromDouble(ro_f32(0x4883e4)));   // 0x43152b..0x431531: fld dword [0x4883e4] (100.0); ftol
      }
      return 0;                             // 0x43153b: xor eax, eax
    }

    // Port of sub_431542 — PseudoC-result/sub_431542.c (jump table unresolved); ghidra fcn.00431542.c (absent);
    // disasm 0x431542..0x431df2. vtable slot +0xd4 (timed events, Players.md §1 slot map); fastcall (this),
    // plain ret. _abi.json returns "none". The jump-table case bodies (table 0x4887f4) are ported inline.
    /** Fire periodic favour-unlocked effects (intel reports, conversions) whose intervals have elapsed. */
    runTimedSkillEffects(): any {
      // Stack temporaries (decision X2 / X3: CPtr locals are nested { field_0x0 } objects)
      const var_674 = zeroInit({}, 'CPtr'); // [ebp-0x674]
      const var_670 = zeroInit({}, 'CPtr'); // [ebp-0x670]
      const var_66c = zeroInit({}, 'CPtr'); // [ebp-0x66c]
      const var_668 = zeroInit({}, 'CPtr'); // [ebp-0x668]
      const var_664 = zeroInit({}, 'CPtr'); // [ebp-0x664]
      const var_660 = zeroInit({}, 'CPtr'); // [ebp-0x660]
      const var_28 = zeroInit({}, 'CPtr');  // [ebp-0x28]
      const var_24 = zeroInit({}, 'CPtr');  // [ebp-0x24]
      // char[0x100] stack buffers: [ebp-0x654], [ebp-0x554], [ebp-0x450], [ebp-0x340], [ebp-0x238], [ebp-0x128]
      // UNVERIFIED: original can overflow these 0x100-byte buffers here (X8, unbounded sprintf with names).
      const var_654 = new Int8Array(0x100);
      const var_554 = new Int8Array(0x100);
      const var_450 = new Int8Array(0x100);
      const var_340 = new Int8Array(0x100);
      const var_238 = new Int8Array(0x100);
      const var_128 = new Int8Array(0x100);
      const var_134 = localRef(0);          // [ebp-0x134] float out-param of vt+0xa4
      // 0x431550: mov word [ebp-0x678], 7 (int16 loop counter); 0x431559..0x431565: [ebp-0x18] = &this->field_0x8,
      // [ebp-0x14] = &this->field_0x1b0 (register-local; world is reloaded from field_0x8 below)
      let var_678: any = 7;
      do {
        // 0x431568..0x431575: movsx eax, word [ebp-0x678]; [ebp-0x10] = eax; shl eax, 2; lea ebx, [eax+0x4887b4]
        const var_10 = var_678;
        const var_c = var_10 << 2;          // 0x431581: mov [ebp-0xc], eax
        const ebx_p = 0x4887b4 + var_c;     // VA of the event-code entry (read-only int32[8] 0x4887b4)
        // 0x43157b..0x43158c: push dword [ebx]; ecx = esi; call [vt+0xb8]; test eax, eax; je 0x431beb
        if (this.hasFavoursFor(ro_i32(ebx_p)) !== 0) {
          let fire: any;
          // 0x431592..0x43159f: push -1; lea ecx, [ebp-0x674]; call sub_402cb0 (ret 4); push dword [eax]
          const s1_a = sub_402cb0(var_674, -1).field_0x0;
          // 0x4315a1..0x4315ad: eax = [ebp-0xc] + esi + 0x1b0 (= &this->field_0x1b0[i]); push dword [eax]; [ebp-0x4] = eax
          const var_4 = this.field_0x1b0[var_10];
          // 0x4315b0..0x4315ba: call sub_432dc0 (cdecl); add esp, 8; test eax, eax; jne 0x431618
          if (sub_432dc0(var_4.field_0x0, s1_a) !== 0) {
            fire = true;
          } else {
            // 0x4315bc..0x4315cb: lea eax, [ebp-0x66c]; push eax; ecx = [esi+8]; call sub_43c150 (ret 4); push dword [eax]
            // (this dword stays on the stack as sub_420b10's 2nd cdecl arg, cleaned at 0x43160d)
            const s1_now = this.field_0x8.copyGameTimeTo(var_66c).field_0x0;
            let eax: any = sub_420b20();         // 0x4315cd: call sub_420b20 (no inputs)
            // 0x4315d2..0x4315dd: ecx = [ebp-0x10]; movsx ecx, word [2*ecx+0x4887d4] (read-only int16[8]); mul ecx
            const ecx = ro_i16(0x4887d4 + 2 * var_10);
            eax = Math.imul(eax, ecx) >>> 0;  // mul: low dword of the unsigned product
            // 0x4315df..0x4315eb: push eax; lea ecx, [ebp-0x670]; call sub_402cb0 (ret 4); push dword [eax]
            const s1_b = sub_402cb0(var_670, eax).field_0x0;
            // 0x4315ed..0x4315f7: eax = [ebp-0x4]; push dword [eax]; call sub_402d20 (cdecl); add esp, 8
            eax = sub_402d20(var_4.field_0x0, s1_b);
            // 0x4315fa..0x431606: push eax; lea ecx, [ebp-0x668]; call sub_402cb0 (ret 4); push dword [eax]
            const s0_c = sub_402cb0(var_668, eax).field_0x0;
            // 0x431608..0x431612: call sub_420b10 (cdecl, s1 = the dword pushed at 0x4315cb); add esp, 8;
            // test eax, eax; je 0x431beb
            fire = sub_420b10(s0_c, s1_now) !== 0;
          }
          if (fire) {
            // ---- 0x431618 ----
            // 0x431618..0x431629: lea eax, [ebp-0x664]; push eax; ecx = *[ebp-0x18] (world); call sub_43c150; push dword [eax]
            const s1_d = this.field_0x8.copyGameTimeTo(var_664).field_0x0;
            // 0x43162b..0x431638: lea eax, [ebp-0x660]; push eax; ecx = [ebp-0xc] + [ebp-0x14] (&field_0x1b0[i]);
            // call sub_420a90 (ret 8)
            sub_420a90(this.field_0x1b0[var_10], var_660, s1_d);
            // 0x43163d..0x43163f: mov ebx, [ebx]; sub ebx, 7
            const ebx_i = (ro_i32(ebx_p) - 7) | 0;
            if (ugt(ebx_i, 8)) {            // 0x431642..0x431645: cmp ebx, 8; ja 0x431c00 (unsigned)
              return;                       // eax not set: original returns caller's stale eax
            }
            // 0x43164b: jmp dword [4*ebx + 0x4887f4] (read-only jump table, contents in the file header)
            switch (ro_u32(0x4887f4 + 4 * ebx_i)) {
              case 0x431652: {
                // ---- 0x431652 (code 7) ----
                // 0x431652..0x43165c: push 2; ecx = [esi+8]; call sub_43aef0 (ret 4); mov ebx, eax
                const ebx_l = this.field_0x8.getCategoryList(2);
                // 0x43165e..0x43166a: lea ecx, [ebx+4] (CList inside the CObList); call sub_414d80; cmp ax, 1; je 0x431c00
                if (lo16u(sub_414d80(ebx_l.field_0x4)) === 1) {
                  return;                   // eax not set: original returns caller's stale eax
                }
                let var_65a: any = 0;            // 0x431670..0x431672: xor ecx, ecx; mov word [ebp-0x65a], cx
                let edi: any = 0;                // 0x431679: xor edi, edi
                // 0x43167b..0x431688: call sub_46a388 (CRT clock(), crt-library.md: GetTickCount - startup tick); mov ecx, 0x14; cdq; idiv ecx; add edx, ecx
                const edx = ((sub_46a388() | 0) % 0x14 + 0x14) | 0;
                const var_65c = i16(edx);   // 0x43168a: mov word [ebp-0x65c], dx
                // 0x431691..0x431696: xor ecx, ecx; cmp dx, cx; jg 0x431c07 (signed 16-bit)
                if (var_65c > 0) {
                  do {
                    // ---- 0x431c07 ----
                    if (edi === 0) {        // 0x431c07..0x431c09: test edi, edi; jne 0x431c19
                      edi = ebx_l.vt0(4, 0);   // 0x431c0b..0x431c15: push 0; push 4; ecx = ebx; call [edx]; mov edi, eax
                    } else {
                      edi = ebx_l.vt0(5, 0);   // 0x431c19..0x431c23: push 0; push 5; ecx = ebx; call [edx]; mov edi, eax
                    }
                    // 0x431c25..0x431c2d: test edi, edi; je; cmp edi, esi; je; inc word [ebp-0x65a]
                    if (edi !== 0 && edi !== this) {
                      var_65a = i16(var_65a + 1);
                    }
                    // 0x431c34..0x431c42: mov cx, word [ebp-0x65a]; cmp cx, word [ebp-0x65c]; jl 0x431c07 (signed)
                  } while (var_65a < var_65c);
                  // 0x431c44: jmp 0x43169c
                }
                // ---- 0x43169c ----
                // 0x43169c..0x4316b4: push 0; push 4; push 0; ecx = [esi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx]);
                // mov ecx, eax; [ebp-0x658] = ecx; call [edx]
                const var_658 = this.field_0x8.getCategoryList(0);
                let ebx: any = var_658.vt0(4, 0);
                if (ebx === 0) {            // 0x4316b6..0x4316ba: mov ebx, eax; test ebx, ebx; je 0x431c00
                  return;                   // eax not set: original returns caller's stale eax
                }
                for (;;) {
                  // ---- 0x4316c0 ----
                  // 0x4316c0..0x4316c8: ecx = ebx; call [vt+0x0]; test eax, eax; jne 0x431727
                  // 0x4316ca..0x4316d6: call [vt+0x190]; test eax, eax; je 0x431727
                  // 0x4316d8..0x4316e1: call [vt+0x78]; cmp eax, edi; jne 0x431727
                  if (ebx.vt0() === 0 && ebx.vt190() !== 0 && ebx.vt78() === edi) {
                    // 0x4316e3..0x4316f3: call [vt+0x78]; ecx = eax; call [vt+0x54]; test eax, eax; je 0x431727
                    const o = ebx.vt78();
                    // 0x4316f5..0x431706: ecx = ebx; call [vt+0xe4]; mov ecx, 1; cmp eax, ecx; je 0x431727
                    if (o.vt54() !== 0 && ebx.vte4() !== 1) {
                      // 0x431708..0x431721: call [vt+0x78]; push eax; ecx = esi; call [vt+0xe0]; cmp eax, 1; je 0x431c49
                      if (this.getRelation(ebx.vt78()) === 1) {
                        // ---- 0x431c49 ----
                        // 0x431c49..0x431c4d: push 0; push 0x15; call sub_408a92 (cleaned at 0x431c9e)
                        sub_408a92(0x15, 0);
                        ebx.updateRelation();  // 0x431c52..0x431c56: ecx = ebx; call [vt+0xe0]
                        const esi_o = ebx.vt78();    // 0x431c5c..0x431c63: call [vt+0x78]; mov esi, eax
                        const name = esi_o.vt74(); // 0x431c65..0x431c6c: call [vt+0x74]; push eax
                        // 0x431c6d..0x431c76: push 9; push 0x14; ecx = 0x4a0cc0; call sub_467000 (ret 8)
                        const fmt = sub_467000(G.data_4a0cc0, 0x14, 9);
                        // 0x431c7b..0x431c83: push eax; lea ecx, [ebp-0x654]; push ecx; call sub_46956c (sprintf)
                        sub_46956c(var_654, fmt, name);
                        // 0x431c88..0x431c93: lea ecx, [ebp-0x654]; push ecx; ecx = ebx; call [vt+0x60] (pops 0)
                        const pos = ebx.vt60();
                        // 0x431c96..0x431c9e: push eax; push 0; call sub_408a70; add esp, 0x20 (8 slots: its 3 pushes,
                        // sprintf's 3 leftover slots buf/fmt/name and sub_408a92's 0x15/0 — stack-sharing, §7a)
                        sub_408a70(0, pos, var_654, var_654, fmt, name, 0x15, 0);
                        return;             // 0x431ca1..0x431ca7; eax not set: original returns caller's stale eax
                      }
                    }
                  }
                  // 0x431727..0x431733: push 0; push 5; ecx = [ebp-0x658]; call [edx]
                  ebx = var_658.vt0(5, 0);
                  if (ebx === 0) {          // 0x431735..0x431739: mov ebx, eax; test ebx, ebx; je 0x431c00
                    return;                 // eax not set: original returns caller's stale eax
                  }
                  // 0x43173f: jmp 0x4316c0
                }
              }
              case 0x431744: {
                // ---- 0x431744 (code 8) ----
                // 0x431744..0x43174d: push 0; push 4; push 2; ecx = [esi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
                const edi = this.field_0x8.getCategoryList(2);   // 0x431752: mov edi, eax
                let ebx: any = edi.vt0(4, 0);       // 0x431754..0x43175a: ecx = edi; call [edx]; mov ebx, eax
                sub_408a92(0x15, 0);        // 0x43175c..0x431765: push 0; push 0x15; call sub_408a92; add esp, 8
                if (ebx === 0) {            // 0x431768..0x43176a: test ebx, ebx; je 0x431c00
                  return;                   // eax not set: original returns caller's stale eax
                }
                for (;;) {
                  // ---- 0x431770 ----
                  // 0x431770..0x43177d: cmp ebx, esi; je 0x4317d6; ecx = ebx; call [vt+0x54]; test eax, eax; je 0x4317d6
                  if (ebx !== this && ebx.vt54() !== 0) {
                    // 0x43177f..0x431785: mov ecx, [0x4887e4] (read-only dword 0xffffffff); mov [ebp-0x454], ecx
                    const var_454 = ro_i32(0x4887e4);
                    // 0x43178b..0x431798: ecx = ebx; call [vt+0x60]; push eax; call sub_408ad0; add esp, 4
                    const eax_s = sub_408ad0(ebx.vt60());
                    // 0x43179b: push eax; 0x43179c..0x4317a3: ecx = ebx; call [vt+0x74]; push eax
                    const name = ebx.vt74();
                    // 0x4317a4..0x4317ad: push 0xa; push 0x14; ecx = 0x4a0cc0; call sub_467000 (ret 8)
                    const fmt = sub_467000(G.data_4a0cc0, 0x14, 0xa);
                    // 0x4317b2..0x4317ba: push eax; lea ecx, [ebp-0x554]; push ecx; call sub_46956c (sprintf)
                    sub_46956c(var_554, fmt, name, eax_s);
                    // 0x4317bf..0x4317d3: lea ecx, [ebp-0x554]; push ecx; push [ebp-0x454]; push 0; call sub_408a70;
                    // add esp, 0x1c (7 slots incl. sprintf's 4 leftover slots — stack-sharing, §7a)
                    sub_408a70(0, var_454, var_554, var_554, fmt, name, eax_s);
                  }
                  // 0x4317d6..0x4317de: push 0; push 5; ecx = edi; call [edx]
                  ebx = edi.vt0(5, 0);
                  if (ebx === 0) {          // 0x4317e0..0x4317e4: mov ebx, eax; test ebx, ebx; je 0x431c00
                    return;                 // eax not set: original returns caller's stale eax
                  }
                  // 0x4317ea: jmp 0x431770
                }
              }
              case 0x4317ec: {
                // ---- 0x4317ec (code 9) ----
                // 0x4317ec..0x4317f5: push 0; push 4; push 2; ecx = [esi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
                const edi = this.field_0x8.getCategoryList(2);   // 0x4317fa: mov edi, eax
                let ebx: any = edi.vt0(4, 0);       // 0x4317fc..0x431802: ecx = edi; call [edx]; mov ebx, eax
                sub_408a92(0x15, 0);        // 0x431804..0x43180d: push 0; push 0x15; call sub_408a92; add esp, 8
                if (ebx === 0) {            // 0x431810..0x431812: test ebx, ebx; je 0x431c00
                  return;                   // eax not set: original returns caller's stale eax
                }
                for (;;) {
                  // ---- 0x431818 ----
                  // 0x431818..0x431825: cmp ebx, esi; je 0x43187e; call [vt+0x54]; test eax, eax; je 0x43187e
                  if (ebx !== this && ebx.vt54() !== 0) {
                    // 0x431827..0x43182d: mov ecx, [0x4887e8] (read-only dword 0xffffffff); mov [ebp-0x350], ecx
                    const var_350 = ro_i32(0x4887e8);
                    // 0x431833..0x431840: ecx = ebx; call [vt+0x64]; push eax; call sub_408ad0; add esp, 4
                    const eax_s = sub_408ad0(ebx.vt64());
                    // 0x431843: push eax; 0x431844..0x43184b: ecx = ebx; call [vt+0x74]; push eax
                    const name = ebx.vt74();
                    // 0x43184c..0x431855: push 0xb; push 0x14; ecx = 0x4a0cc0; call sub_467000 (ret 8)
                    const fmt = sub_467000(G.data_4a0cc0, 0x14, 0xb);
                    // 0x43185a..0x431862: push eax; lea ecx, [ebp-0x450]; push ecx; call sub_46956c (sprintf)
                    sub_46956c(var_450, fmt, name, eax_s);
                    // 0x431867..0x43187b: lea ecx, [ebp-0x450]; push ecx; push [ebp-0x350]; push 0; call sub_408a70;
                    // add esp, 0x1c (7 slots incl. sprintf's 4 leftover slots — stack-sharing, §7a)
                    sub_408a70(0, var_350, var_450, var_450, fmt, name, eax_s);
                  }
                  // 0x43187e..0x431886: push 0; push 5; ecx = edi; call [edx]
                  ebx = edi.vt0(5, 0);
                  if (ebx === 0) {          // 0x431888..0x43188c: mov ebx, eax; test ebx, ebx; je 0x431c00
                    return;                 // eax not set: original returns caller's stale eax
                  }
                  // 0x431892: jmp 0x431818
                }
              }
              case 0x431894: {
                // ---- 0x431894 (code 10) ----
                // 0x431894..0x43189d: push 0; push 4; push 2; ecx = [esi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [eax])
                const var_34c = this.field_0x8.getCategoryList(2);         // 0x4318a2..0x4318a4: mov ecx, eax; [ebp-0x34c] = ecx
                let var_348: any = var_34c.vt0(4, 0);     // 0x4318aa..0x4318ae: call [eax]; [ebp-0x348] = eax
                sub_408a92(0x15, 0);        // 0x4318b4..0x4318bd: push 0; push 0x15; call sub_408a92; add esp, 8
                if (var_348 === 0) {        // 0x4318c0..0x4318c7: cmp dword [ebp-0x348], 0; je 0x431c00
                  return;                   // eax not set: original returns caller's stale eax
                }
                // 0x4318cd..0x4318d0: lea eax, [esi+8]; mov [ebp-0x1c], eax (&this->field_0x8, only dereferenced below)
                for (;;) {
                  // ---- 0x4318d3 ----
                  const eax_p = var_348;    // 0x4318d3: mov eax, [ebp-0x348]
                  // 0x4318d9..0x4318ea: cmp eax, esi; je 0x431968; ecx = eax; call [vt+0x54]; test eax, eax; je 0x431968
                  if (eax_p !== this && eax_p.vt54() !== 0) {
                    let var_344: any = 0;        // 0x4318ec: mov word [ebp-0x344], 0
                    // 0x4318f5..0x431900: push 0; push 4; push 1; ecx = *[ebp-0x1c] (world); call sub_43aef0
                    // (ret 4; 4 and 0 stay for [edx])
                    const edi = this.field_0x8.getCategoryList(1);         // 0x431905: mov edi, eax
                    let ebx: any = edi.vt0(4, 0);             // 0x431907..0x43190d: ecx = edi; call [edx]; mov ebx, eax
                    if (ebx !== 0) {        // 0x43190f..0x431911: test ebx, ebx; jne 0x431ca8
                      do {
                        // ---- 0x431ca8 ----
                        // 0x431ca8..0x431cb1: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x431cd8
                        // 0x431cb3..0x431cc0: call [vt+0x18c]; cmp eax, 7; je 0x431cd8
                        // 0x431cc2..0x431ccf: call [vt+0x78]; cmp eax, [ebp-0x348]; jne 0x431cd8
                        if (ebx.vt54() !== 0 && ebx.vt18c() !== 7 &&
                            ebx.vt78() === var_348) {
                          var_344 = i16(var_344 + 1);                 // 0x431cd1: inc word [ebp-0x344]
                        }
                        ebx = edi.vt0(5, 0);             // 0x431cd8..0x431ce2: push 0; push 5; ecx = edi; call [edx]
                      } while (ebx !== 0);  // 0x431ce4..0x431ce6: test ebx, ebx; jne 0x431ca8
                      // 0x431ce8: jmp 0x431917
                    }
                    // ---- 0x431917 ----
                    // 0x431917..0x43191c: mov eax, [0x4887ec] (read-only dword 0xffffffff); mov [ebp-0x240], eax
                    const var_240 = ro_i32(0x4887ec);
                    const ecx_n = var_344;  // 0x431922..0x431929: movsx ecx, word [ebp-0x344]; push ecx
                    // 0x43192a..0x431935: ecx = [ebp-0x348]; call [vt+0x74]; push eax
                    const name = var_348.vt74();
                    // 0x431936..0x43193f: push 0xc; push 0x14; ecx = 0x4a0cc0; call sub_467000 (ret 8)
                    const fmt = sub_467000(G.data_4a0cc0, 0x14, 0xc);
                    // 0x431944..0x43194c: push eax; lea eax, [ebp-0x340]; push eax; call sub_46956c (sprintf)
                    sub_46956c(var_340, fmt, name, ecx_n);
                    // 0x431951..0x431965: lea eax, [ebp-0x340]; push eax; push [ebp-0x240]; push 0; call sub_408a70;
                    // add esp, 0x1c (7 slots incl. sprintf's 4 leftover slots — stack-sharing, §7a)
                    sub_408a70(0, var_240, var_340, var_340, fmt, name, ecx_n);
                  }
                  // 0x431968..0x431974: push 0; push 5; ecx = [ebp-0x34c]; call [eax]
                  var_348 = var_34c.vt0(5, 0);
                  if (var_348 === 0) {      // 0x431976..0x43197e: test eax, eax; [ebp-0x348] = eax; je 0x431c00
                    return;                 // eax not set: original returns caller's stale eax
                  }
                  // 0x431984: jmp 0x4318d3
                }
              }
              case 0x431989: {
                // ---- 0x431989 (code 11) ----
                // 0x431989..0x431992: push 0; push 4; push 2; ecx = [esi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
                const edi = this.field_0x8.getCategoryList(2);   // 0x431997: mov edi, eax
                let ebx: any = edi.vt0(4, 0);       // 0x431999..0x43199f: ecx = edi; call [edx]; mov ebx, eax
                sub_408a92(0x15, 0);        // 0x4319a1..0x4319a5: push 0; push 0x15; call sub_408a92 (cleaned at 0x4319be)
                // 0x4319aa..0x4319b8: call sub_46a388 (CRT clock(), crt-library.md: GetTickCount - startup tick); mov ecx, 4; cdq; idiv ecx; inc edx; mov [ebp-0x23c], edx
                const var_23c = ((sub_46a388() | 0) % 4 + 1) | 0;
                if (ebx === 0) {            // 0x4319c1..0x4319c3: test ebx, ebx; je 0x431c00
                  return;                   // eax not set: original returns caller's stale eax
                }
                // 0x4319c9..0x4319d7: movsx ecx, word [ebp-0x23c]; lea ecx, [4*ecx+0x4a139c]; mov [ebp-0x20], ecx
                // (&G.data_4a139c[idx]; dereferenced at 0x431a26 on every iteration)
                const var_20 = lo16s(var_23c);
                for (;;) {
                  // ---- 0x4319da ----
                  // 0x4319da..0x4319e7: cmp ebx, esi; je 0x431a5a; call [vt+0x54]; test eax, eax; je 0x431a5a
                  if (ebx !== this && ebx.vt54() !== 0) {
                    // 0x4319e9..0x4319ef: mov ecx, [0x4887f0] (read-only dword 0xffffffff); mov [ebp-0x138], ecx
                    const var_138 = ro_i32(0x4887f0);
                    // 0x4319f5..0x431a06: push [ebp-0x23c]; lea edx, [ebp-0x134]; push edx; ecx = ebx; call [vt+0xa4]
                    const p = ebx.vta4(var_134, var_23c);
                    // 0x431a0c..0x431a17: fld dword [eax]; fmul dword [0x48879c] (ro float32 100.0); sub esp, 8;
                    // fstp qword [esp] (a double in two stack slots)
                    const dbl = toDouble(mul(fromDouble(p.get()), fromDouble(ro_f32(0x48879c))));
                    const name = ebx.vt74();       // 0x431a1b..0x431a22: ecx = ebx; call [vt+0x74]; push eax
                    const str = G.data_4a139c[var_20];        // 0x431a23..0x431a26: ecx = [ebp-0x20]; push dword [ecx]
                    // 0x431a28..0x431a31: push 0xd; push 0x14; ecx = 0x4a0cc0; call sub_467000 (ret 8)
                    const fmt = sub_467000(G.data_4a0cc0, 0x14, 0xd);
                    // 0x431a36..0x431a3e: push eax; lea ecx, [ebp-0x238]; push ecx; call sub_46956c (sprintf)
                    sub_46956c(var_238, fmt, str, name, dbl);
                    // 0x431a43..0x431a57: lea ecx, [ebp-0x238]; push ecx; push [ebp-0x138]; push 0; call sub_408a70;
                    // add esp, 0x24 (9 slots incl. sprintf's 6 leftover slots; the double is one JS argument — §7a)
                    sub_408a70(0, var_138, var_238, var_238, fmt, str, name, dbl);
                  }
                  // 0x431a5a..0x431a62: push 0; push 5; ecx = edi; call [edx]
                  ebx = edi.vt0(5, 0);
                  if (ebx === 0) {          // 0x431a64..0x431a68: mov ebx, eax; test ebx, ebx; je 0x431c00
                    return;                 // eax not set: original returns caller's stale eax
                  }
                  // 0x431a6e: jmp 0x4319da
                }
              }
              case 0x431a73: {
                // ---- 0x431a73 (code 13) ----
                // 0x431a73..0x431a7d: push 2; ecx = [esi+8]; call sub_43aef0 (ret 4); mov ebx, eax
                const ebx_l = this.field_0x8.getCategoryList(2);
                // 0x431a7f..0x431a8b: lea ecx, [ebx+4]; call sub_414d80; cmp ax, 1; je 0x431c00
                if (lo16u(sub_414d80(ebx_l.field_0x4)) === 1) {
                  return;                   // eax not set: original returns caller's stale eax
                }
                let var_12e: any = 0;            // 0x431a91..0x431a93: xor ecx, ecx; mov word [ebp-0x12e], cx
                let edi: any = 0;                // 0x431a9a: xor edi, edi
                // 0x431a9c..0x431aa9: call sub_46a388 (CRT clock(), crt-library.md: GetTickCount - startup tick); mov ecx, 0x14; cdq; idiv ecx; add edx, ecx
                const edx = ((sub_46a388() | 0) % 0x14 + 0x14) | 0;
                const var_130 = i16(edx);   // 0x431aab: mov word [ebp-0x130], dx
                // 0x431ab2..0x431ab7: xor ecx, ecx; cmp dx, cx; jg 0x431ced (signed 16-bit)
                if (var_130 > 0) {
                  do {
                    // ---- 0x431ced ----
                    if (edi === 0) {        // 0x431ced..0x431cef: test edi, edi; jne 0x431cff
                      edi = ebx_l.vt0(4, 0);   // 0x431cf1..0x431cfb: push 0; push 4; ecx = ebx; call [edx]; mov edi, eax
                    } else {
                      edi = ebx_l.vt0(5, 0);   // 0x431cff..0x431d09: push 0; push 5; ecx = ebx; call [edx]; mov edi, eax
                    }
                    // 0x431d0b..0x431d13: test edi, edi; je; cmp edi, esi; je; inc word [ebp-0x12e]
                    if (edi !== 0 && edi !== this) {
                      var_12e = i16(var_12e + 1);
                    }
                    // 0x431d1a..0x431d28: mov cx, word [ebp-0x12e]; cmp cx, word [ebp-0x130]; jl 0x431ced (signed)
                  } while (var_12e < var_130);
                  // 0x431d2a: jmp 0x431abd
                }
                // ---- 0x431abd ----
                // 0x431abd..0x431ad5: push 0; push 4; push 1; ecx = [esi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx]);
                // mov ecx, eax; [ebp-0x12c] = ecx; call [edx]
                const var_12c = this.field_0x8.getCategoryList(1);
                let ebx: any = var_12c.vt0(4, 0);
                if (ebx === 0) {            // 0x431ad7..0x431adb: mov ebx, eax; test ebx, ebx; je 0x431c00
                  return;                   // eax not set: original returns caller's stale eax
                }
                for (;;) {
                  // ---- 0x431ae1 ----
                  // 0x431ae1..0x431aea: ecx = ebx; call [vt+0x0]; cmp eax, 5; jne 0x431b63
                  // 0x431aec..0x431af9: call [vt+0x18c]; cmp eax, 7; je 0x431b63
                  // 0x431afb..0x431b04: call [vt+0x54]; test eax, eax; je 0x431b63
                  // 0x431b06..0x431b12: call [vt+0x12c]; test eax, eax; je 0x431b63
                  // 0x431b14..0x431b1d: call [vt+0x78]; cmp eax, edi; jne 0x431b63
                  if (ebx.vt0() === 5 && ebx.vt18c() !== 7 && ebx.vt54() !== 0 &&
                      ebx.vt12c() !== 0 && ebx.vt78() === edi) {
                    // 0x431b1f..0x431b2f: call [vt+0x78]; ecx = eax; call [vt+0x54]; test eax, eax; je 0x431b63
                    const o = ebx.vt78();
                    // 0x431b31..0x431b42: ecx = ebx; call [vt+0xe4]; mov ecx, 1; cmp eax, ecx; je 0x431b63
                    if (o.vt54() !== 0 && ebx.vte4() !== 1) {
                      // 0x431b44..0x431b5d: call [vt+0x78]; push eax; ecx = esi; call [vt+0xe0]; cmp eax, 1; je 0x431d2f
                      if (this.getRelation(ebx.vt78()) === 1) {
                        // ---- 0x431d2f ----
                        // 0x431d2f..0x431d33: push 0; push 0x15; call sub_408a92 (cleaned at 0x431dae)
                        sub_408a92(0x15, 0);
                        // 0x431d38..0x431d3d: call sub_416790; imul ecx, eax, 0x1e
                        const ecx_t = Math.imul(sub_416790(), 0x1e);
                        // 0x431d40..0x431d49: push ecx; lea ecx, [ebp-0x24]; call sub_402cb0 (ret 4); push dword [eax]
                        const s1_t = sub_402cb0(var_24, ecx_t).field_0x0;
                        // 0x431d4b..0x431d57: lea ecx, [ebp-0x28]; push ecx; ecx = [esi+8]; call sub_43c150 (ret 4); push dword [eax]
                        const s0_t = this.field_0x8.copyGameTimeTo(var_28).field_0x0;
                        const eax_t = sub_402d20(s0_t, s1_t);   // 0x431d59..0x431d5e: call sub_402d20 (cdecl); add esp, 8
                        // 0x431d61..0x431d66: push eax; ecx = ebx; call [vt+0x1e0] (target sub_42ecc2, ret 4)
                        ebx.setExposedTime(eax_t);
                        const edi_o = ebx.vt78();    // 0x431d6c..0x431d73: call [vt+0x78]; mov edi, eax
                        const name = edi_o.vt74(); // 0x431d75..0x431d7c: call [vt+0x74]; push eax
                        // 0x431d7d..0x431d86: push 0xe; push 0x14; ecx = 0x4a0cc0; call sub_467000 (ret 8)
                        const fmt = sub_467000(G.data_4a0cc0, 0x14, 0xe);
                        // 0x431d8b..0x431d93: push eax; lea ecx, [ebp-0x128]; push ecx; call sub_46956c (sprintf)
                        sub_46956c(var_128, fmt, name);
                        // 0x431d98..0x431da3: lea ecx, [ebp-0x128]; push ecx; ecx = ebx; call [vt+0x60] (pops 0)
                        const pos = ebx.vt60();
                        // 0x431da6..0x431dae: push eax; push 0; call sub_408a70; add esp, 0x20 (8 slots: its 3 pushes,
                        // sprintf's 3 leftover slots and sub_408a92's 0x15/0 — stack-sharing, §7a)
                        sub_408a70(0, pos, var_128, var_128, fmt, name, 0x15, 0);
                        return;             // 0x431db1..0x431db7; eax not set: original returns caller's stale eax
                      }
                    }
                  }
                  // 0x431b63..0x431b6f: push 0; push 5; ecx = [ebp-0x12c]; call [edx]
                  ebx = var_12c.vt0(5, 0);
                  if (ebx === 0) {          // 0x431b71..0x431b75: mov ebx, eax; test ebx, ebx; je 0x431c00
                    return;                 // eax not set: original returns caller's stale eax
                  }
                  // 0x431b7b: jmp 0x431ae1
                }
              }
              case 0x431b80: {
                // ---- 0x431b80 (code 15) ----
                // 0x431b80..0x431b8b: push 0; push 4; push 0; ecx = *[ebp-0x18] (world); call sub_43aef0
                // (ret 4; 4 and 0 stay for [edx])
                const edi = this.field_0x8.getCategoryList(0);   // 0x431b90: mov edi, eax
                let ebx: any = edi.vt0(4, 0);       // 0x431b92..0x431b98: ecx = edi; call [edx]; mov ebx, eax
                // 0x431b9a..0x431b9c: test ebx, ebx; je 0x431beb
                while (ebx !== 0) {
                  // ---- 0x431b9e ----
                  // 0x431b9e..0x431ba7: ecx = ebx; call [vt+0x0]; cmp eax, 9; jne 0x431bdb
                  // 0x431ba9..0x431bba: call [vt+0xe4]; mov ecx, 1; cmp eax, ecx; je 0x431bdb
                  // 0x431bbc..0x431bd5: call [vt+0x78]; push eax; ecx = esi; call [vt+0xe0]; cmp eax, 1; je 0x431db8
                  if (ebx.vt0() === 9 && ebx.vte4() !== 1 &&
                      this.getRelation(ebx.vt78()) === 1) {
                    // ---- 0x431db8 ----
                    // 0x431db8..0x431dbc: push 0; push 0x15; call sub_408a92 (cleaned at 0x431de9)
                    sub_408a92(0x15, 0);
                    ebx.updateRelation();  // 0x431dc1..0x431dc5: ecx = ebx; call [vt+0xe0]
                    // 0x431dcb..0x431dd4: push 0x10; push 0x14; ecx = 0x4a0cc0; call sub_467000 (ret 8); 0x431dd9: push eax
                    const fmt = sub_467000(G.data_4a0cc0, 0x14, 0x10);
                    const pos = ebx.vt60();      // 0x431dda..0x431dde: ecx = ebx; call [vt+0x60]
                    // 0x431de1..0x431de9: push eax; push 0; call sub_408a70; add esp, 0x14 (5 slots: its 3 pushes and
                    // sub_408a92's 0x15/0 — stack-sharing, §7a)
                    sub_408a70(0, pos, fmt, 0x15, 0);
                    return;                 // 0x431dec..0x431df2; eax not set: original returns caller's stale eax
                  }
                  // 0x431bdb..0x431be3: push 0; push 5; ecx = edi; call [edx]
                  ebx = edi.vt0(5, 0);
                  // 0x431be5..0x431be9: mov ebx, eax; test ebx, ebx; jne 0x431b9e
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
        // ---- 0x431beb ----
        // 0x431beb..0x431bfa: dec word [ebp-0x678]; cmp word [ebp-0x678], 0; jns 0x431568
        var_678 = i16(var_678 - 1);
      } while (var_678 >= 0);
      return;                               // 0x431c00..0x431c06; eax not set: original returns caller's stale eax
    }

    // Port of sub_431df3 — PseudoC-result/sub_431df3.c; ghidra fcn.00431df3.c (absent); disasm 0x431df3
    // vtable slot +0x84; fastcall (this), plain ret. Returns 1 + the number of owned list-0 objects with
    // GetKind 0 and vt+0x1a8 == 4 (16-bit `inc di`).
    /** Return 1 plus number of owned buildings of business kind 4 (HQ-capable). */
    countBases(): any {
      let edi: any = 1;                          // 0x431dfd: mov edi, 1
      // 0x431e02..0x431e0e: push 0; push 4; push 0; ecx = [this+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
      const esi = this.field_0x8.getCategoryList(0);   // 0x431e13: mov esi, eax
      let ebx: any = esi.seek(4, 0);         // 0x431e15..0x431e1b: ecx = esi; call [edx]; mov ebx, eax
      // 0x431e1d..0x431e1f: test ebx, ebx; jne 0x431e2a
      while (ebx !== 0) {
        // ---- 0x431e2a ----
        // 0x431e2a..0x431e32: ecx = ebx; call [vt+0x0]; test eax, eax; jne 0x431e51
        // 0x431e34..0x431e41: call [vt+0x1a8]; cmp eax, 4; jne 0x431e51
        // 0x431e43..0x431e4d: call [vt+0x78]; cmp eax, [ebp-0x4]; jne 0x431e51
        if (ebx.getKind() === 0 && ebx.getBusinessCategory() === 4 && ebx.vt78() === this) {
          edi = setLo16(edi, edi + 1);      // 0x431e4f: inc di (16-bit; upper half of edi kept)
        }
        ebx = esi.seek(5, 0);   // 0x431e51..0x431e5b: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
        // 0x431e5d..0x431e61: test ebx, ebx; jne 0x431e2a; jmp 0x431e21
      }
      return edi;                           // 0x431e21: mov eax, edi
    }

    // Port of sub_431e63 — PseudoC-result/sub_431e63.c; ghidra fcn.00431e63.c (absent); disasm 0x431e63
    // vtable slot +0x8c (find HQ object, cached id in field_0xce); fastcall (this), plain ret.
    /** Return the player's HQ building, using and refreshing the cached HQ id. */
    findHeadquarters(): any {
      // 0x431e6b: push dword [edi+0xce] — a 32-bit push of the u16 field; the callee CWorld vt+0x4 (sub_43ab22)
      // reads only the low word (Players.md Q1; _layouts.json overlap "i32-arg16"; decision X1: narrow read)
      // 0x431e71..0x431e76: ecx = [edi+8]; call [vt+0x4]
      const world = this.field_0x8;
      let ebx: any = world.getObjectById(this.field_0xce);
      // 0x431e79..0x431e7d: mov ebx, eax; test ebx, ebx; je 0x431ec1
      // 0x431e7f..0x431e88: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x431ec1
      // 0x431e8a..0x431e93: call [vt+0x78]; cmp eax, edi; jne 0x431ec1
      if (ebx !== 0 && ebx.isAlive() !== 0 && ebx.getOwner() === this) {
        // 0x431e95..0x431ea1: call [vt+0xa0]; test eax, eax; je 0x431eba
        if (ebx.getCurrentCommand() === 0) {
          return ebx;                       // 0x431eba: mov eax, ebx
        }
        const esi = ebx.getCurrentCommand();  // 0x431ea3..0x431ead: call [vt+0xa0]; mov esi, eax
        // 0x431eaf..0x431eb8: ecx = esi; call [vt+0x50]; cmp al, 0x16; jne 0x431ec1
        if ((esi.getFactoryId() & 0xff) === 0x16) {
          return ebx;                       // 0x431eba: mov eax, ebx
        }
      }
      // ---- 0x431ec1 ----
      // 0x431ec1..0x431eca: push 0; push 4; push 0; ecx = [edi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
      const esi = this.field_0x8.getCategoryList(0);     // 0x431ecf: mov esi, eax
      ebx = esi.seek(4, 0);             // 0x431ed1..0x431ed7: ecx = esi; call [edx]; mov ebx, eax
      let found: any = false;
      // 0x431ed9..0x431edb: test ebx, ebx; jne 0x431ef4
      while (ebx !== 0) {
        // ---- 0x431ef4 ----
        // 0x431ef4..0x431efd: ecx = ebx; call [vt+0x78]; cmp eax, edi; jne 0x431f31
        // 0x431eff..0x431f08: call [vt+0x0]; cmp eax, 9; jne 0x431f31
        if (ebx.getOwner() === this && ebx.getKind() === 9) {
          // 0x431f0a..0x431f16: call [vt+0xa0]; test eax, eax; je 0x431f9f
          if (ebx.getCurrentCommand() === 0) { found = true; break; }
          // 0x431f1c..0x431f2f: call [vt+0xa0]; ecx = eax; call [vt+0x50]; cmp al, 0x16; je 0x431f9f
          const o = ebx.vta0();
          if ((o.vt50() & 0xff) === 0x16) { found = true; break; }
        }
        ebx = esi.seek(5, 0);   // 0x431f31..0x431f3b: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
        // 0x431f3d..0x431f41: test ebx, ebx; jne 0x431ef4; jmp 0x431edd
      }
      if (!found) {
        // ---- 0x431edd ----
        ebx = esi.seek(4, 0);   // 0x431edd..0x431ee7: push 0; push 4; ecx = esi; call [edx]; mov ebx, eax
        // 0x431ee9..0x431eeb: test ebx, ebx; jne 0x431f43
        while (ebx !== 0) {
          // ---- 0x431f43 ----
          // 0x431f43..0x431f4c: ecx = ebx; call [vt+0x78]; cmp eax, edi; jne 0x431f8a
          // 0x431f4e..0x431f56: call [vt+0x0]; test eax, eax; jne 0x431f8a
          // 0x431f58..0x431f65: call [vt+0x1a8]; cmp eax, 4; jne 0x431f8a
          if (ebx.getOwner() === this && ebx.vt0() === 0 && ebx.getBusinessCategory() === 4) {
            // 0x431f67..0x431f73: call [vt+0xa0]; test eax, eax; je 0x431f9f
            if (ebx.vta0() === 0) { found = true; break; }
            // 0x431f75..0x431f88: call [vt+0xa0]; ecx = eax; call [vt+0x50]; cmp al, 0x16; je 0x431f9f
            const o = ebx.vta0();
            if ((o.vt50() & 0xff) === 0x16) { found = true; break; }
          }
          ebx = esi.seek(5, 0); // 0x431f8a..0x431f94: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
          // 0x431f96..0x431f9a: test ebx, ebx; jne 0x431f43; jmp 0x431eed
        }
        if (!found) {
          return 0;                         // 0x431eed: xor eax, eax
        }
      }
      // ---- 0x431f9f ----
      // 0x431f9f..0x431fa6: ecx = ebx; call [vt+0x8] (GetId16); mov word [edi+0xce], ax (u16 storage)
      this.field_0xce = ebx.getObjectId() & 0xffff;
      return ebx;                           // 0x431fad: mov eax, ebx
    }

    // Port of sub_431fb4 — PseudoC-result/sub_431fb4.c; ghidra fcn.00431fb4.c (absent); disasm 0x431fb4
    // vtable slot +0x90; thiscall (this, s0 = object), ret 4. field_0xce = object id; returns vt+0x8's eax.
    /** Cache the given building's id as the player's HQ. */
    setHeadquarters(building: any): any {
      // 0x431fbb..0x431fc0: ecx = [ebp+8]; call [vt+0x8]
      const eax = building.vt8();
      this.field_0xce = eax & 0xffff;      // 0x431fc3..0x431fc6: ecx = [ebp-0x4]; mov word [ecx+0xce], ax
      return eax;                           // 0x431fcd..0x431fd0: eax unchanged; ret 4
    }

    // Port of sub_431fd3 — PseudoC-result/sub_431fd3.c; ghidra fcn.00431fd3.c (absent); disasm 0x431fd3
    // vtable slot +0xec (UI report); thiscall (this, s0 = report object, s1 unused), ret 8 (0x432381).
    // _abi.json returns "none". sub_437760 / sub_4383b0 do not read ecx (_abi.json), though the caller sets
    // ecx = s0 before each call.
    /** Populate HQ recruit buttons with affordable unit types and price labels. */
    fillRecruitMenu(menu: any, reserved: any): any {
      // 0x431fe1: mov edi, [ebp+8] (s0; only loaded into ecx before calls that do not read it)
      // char[0x98] stack buffer [ebp-0x9c..ebp-0x5]
      // UNVERIFIED: original can overflow the 0x98-byte buffer [ebp-0x9c] here (X8, unbounded sprintf).
      const var_9c = new Int8Array(0x98);
      const var_4 = localRef(0);            // [ebp-0x4] float out-param of vt+0xf0
      let ebx: any = 6;                          // 0x431fe4: mov ebx, 6
      do {
        sub_437760(ebx);                    // 0x431fe9..0x431fec: push ebx; ecx = edi; call sub_437760 (ret 4)
        ebx = (ebx + 1) | 0;                // 0x431ff1: inc ebx
      } while (ult(ebx, 0x12));             // 0x431ff2..0x431ff5: cmp ebx, 0x12; jb 0x431fe9 (unsigned)
      // 0x431ff7..0x432003: ecx = esi; call [vt+0x8c]; test eax, eax; je 0x43237b
      if (this.findHeadquarters() === 0) {
        return;                             // eax not set: original returns caller's stale eax
      }
      // 0x432009..0x432011: lea ecx, [ebp-0x4]; push ecx; ecx = esi; call [vt+0xf0]
      const p = this.getRecruitProgress(var_4);
      // 0x432017..0x432026: fld dword [eax]; ftst; fnstsw ax; sahf; fstp st(0); jae 0x43237b; jp 0x43237b
      const sw = fcomSW(fromDouble(p.get()), fromInt32(0));
      if ((sw & 0x100) === 0) {             // jae: CF (C0) clear -> not below 0
        return;                             // eax not set: original returns caller's stale eax
      }
      if ((sw & 0x400) !== 0) {             // jp: PF (C2) set -> unordered
        return;                             // eax not set: original returns caller's stale eax
      }
      // 0x43202c..0x432037: push dword [0x48850c] (ro 20000); call sub_408ad0; add esp, 4
      let eax_s: any = sub_408ad0(ro_i32(0x48850c));
      // 0x43203a..0x432044: push eax; push 0x11; push 0x14; ecx = 0x4a0cc0; call sub_467000 (ret 8)
      let fmt: any = sub_467000(G.data_4a0cc0, 0x14, 0x11);
      // 0x432049..0x432051: push eax; lea ecx, [ebp-0x9c]; push ecx; call sub_46956c (sprintf; cleaned at 0x43206c)
      sub_46956c(var_9c, fmt, eax_s);
      // 0x432056..0x432067: push 0x62; lea ecx, [ebp-0x9c]; push ecx; push 0x3a; push 6; push 0; call sub_4383b0 (ret 0x14)
      sub_4383b0(0, 6, 0x3a, var_9c, 0x62);
      // 0x43206c: add esp, 0xc (sprintf's 3 slots)
      // 0x43206f..0x43207d: push 0; ecx = esi; call [vt+0xb8]; test eax, eax; je 0x4320cf
      if (this.hasFavoursFor(0) !== 0) {
        // 0x43207f..0x432088: fld dword [0x488270] (ro float32 1.0); sub esp, 8; fstp qword [esp]
        const dbl = toDouble(fromDouble(ro_f32(0x488270)));
        eax_s = sub_408ad0(ro_i32(0x488540));      // 0x43208c..0x432097: push dword [0x488540] (ro 60000); call sub_408ad0
        fmt = sub_467000(G.data_4a0cc0, 0x14, 0x12);  // 0x43209a..0x4320a4: push eax; push 0x12; push 0x14; call sub_467000
        sub_46956c(var_9c, fmt, eax_s, dbl);       // 0x4320a9..0x4320b1: push eax; push buf; call sub_46956c
        sub_4383b0(1, 7, 0x3c, var_9c, 0x67);      // 0x4320b6..0x4320c7: push 0x67; push buf; push 0x3c; push 7; push 1
        // 0x4320cc: add esp, 0x14 (sprintf's 5 slots)
      }
      // 0x4320cf..0x4320dd: push 6; ecx = esi; call [vt+0xb8]; test eax, eax; je 0x43212f
      if (this.hasFavoursFor(6) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x4882b8)));  // 0x4320df..0x4320e8: fld dword [0x4882b8] (40.0); fstp qword [esp]
        eax_s = sub_408ad0(ro_i32(0x488574));      // 0x4320ec..0x4320f7: push dword [0x488574] (ro 130000); call sub_408ad0
        fmt = sub_467000(G.data_4a0cc0, 0x14, 0x13);  // 0x4320fa..0x432104: push 0x13; push 0x14; call sub_467000
        sub_46956c(var_9c, fmt, eax_s, dbl);       // 0x432109..0x432111: call sub_46956c
        sub_4383b0(2, 8, 0x3e, var_9c, 0x74);      // 0x432116..0x432127: push 0x74; push buf; push 0x3e; push 8; push 2
        // 0x43212c: add esp, 0x14
      }
      // 0x43212f..0x43213d: push 4; ecx = esi; call [vt+0xb8]; test eax, eax; je 0x43218f
      if (this.hasFavoursFor(4) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x4882a0)));  // 0x43213f..0x432148: fld dword [0x4882a0] (30.0); fstp qword [esp]
        eax_s = sub_408ad0(ro_i32(0x4885a8));      // 0x43214c..0x432157: push dword [0x4885a8] (ro 90000); call sub_408ad0
        fmt = sub_467000(G.data_4a0cc0, 0x14, 0x14);  // 0x43215a..0x432164: push 0x14; push 0x14; call sub_467000
        sub_46956c(var_9c, fmt, eax_s, dbl);       // 0x432169..0x432171: call sub_46956c
        sub_4383b0(3, 9, 0x34, var_9c, 0x72);      // 0x432176..0x432187: push 0x72; push buf; push 0x34; push 9; push 3
        // 0x43218c: add esp, 0x14
      }
      // 0x43218f..0x43219d: push 1; ecx = esi; call [vt+0xb8]; test eax, eax; je 0x4321ef
      if (this.hasFavoursFor(1) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x48827c)));  // 0x43219f..0x4321a8: fld dword [0x48827c] (6.0); fstp qword [esp]
        eax_s = sub_408ad0(ro_i32(0x4885dc));      // 0x4321ac..0x4321b7: push dword [0x4885dc] (ro 110000); call sub_408ad0
        fmt = sub_467000(G.data_4a0cc0, 0x14, 0x15);  // 0x4321ba..0x4321c4: push 0x15; push 0x14; call sub_467000
        sub_46956c(var_9c, fmt, eax_s, dbl);       // 0x4321c9..0x4321d1: call sub_46956c
        sub_4383b0(4, 0xa, 0x40, var_9c, 0x73);    // 0x4321d6..0x4321e7: push 0x73; push buf; push 0x40; push 0xa; push 4
        // 0x4321ec: add esp, 0x14
      }
      // 0x4321ef..0x4321fd: push 2; ecx = esi; call [vt+0xb8]; test eax, eax; je 0x432252
      if (this.hasFavoursFor(2) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x488288)));  // 0x4321ff..0x432208: fld dword [0x488288] (20.0); fstp qword [esp]
        eax_s = sub_408ad0(ro_i32(0x4886ac));      // 0x43220c..0x432217: push dword [0x4886ac] (ro 90000); call sub_408ad0
        fmt = sub_467000(G.data_4a0cc0, 0x14, 0x16);  // 0x43221a..0x432224: push 0x16; push 0x14; call sub_467000
        sub_46956c(var_9c, fmt, eax_s, dbl);       // 0x432229..0x432231: call sub_46956c
        sub_4383b0(5, 0xb, 0x9b6, var_9c, 0x6c);   // 0x432236..0x43224a: push 0x6c; push buf; push 0x9b6; push 0xb; push 5
        // 0x43224f: add esp, 0x14
      }
      // 0x432252..0x432260: push 3; ecx = esi; call [vt+0xb8]; test eax, eax; je 0x4322b5
      if (this.hasFavoursFor(3) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x488294)));  // 0x432262..0x43226b: fld dword [0x488294] (30.0); fstp qword [esp]
        eax_s = sub_408ad0(ro_i32(0x4886e0));      // 0x43226f..0x43227a: push dword [0x4886e0] (ro 100000); call sub_408ad0
        fmt = sub_467000(G.data_4a0cc0, 0x14, 0x17);  // 0x43227d..0x432287: push 0x17; push 0x14; call sub_467000
        sub_46956c(var_9c, fmt, eax_s, dbl);       // 0x43228c..0x432294: call sub_46956c
        sub_4383b0(6, 0xc, 0xab2, var_9c, 0x6b);   // 0x432299..0x4322ad: push 0x6b; push buf; push 0xab2; push 0xc; push 6
        // 0x4322b2: add esp, 0x14
      }
      // 0x4322b5..0x4322c3: push 5; ecx = esi; call [vt+0xb8]; test eax, eax; je 0x432318
      if (this.hasFavoursFor(5) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x4882ac)));  // 0x4322c5..0x4322ce: fld dword [0x4882ac] (40.0); fstp qword [esp]
        eax_s = sub_408ad0(ro_i32(0x488610));      // 0x4322d2..0x4322dd: push dword [0x488610] (ro 240000); call sub_408ad0
        fmt = sub_467000(G.data_4a0cc0, 0x14, 0x18);  // 0x4322e0..0x4322ea: push 0x18; push 0x14; call sub_467000
        sub_46956c(var_9c, fmt, eax_s, dbl);       // 0x4322ef..0x4322f7: call sub_46956c
        sub_4383b0(7, 0xd, 0xae7, var_9c, 0x63);   // 0x4322fc..0x432310: push 0x63; push buf; push 0xae7; push 0xd; push 7
        // 0x432315: add esp, 0x14
      }
      // 0x432318..0x432326: push 0x13; ecx = esi; call [vt+0xb8]; test eax, eax; je 0x43237b
      if (this.hasFavoursFor(0x13) !== 0) {
        const dbl = toDouble(fromDouble(ro_f32(0x488354)));  // 0x432328..0x432331: fld dword [0x488354] (1.0); fstp qword [esp]
        eax_s = sub_408ad0(ro_i32(0x488748));      // 0x432335..0x432340: push dword [0x488748] (ro 150000); call sub_408ad0
        fmt = sub_467000(G.data_4a0cc0, 0x14, 0x19);  // 0x432343..0x43234d: push 0x19; push 0x14; call sub_467000
        sub_46956c(var_9c, fmt, eax_s, dbl);       // 0x432352..0x43235a: call sub_46956c
        sub_4383b0(8, 0xe, 0xd8b, var_9c, 0x69);   // 0x43235f..0x432373: push 0x69; push buf; push 0xd8b; push 0xe; push 8
        // 0x432378: add esp, 0x14
      }
      return;                               // 0x43237b..0x432381: ret 8; eax not set: original returns caller's stale eax
    }

    // Port of sub_432384 — PseudoC-result/sub_432384.c; ghidra fcn.00432384.c (absent); disasm 0x432384
    // vtable slot +0xf0; thiscall (this, s0 = float out-param), ret 4. *s0 = HQ business's vt+0x80 value,
    // or -1.0f (data_488818); returns s0.
    /** Write HQ's current recruit command progress to out, or -1 if none; return out. */
    getRecruitProgress(out: any): any {
      const var_4 = localRef(0);            // [ebp-0x4] float out-param of vt+0x80
      // 0x432393..0x432398: ecx = [ebp-0x8]; call [vt+0x8c]
      const edi = this.findHeadquarters();
      if (edi !== 0) {                      // 0x43239e..0x4323a2: mov edi, eax; test edi, edi; je 0x4323bf
        const ebx = edi.getCurrentCommand();  // 0x4323a4..0x4323ae: ecx = edi; call [vt+0xa0]; mov ebx, eax
        if (ebx !== 0) {                    // 0x4323b0..0x4323b2: test ebx, ebx; je 0x4323bf
          // 0x4323b4..0x4323bd: ecx = ebx; call [vt+0x50]; cmp al, 0x16; je 0x4323d2
          if ((ebx.vt50() & 0xff) === 0x16) {
            // ---- 0x4323d2 ----
            // 0x4323d2..0x4323da: lea ecx, [ebp-0x4]; push ecx; ecx = ebx; call [vt+0x80]
            const p = ebx.vt80(var_4);
            out.set(toFloat32(fromDouble(p.get())));  // 0x4323e0..0x4323e2: fld dword [eax]; fstp dword [esi]
            return out;                     // 0x4323e4: mov eax, esi
          }
        }
      }
      // ---- 0x4323bf ----
      out.set(toFloat32(fromDouble(ro_f32(0x488818))));  // 0x4323bf..0x4323c5: fld dword [0x488818] (ro -1.0); fstp dword [esi]
      return out;                           // 0x4323c7: mov eax, esi
    }

    // Port of sub_4323f0 — PseudoC-result/sub_4323f0.c (garbled: renders only case 0x432598); ghidra
    // fcn.004323f0.c (absent); disasm 0x4323f0..0x4325c4. vtable slot +0xf4; thiscall (this, s0 = case index,
    // read as a word), ret 4. The jump-table fragments sub_432439, sub_432466, sub_432493, sub_4324c0, sub_4324ed,
    // sub_43251a, sub_432544, sub_43256e, sub_432598 (Players.md §5) are its case bodies, ported inline here.
    /** Post a recruit command on the HQ for the unit type of recruit-menu slot 0..8. */
    orderRecruit(slot: any): any {
      // 0x4323f8..0x432401: ecx = esi; call [vt+0x54]; test eax, eax; je 0x4325c0
      let eax: any = this.isAlive();
      if (eax === 0) {
        return eax;                         // 0x4325c0..0x4325c4: eax = vt+0x54's result (0)
      }
      // 0x432407..0x432413: ecx = esi; call [vt+0x8c]; test eax, eax; je 0x4325c0
      eax = this.findHeadquarters();
      if (eax === 0) {
        return eax;                         // 0x4325c0: eax = vt+0x8c's result (0)
      }
      const edi = this.findHeadquarters();    // 0x432419..0x432423: ecx = esi; call [vt+0x8c]; mov edi, eax
      const ebx = lo16s(slot);              // 0x432425: movsx ebx, word [ebp+8]
      if (ugt(ebx, 8)) {                    // 0x432429..0x43242c: cmp ebx, 8; ja 0x4325c0 (unsigned)
        return edi;                         // 0x4325c0: eax = vt+0x8c's result (still in eax)
      }
      // 0x432432: jmp dword [4*ebx + 0x48881c] (read-only jump table, contents in the file header).
      // Every case: operator new(0x38); if non-NULL, CCommand_Id22 ctor sub_4274b5(p, world, edi, id);
      // then CWorld sub_43b297(world, p); jmp 0x4325c0 (eax = sub_43b297's result).
      let id: any;
      switch (ro_u32(0x48881c + 4 * ebx)) {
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
      // push 0x38; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
      let ebx_o: any = zeroInit(sub_46a378(0x38), 'CCommand_Id22');  // decision X2 (ctor sub_4274b5 = CCommand_Id22)
      if (ebx_o) {                          // test ebx, ebx; je (skip ctor)
        // push id; push edi; push [esi+8]; ecx = ebx; call sub_4274b5 (ret 0xc); mov ebx, eax
        ebx_o = ebx_o.initCommandId22(this.field_0x8, edi, id);
      }
      // push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); jmp 0x4325c0
      return this.field_0x8.issueCommand(ebx_o);
    }

    // fragment of sub_4323f0 (jump-table case 8), not an entry point

    // Port of sub_4325c7 — PseudoC-result/sub_4325c7.c; ghidra fcn.004325c7.c (absent); disasm 0x4325c7
    // vtable slot +0xfc; fastcall (this), plain ret. Returns now < field_0x128 + 2*sub_402cd0() (signed).
    /** True while the blackmail rumour (income x0.7) is within its duration. */
    isRumourActive(): any {
      const var_4 = zeroInit({}, 'CPtr');   // [ebp-0x4] stack CPtr (decision X2 / X3)
      // 0x4325d0..0x4325da: lea eax, [ebp-4]; push eax; ecx = [this+8]; call sub_43c150 (ret 4)
      const eax_1 = this.field_0x8.copyGameTimeTo(var_4);
      const now = sub_403430(eax_1);        // 0x4325df..0x4325e1: mov ecx, eax; call sub_403430; 0x4325e6: push eax
      const eax_2 = sub_402cd0();           // 0x4325e7: call sub_402cd0
      // 0x4325ec..0x4325f5: ecx = [this+0x128]; lea ecx, [ecx+2*eax]
      const ecx = (this.field_0x128 + 2 * eax_2) | 0;
      // 0x4325f8..0x432602: pop eax (= now); cmp eax, ecx; mov eax, 1; jl 0x432604 (signed); xor eax, eax
      return ((now | 0) < ecx) ? 1 : 0;
    }

    // Port of sub_432608 — PseudoC-result/sub_432608.c; ghidra fcn.00432608.c (absent); disasm 0x432608
    // vtable slot +0x100; fastcall (this), plain ret. Returns now < field_0x124 + 2*sub_402cd0() (signed).
    /** True while the mayor's investigation (income x0.85) is within its duration. */
    isInvestigationActive(): any {
      const var_4 = zeroInit({}, 'CPtr');   // [ebp-0x4] stack CPtr (decision X2 / X3)
      // 0x432611..0x43261b: lea eax, [ebp-4]; push eax; ecx = [this+8]; call sub_43c150 (ret 4)
      const eax_1 = this.field_0x8.copyGameTimeTo(var_4);
      const now = sub_403430(eax_1);        // 0x432620..0x432622: mov ecx, eax; call sub_403430; 0x432627: push eax
      const eax_2 = sub_402cd0();           // 0x432628: call sub_402cd0
      // 0x43262d..0x432636: ecx = [this+0x124]; lea ecx, [ecx+2*eax]
      const ecx = (this.field_0x124 + 2 * eax_2) | 0;
      // 0x432639..0x432643: pop eax (= now); cmp eax, ecx; mov eax, 1; jl 0x432645 (signed); xor eax, eax
      return ((now | 0) < ecx) ? 1 : 0;
    }

    // Port of sub_432650 — PseudoC-result/sub_432650.c; ghidra fcn.00432650.c (absent); disasm 0x432650
    // vtable slot +0x104; fastcall (this), plain ret. Returns now < field_0x120 + sub_416790()*0x1e (signed).
    /** True while the FBI raid period (1800 ticks) has not expired. */
    isFbiRaidActive(): any {
      const var_4 = zeroInit({}, 'CPtr');   // [ebp-0x4] stack CPtr (decision X2 / X3)
      // 0x432659..0x432663: lea eax, [ebp-4]; push eax; ecx = [this+8]; call sub_43c150 (ret 4)
      const eax_1 = this.field_0x8.copyGameTimeTo(var_4);
      const now = sub_403430(eax_1);        // 0x432668..0x43266a: mov ecx, eax; call sub_403430; 0x43266f: push eax
      // 0x432670..0x432675: call sub_416790; imul ecx, eax, 0x1e
      let ecx: any = Math.imul(sub_416790(), 0x1e);
      ecx = (ecx + this.field_0x120) | 0;  // 0x432678..0x43267b: eax = [ebp-8]; add ecx, [eax+0x120]
      // 0x432681..0x43268b: pop eax (= now); cmp eax, ecx; mov eax, 1; jl 0x43268d (signed); xor eax, eax
      return ((now | 0) < ecx) ? 1 : 0;
    }

    // Port of sub_432691 — PseudoC-result/sub_432691.c; ghidra fcn.00432691.c (absent); disasm 0x432691
    // vtable slot +0xf8; thiscall (this, s0 = double out-param), ret 4.
    // *s0 = clamp((double)(uint32)(now - field_0x120) / (double)(uint32)(sub_416790()*0x1e), 0, 1); returns s0.
    /** Write fraction (0..1) of the FBI raid period elapsed to out; return out. */
    getFbiRaidProgress(out: any): any {
      const var_4 = zeroInit({}, 'CPtr');   // [ebp-0x4] stack CPtr (decision X2 / X3)
      // 0x43269e..0x4326a8: lea eax, [ebp-4]; push eax; ecx = [this+8]; call sub_43c150 (ret 4)
      const eax_1 = this.field_0x8.copyGameTimeTo(var_4);
      let eax: any = sub_403430(eax_1);          // 0x4326ad..0x4326af: mov ecx, eax; call sub_403430
      eax = (eax - this.field_0x120) | 0; // 0x4326b4..0x4326b7: ecx = [ebp-0x10]; sub eax, [ecx+0x120]
      // 0x4326bd: call sub_46c675 ((double)(uint32)eax in EDX:EAX); 0x4326c2: call sub_469ecf (fld qword EDX:EAX)
      let st0: any = sub_469ecf(sub_46c675(eax));
      let var_c: any = toDouble(st0);            // 0x4326c7: fst qword [ebp-0xc]
      // 0x4326ca..0x4326d3: ftst; fnstsw ax; sahf; fstp st(0); jae 0x4326e2; jp 0x4326e2
      const sw1 = fcomSW(st0, fromInt32(0));
      if (!((sw1 & 0x100) === 0) && !((sw1 & 0x400) !== 0)) {
        out.set(toDouble(fromInt32(0)));    // 0x4326d5..0x4326d7: fldz; fstp qword [ebx]
        return out;                         // 0x4326d9: mov eax, ebx
      }
      // ---- 0x4326e2 ----
      // 0x4326e2..0x4326e7: call sub_416790; imul eax, eax, 0x1e
      const eax_2 = Math.imul(sub_416790(), 0x1e);
      // 0x4326ea: call sub_46c675; 0x4326ef: call sub_469ecf
      st0 = sub_469ecf(sub_46c675(eax_2));
      st0 = div(fromDouble(var_c), st0);    // 0x4326f4: fdivr qword [ebp-0xc] (st0 = [ebp-0xc] / st0)
      var_c = toDouble(st0);                // 0x4326f7: fstp qword [ebp-0xc]
      // 0x4326fa..0x432704: fld qword [ebp-0xc]; fld1; fcompp (st0 = 1.0 vs st1 = var_c); fnstsw ax; sahf;
      // jae 0x432715; jp 0x432715
      const sw2 = fcomSW(fromInt32(1), fromDouble(var_c));
      if (!((sw2 & 0x100) === 0) && !((sw2 & 0x400) !== 0)) {
        out.set(toDouble(fromInt32(1)));    // 0x432708..0x43270a: fld1; fstp qword [ebx]
        return out;                         // 0x43270c: mov eax, ebx
      }
      // ---- 0x432715 ----
      out.set(toDouble(fromDouble(var_c))); // 0x432715..0x432718: fld qword [ebp-0xc]; fstp qword [ebx]
      return out;                           // 0x43271a: mov eax, ebx
    }

    // Port of sub_432723 — PseudoC-result/sub_432723.c; ghidra fcn.00432723.c (absent); disasm 0x432723
    // vtable slot +0x108; fastcall (this), plain ret. Shows a message, then field_0x128 = now; returns now.
    /** Announce blackmail rumour about this player and timestamp its start. */
    startBlackmailRumour(): any {
      // char[0x100] stack buffer [ebp-0x104..ebp-0x5]
      // UNVERIFIED: original can overflow the 0x100-byte buffer [ebp-0x104] here (X8, unbounded sprintf).
      const var_104 = new Int8Array(0x100);
      const var_4 = zeroInit({}, 'CPtr');   // [ebp-0x4] stack CPtr (decision X2 / X3)
      // 0x432730..0x432734: push 0; push 0x15; call sub_408a92 (cleaned at 0x43278a)
      sub_408a92(0x15, 0);
      const esi = ro_i32(0x488840);         // 0x432739: mov esi, [0x488840] (read-only dword 0xffffffff)
      const name = this.getName();   // 0x43273f..0x432746: ecx = ebx; call [vt+0x74]; push eax
      // 0x432747..0x432750: push 0x1a; push 0x14; ecx = 0x4a0cc0; call sub_467000 (ret 8)
      const fmt = sub_467000(G.data_4a0cc0, 0x14, 0x1a);
      // 0x432755..0x43275d: push eax; lea ecx, [ebp-0x104]; push ecx; call sub_46956c (sprintf)
      sub_46956c(var_104, fmt, name);
      // 0x432762..0x43276c: lea ecx, [ebp-0x104]; push ecx; push esi; push 0; call sub_408a70 (cleaned at 0x43278a:
      // add esp, 0x20 = 8 slots: its 3 pushes, sprintf's 3 leftover slots and sub_408a92's 0x15/0 — stack-sharing, §7a)
      sub_408a70(0, esi, var_104, var_104, fmt, name, 0x15, 0);
      // 0x432771..0x432778: lea ecx, [ebp-4]; push ecx; ecx = [ebx+8]; call sub_43c150 (ret 4)
      const eax_1 = this.field_0x8.copyGameTimeTo(var_4);
      const eax = sub_403430(eax_1);        // 0x43277d..0x43277f: mov ecx, eax; call sub_403430
      this.field_0x128 = eax | 0;            // 0x432784: mov [ebx+0x128], eax (int32)
      return eax;                           // 0x43278a..0x432792: eax = sub_403430's result
    }

    // Port of sub_432793 — PseudoC-result/sub_432793.c; ghidra fcn.00432793.c (absent); disasm 0x432793
    // vtable slot +0x10c; fastcall (ecx = this), plain ret (0x4327f9). Posts message 0x14/0x1b, then +0x124 = now.
    /** Announce mayor's investigation of this player and timestamp its start. */
    startInvestigation(): any {
      const esi = ro_u32(0x488844);           // 0x4327a0: mov esi, dword [0x488844] (read-only, = 0xffffffff)
      const var_104 = new Int8Array(0x100);   // stack char buffer at [ebp-0x104..ebp-0x5]
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr (decision X2 / X3)
      const name = this.getName();     // 0x4327a6..0x4327aa: ecx = ebx; call [vt+0x74] (name pointer)
      // 0x4327ad..0x4327b7: push eax (name); push 0x1b; push 0x14; ecx = 0x4a0cc0; call sub_467000 (ret 8)
      const fmt = sub_467000(G.data_4a0cc0, 0x14, 0x1b);
      // 0x4327bc..0x4327c4: push eax (fmt); lea ecx, [ebp-0x104]; push ecx; call sub_46956c (sprintf, 3 slots)
      sub_46956c(var_104, fmt, name);
      // 0x4327c9..0x4327d3: lea ecx, [ebp-0x104]; push ecx; push esi; push 0; call sub_408a70 (3 slots pushed)
      sub_408a70(0, esi, var_104);
      // 0x4327d8..0x4327df: lea ecx, [ebp-4]; push ecx; ecx = [ebx+8]; call sub_43c150
      const eax_1 = this.field_0x8.copyGameTimeTo(var_4);
      const eax_2 = sub_403430(eax_1);        // 0x4327e4..0x4327e6: ecx = eax; call sub_403430
      this.field_0x124 = eax_2 | 0;            // 0x4327eb: mov dword [ebx+0x124], eax
      return eax_2;                           // 0x4327f1..0x4327f9: add esp, 0x18 (both cdecl calls); eax kept
    }

    // Port of sub_432800 — PseudoC-result/sub_432800.c; ghidra fcn.00432800.c (absent); disasm 0x432800
    // vtable slot +0x110; fastcall (ecx = this), plain ret (0x4328e6). Posts message 0x14/0x1c, then for every
    // list-1 object that is active (vt+0x54), vt+0x18c != 7 and owned by this player (vt+0x78), a 30% roll
    // (sub_43b187(100) < 30) calls its vt+0x74(0); if this is the local player, sub_408a92(0x2c, 0) first.
    /** Announce player was a snitch; each owned gangster defects with 30% chance. */
    exposeAsSnitch(): any {
      const var_108 = ro_u32(0x488848);       // 0x43280e..0x432814: ecx = dword [0x488848] (read-only, = 0xffffffff); [ebp-0x108] = ecx
      const var_104 = new Int8Array(0x100);   // stack char buffer at [ebp-0x104..ebp-0x5] ([ebp-4] = &world, 0x432873)
      const name = this.getName();     // 0x43281a..0x43281e: ecx = esi; call [vt+0x74]
      // 0x432821..0x43282b: push eax (name); push 0x1c; push 0x14; ecx = 0x4a0cc0; call sub_467000 (ret 8)
      const fmt = sub_467000(G.data_4a0cc0, 0x14, 0x1c);
      // 0x432830..0x432838: push eax (fmt); lea ecx, [ebp-0x104]; push ecx; call sub_46956c (sprintf, 3 slots)
      sub_46956c(var_104, fmt, name);
      // 0x43283d..0x43284c: lea ecx, [ebp-0x104]; push ecx; push [ebp-0x108]; push 0; call sub_408a70 (3 slots)
      sub_408a70(0, var_108, var_104);
      // 0x432851: add esp, 0x18
      // 0x432854..0x43285d: push 0; push 4; push 1; ecx = [esi+8]; call sub_43aef0 (ret 4: pops only the 1).
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
      const edi = this.field_0x8.getCategoryList(1);   // 0x432862: mov edi, eax
      let ebx: any = edi.vt0(4, 0);       // 0x432864..0x43286a: ecx = edi; call [edx]; mov ebx, eax
      if (ebx !== 0) {                            // 0x43286c..0x43286e: test ebx, ebx; je 0x4328e0
        // 0x432870..0x432873: lea ecx, [esi+8]; mov [ebp-4], ecx (register-local &this->world)
        do {
          // 0x432876..0x43287f: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x4328d0
          // 0x432881..0x43288e: call [vt+0x18c]; cmp eax, 7; je 0x4328d0
          // 0x432890..0x432899: call [vt+0x78]; cmp eax, esi; jne 0x4328d0
          if (ebx.vt54() !== 0 && ebx.vt18c() !== 7 && ebx.vt78() === this) {
            // 0x43289b..0x4328a2: push 0x64; ecx = [[ebp-4]] (world, not read by the callee per _abi.json); call sub_43b187
            // 0x4328a7..0x4328ab: cmp ax, 0x1e; jge 0x4328d0 (signed 16-bit)
            if (lo16s(sub_43b187(0x64)) < 0x1e) {
              // 0x4328ad..0x4328b9: ecx = [[ebp-4]]; call sub_43c184; cmp eax, esi; jne 0x4328c7
              if (this.field_0x8.getLocalPlayer() === this) {
                sub_408a92(0x2c, 0);          // 0x4328bb..0x4328c4: push 0; push 0x2c; call sub_408a92; add esp, 8
              }
              ebx.vt74(0);       // 0x4328c7..0x4328cd: push 0; ecx = ebx; call [vt+0x74]
            }
          }
          ebx = edi.vt0(5, 0);   // 0x4328d0..0x4328da: push 0; push 5; ecx = edi; call [edx]; mov ebx, eax
        } while (ebx !== 0);                  // 0x4328dc..0x4328de: test ebx, ebx; jne 0x432876
      }
      return ebx;                             // 0x4328e0..0x4328e6: eax = last list result (0)
    }

    // Port of sub_4328e7 — PseudoC-result/sub_4328e7.c; ghidra fcn.004328e7.c (absent); disasm 0x4328e7
    // vtable slot +0x114; fastcall (ecx = this), plain ret (0x4329bf). Posts message 0x14/0x1d. List 1: like
    // sub_432800 with a 50% roll (< 0x32) and sound 0x2d. List 0: for every object whose vt+0 returns 0 and that is
    // owned by this player (vt+0x78), a 25% roll (< 0x19) calls its vt+0x74(0).
    /** Announce player's death; gangsters defect 50%, businesses lost 25% each. */
    announceDeath(): any {
      const var_10c = ro_u32(0x48884c);       // 0x4328f5..0x4328fb: ecx = dword [0x48884c] (read-only, = 0xffffffff); [ebp-0x10c] = ecx
      const var_108 = new Int8Array(0x100);   // stack char buffer at [ebp-0x108..ebp-0x9]
      const name = this.getName();     // 0x432901..0x432905: ecx = esi; call [vt+0x74]
      // 0x432908..0x432912: push eax (name); push 0x1d; push 0x14; ecx = 0x4a0cc0; call sub_467000 (ret 8)
      const fmt = sub_467000(G.data_4a0cc0, 0x14, 0x1d);
      // 0x432917..0x43291f: push eax (fmt); lea ecx, [ebp-0x108]; push ecx; call sub_46956c (sprintf, 3 slots)
      sub_46956c(var_108, fmt, name);
      // 0x432924..0x432933: lea ecx, [ebp-0x108]; push ecx; push [ebp-0x10c]; push 0; call sub_408a70 (3 slots)
      sub_408a70(0, var_10c, var_108);
      // 0x432938: add esp, 0x18
      // 0x43293b..0x432944: push 0; push 4; push 1; ecx = [esi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
      let edi: any = this.field_0x8.getCategoryList(1);     // 0x432949: mov edi, eax
      let ebx: any = edi.vt0(4, 0);       // 0x43294b..0x432951: ecx = edi; call [edx]; mov ebx, eax
      if (ebx !== 0) {                            // 0x432953..0x432955: test ebx, ebx; jne 0x4329c0
        // 0x4329c0..0x4329c3: lea ecx, [esi+8]; mov [ebp-8], ecx (register-local &this->world)
        do {
          // 0x4329c6..0x4329cf: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x432a20
          // 0x4329d1..0x4329de: call [vt+0x18c]; cmp eax, 7; je 0x432a20
          // 0x4329e0..0x4329e9: call [vt+0x78]; cmp eax, esi; jne 0x432a20
          if (ebx.vt54() !== 0 && ebx.vt18c() !== 7 && ebx.vt78() === this) {
            // 0x4329eb..0x4329f2: push 0x64; ecx = [[ebp-8]] (world, not read by the callee per _abi.json); call sub_43b187
            // 0x4329f7..0x4329fb: cmp ax, 0x32; jge 0x432a20 (signed 16-bit)
            if (lo16s(sub_43b187(0x64)) < 0x32) {
              // 0x4329fd..0x432a09: ecx = [[ebp-8]]; call sub_43c184; cmp eax, esi; jne 0x432a17
              if (this.field_0x8.getLocalPlayer() === this) {
                sub_408a92(0x2d, 0);          // 0x432a0b..0x432a14: push 0; push 0x2d; call sub_408a92; add esp, 8
              }
              ebx.vt74(0);       // 0x432a17..0x432a1d: push 0; ecx = ebx; call [vt+0x74]
            }
          }
          ebx = edi.vt0(5, 0);   // 0x432a20..0x432a2a: push 0; push 5; ecx = edi; call [edx]; mov ebx, eax
        } while (ebx !== 0);                  // 0x432a2c..0x432a2e: test ebx, ebx; jne 0x4329c6
        // 0x432a30: jmp 0x432957
      }
      // 0x432957..0x432960: push 0; push 4; push 0; ecx = [esi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
      edi = this.field_0x8.getCategoryList(0);         // 0x432965: mov edi, eax
      ebx = edi.vt0(4, 0);           // 0x432967..0x43296d: ecx = edi; call [edx]; mov ebx, eax
      if (ebx !== 0) {                            // 0x43296f..0x432971: test ebx, ebx; je 0x4329b9
        // 0x432973..0x432976: lea ecx, [esi+8]; mov [ebp-4], ecx (register-local &this->world)
        do {
          // 0x432979..0x432981: ecx = ebx; call [vt+0x0]; test eax, eax; jne 0x4329a9
          // 0x432983..0x43298c: call [vt+0x78]; cmp eax, esi; jne 0x4329a9
          if (ebx.vt0() === 0 && ebx.vt78() === this) {
            // 0x43298e..0x432995: push 0x64; ecx = [[ebp-4]] (world, not read by the callee per _abi.json); call sub_43b187
            // 0x43299a..0x43299e: cmp ax, 0x19; jge 0x4329a9 (signed 16-bit)
            if (lo16s(sub_43b187(0x64)) < 0x19) {
              ebx.vt74(0);       // 0x4329a0..0x4329a6: push 0; ecx = ebx; call [vt+0x74]
            }
          }
          ebx = edi.vt0(5, 0);   // 0x4329a9..0x4329b3: push 0; push 5; ecx = edi; call [edx]; mov ebx, eax
        } while (ebx !== 0);                  // 0x4329b5..0x4329b7: test ebx, ebx; jne 0x432979
      }
      return ebx;                             // 0x4329b9..0x4329bf: eax = last list result (0)
    }

    // Port of sub_432a35 — PseudoC-result/sub_432a35.c; ghidra fcn.00432a35.c (absent); disasm 0x432a35
    // vtable slot +0x118; fastcall (ecx = this), plain ret (0x432a60). +0x120 = now.
    /** Timestamp the start of an FBI raid on this player. */
    startFbiRaid(): any {
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr (decision X2 / X3)
      // 0x432a3e..0x432a48: lea eax, [ebp-4]; push eax; ecx = [[ebp-8]+8]; call sub_43c150
      const eax_1 = this.field_0x8.copyGameTimeTo(var_4);
      const eax_2 = sub_403430(eax_1);        // 0x432a4d..0x432a4f: ecx = eax; call sub_403430
      this.field_0x120 = eax_2 | 0;          // 0x432a54..0x432a57: ecx = [ebp-8]; mov dword [ecx+0x120], eax
      return eax_2;                           // 0x432a5d..0x432a60: eax kept
    }

    // Port of sub_432a61 — PseudoC-result/sub_432a61.c; ghidra fcn.00432a61.c (absent); disasm 0x432a61
    // vtable slot +0x11c; fastcall (ecx = this), plain ret (0x432a9d). +0xa4[i] = ftol(+0xa4[i] * 0.75), i = 0..4, i != 3.
    /** Reduce cumulative bribe totals by 25% for every body except the senate. */
    cutBribeTotals(): any {
      let ebx: any = 0;                            // 0x432a6a: xor ebx, ebx (bx = loop counter)
      const esi = this.field_0xa4;           // 0x432a6c..0x432a6f: esi = [ebp-4] + 0xa4 (register-local array base)
      let eax: any;
      do {
        if (lo16s(ebx) !== 3) {               // 0x432a75..0x432a79: cmp bx, 3; je 0x432a90
          const ecx = lo16s(ebx);             // 0x432a7b..0x432a7e: movsx ecx, bx; lea ecx, [esi+4*ecx]
          // 0x432a81: fild dword [ecx]; 0x432a83: fmul qword [0x488850] (read-only double 0.75)
          // 0x432a89: call sub_469efb (ftol, chop; preserves ecx)
          eax = sub_469efb(mul(fromInt32(esi[ecx]), fromDouble(ro_f64(0x488850))));
          esi[ecx] = eax;                     // 0x432a8e: mov dword [ecx], eax (int32 element)
        }
        ebx = (ebx + 1) & 0xffff;             // 0x432a90: inc bx
      } while (ebx < 5);                      // 0x432a92..0x432a96: cmp bx, 5; jb 0x432a75 (unsigned 16-bit)
      // 0x432a98..0x432a9d: pop esi; pop ebx; mov esp, ebp; pop ebp; ret — nothing after 0x432a89 writes eax, so eax is
      // sub_469efb's result for i = 4 (the last pass, bx = 4 != 3). _abi.json's "none" misses the callee's eax.
      return eax;
    }

    // Port of sub_432b50 — PseudoC-result/sub_432b50.c; ghidra fcn.00432b50.c (absent); disasm 0x432b50
    // vtable slot +0x0 (GetKind). ecx is never read; it is a param only for the uniform virtual call (§7a Q1).
    getKind(): any {
      return 6;                               // 0x432b53: mov eax, 0x6
    }

    // Port of sub_432b60 — PseudoC-result/sub_432b60.c; ghidra fcn.00432b60.c (absent); disasm 0x432b60
    // vtable slot +0x54; fastcall (ecx = this). Returns +0x88.
    isAlive(): any {
      return this.field_0x88;                 // 0x432b64..0x432b6a: [ebp-4] = ecx; mov eax, dword [eax+0x88]
    }

    // Port of sub_432b80 — PseudoC-result/sub_432b80.c; ghidra fcn.00432b80.c (absent); disasm 0x432b80
    // vtable slot +0x60; fastcall (ecx = this). Returns +0x10 (cash).
    /** Return the player's cash (+0x10). */
    getCash(): any {
      return this.field_0x10;                 // 0x432b84..0x432b8a: [ebp-4] = ecx; mov eax, dword [eax+0x10]
    }

    // Port of sub_432ba0 — PseudoC-result/sub_432ba0.c; ghidra fcn.00432ba0.c (absent); disasm 0x432ba0
    // vtable slot +0x74; fastcall (ecx = this). Returns the name pointer this+0x20 (char[0x64]).
    /** Return pointer to the player's name string. */
    getName(): any {
      return this.field_0x20;                 // 0x432ba4..0x432baa: [ebp-4] = ecx; eax = this; add eax, 0x20
    }

    // Port of sub_432bc0 — PseudoC-result/sub_432bc0.c; ghidra fcn.00432bc0.c (absent); disasm 0x432bc0
    // vtable slot +0x78; thiscall (ecx = this, s0 = src), ret 4 (0x432bde). strncpy(this+0x20, src, 0x64).
    /** Copy up to 100 chars into the player's name. */
    setName(name: any): any {
      // 0x432bc7..0x432bd3: push 0x64; push [ebp+8]; eax = [ebp-4] + 0x20; push eax; call sub_469170 (strncpy)
      const eax = sub_469170(this.field_0x20, name, 0x64);
      return eax;                             // 0x432bd8..0x432bde: add esp, 0xc; eax = dst from sub_469170
    }

    // Port of sub_432bf0 — PseudoC-result/sub_432bf0.c; ghidra fcn.00432bf0.c (absent); disasm 0x432bf0
    // vtable slot +0x7c. ecx is never read; it is a param only for the uniform virtual call (§7a Q1).
    /** Always returns 1. */
    isPlayer(): any {
      return 1;                               // 0x432bf3: mov eax, 0x1
    }

    // Port of sub_432c00 — PseudoC-result/sub_432c00.c; ghidra fcn.00432c00.c (absent); disasm 0x432c00
    // vtable slot +0x88; fastcall (ecx = this). Returns int16 +0xcc (player index).
    /** Return the player's setup index (AI returns index + 1). */
    getPlayerNumber(): any {
      // 0x432c04..0x432c0a: [ebp-4] = ecx; eax = [ebp-4]; mov ax, word [eax+0xcc]
      // UNVERIFIED: only ax is loaded; the upper 16 bits of eax are the upper half of the `this` pointer
      // (_abi.json returns "eax"). The 16-bit value is returned; each caller extends ax itself.
      return this.field_0xcc;
    }

    // Port of sub_432c20 — PseudoC-result/sub_432c20.c; ghidra fcn.00432c20.c (absent); disasm 0x432c20
    // vtable slot +0x94; thiscall (ecx = this, s0), ret 4 (0x432c38). Sets int16 +0x12c.
    /** Store the episode-file player id (+0x12c) used to look players up. */
    setEpisodeId(id: any): any {
      const ax = lo16s(id);                 // 0x432c27: mov ax, word [ebp+8]
      this.field_0x12c = ax;                  // 0x432c2b..0x432c2e: ecx = [ebp-4]; mov word [ecx+0x12c], ax
      return ax;                              // ax-only result (_abi.json); upper eax bits are the caller's stale eax
    }

    // Port of sub_432c40 — PseudoC-result/sub_432c40.c; ghidra fcn.00432c40.c (absent); disasm 0x432c40
    // vtable slot +0x98; fastcall (ecx = this). Returns int16 +0x12c.
    /** Return the episode-file player id (+0x12c). */
    getEpisodeId(): any {
      // 0x432c44..0x432c4a: [ebp-4] = ecx; eax = [ebp-4]; mov ax, word [eax+0x12c]
      // UNVERIFIED: only ax is loaded; the upper 16 bits of eax are the upper half of the `this` pointer
      // (_abi.json returns "eax"). The 16-bit value is returned; each caller extends ax itself.
      return this.field_0x12c;
    }

    // Port of sub_432c60 — PseudoC-result/sub_432c60.c; ghidra fcn.00432c60.c (absent); disasm 0x432c60
    // vtable slot +0x9c; thiscall (ecx = this, s0), ret 4 (0x432c78). Sets int16 +0x1d2.
    /** Set flag (+0x1d2) that enables the bribery allocation panel; cleared when episode gives no HQ. */
    setBribePanelEnabled(enabled: any): any {
      const ax = lo16s(enabled);                 // 0x432c67: mov ax, word [ebp+8]
      this.field_0x1d2 = ax;                  // 0x432c6b..0x432c6e: ecx = [ebp-4]; mov word [ecx+0x1d2], ax
      return ax;                              // ax-only result (_abi.json); upper eax bits are the caller's stale eax
    }

    // Port of sub_432c80 — PseudoC-result/sub_432c80.c; ghidra fcn.00432c80.c (absent); disasm 0x432c80
    // vtable slot +0xa0; fastcall (ecx = this). Returns int16 +0x1d2.
    /** Return flag (+0x1d2) deciding whether the bribery allocation panel is drawn. */
    isBribePanelEnabled(): any {
      // 0x432c84..0x432c8a: [ebp-4] = ecx; eax = [ebp-4]; mov ax, word [eax+0x1d2]
      // UNVERIFIED: only ax is loaded; the upper 16 bits of eax are the upper half of the `this` pointer
      // (_abi.json returns "eax"). The 16-bit value is returned; each caller extends ax itself.
      return this.field_0x1d2;
    }

    // Port of sub_432ca0 — PseudoC-result/sub_432ca0.c; ghidra fcn.00432ca0.c (absent); disasm 0x432ca0
    // vtable slot +0xa4; thiscall (ecx = this, s0 = float* out, s1 = index), ret 8 (0x432cbc). *out = +0xf8[i].
    /** Write the player's market share for a business category to out; return out. */
    getMarketShare(out: any, category: any): any {
      const st0 = fromDouble(this.field_0xf8[category]); // 0x432caa..0x432cad: fld dword [ecx+4*eax+0xf8]
      out.set(toFloat32(st0));               // 0x432cb4..0x432cb7: eax = [ebp+8]; fstp dword [eax]
      return out;                            // eax = [ebp+8] (the out pointer) at ret
    }

    // Port of sub_432cc0 — PseudoC-result/sub_432cc0.c; ghidra fcn.00432cc0.c (absent); disasm 0x432cc0
    // vtable slot +0xa8; thiscall (ecx = this, s0 = index), ret 4 (0x432cd7). Returns +0xd0[i].
    /** Return the player's income for a business category. */
    getCategoryIncome(category: any): any {
      return this.field_0xd0[category];            // 0x432cca..0x432ccd: mov eax, dword [ecx+4*eax+0xd0]
    }

    // Port of sub_432ce0 — PseudoC-result/sub_432ce0.c; ghidra fcn.00432ce0.c (absent); disasm 0x432ce0
    // vtable slot +0xac; thiscall (ecx = this, s0 = float* out, s1 = index), ret 8 (0x432cfc). *out = +0x10c[i].
    /** Write the income multiplier for a business category to out; return out. */
    getCategoryMultiplier(out: any, category: any): any {
      const st0 = fromDouble(this.field_0x10c[category]); // 0x432cea..0x432ced: fld dword [ecx+4*eax+0x10c]
      out.set(toFloat32(st0));               // 0x432cf4..0x432cf7: eax = [ebp+8]; fstp dword [eax]
      return out;                            // eax = [ebp+8] (the out pointer) at ret
    }

    // Port of sub_432d00 — PseudoC-result/sub_432d00.c; ghidra fcn.00432d00.c; disasm 0x432d00
    // vtable slot +0xb4; thiscall (ecx = this, s0 = index (word), s1 = float32 value), ret 8 (0x432d1b). +0x90[i] = f.
    /** Set the percentage of income allocated to bribing a body (army/FBI/senate/police). */
    setBribeShare(body: any, percent: any): any {
      const st0 = fromDouble(percent);           // 0x432d07: fld dword [ebp+0xc] (s1 holds a float32 value; exact, §12a)
      const eax = lo16s(body);                // 0x432d0a: movsx eax, word [ebp+8]
      this.field_0x90[eax] = toFloat32(st0);  // 0x432d0e..0x432d11: ecx = [ebp-4]; fstp dword [ecx+4*eax+0x90]
      return eax;                             // eax = movsx index at ret (0x432d1b)
    }

    // Port of sub_432d20 — PseudoC-result/sub_432d20.c; ghidra fcn.00432d20.c (absent); disasm 0x432d20
    // vtable slot +0xc0; thiscall (ecx = this, s0 = float* out, s1 = index), ret 8 (0x432d3c). *out = +0xb8[i].
    /** Write the favour points accumulated with a body to out; return out. */
    getFavourPoints(out: any, body: any): any {
      const st0 = fromDouble(this.field_0xb8[body]); // 0x432d2a..0x432d2d: fld dword [ecx+4*eax+0xb8]
      out.set(toFloat32(st0));               // 0x432d34..0x432d37: eax = [ebp+8]; fstp dword [eax]
      return out;                            // eax = [ebp+8] (the out pointer) at ret
    }

    // Port of sub_432d40 — PseudoC-result/sub_432d40.c; ghidra fcn.00432d40.c (absent); disasm 0x432d40
    // vtable slot +0xc4; thiscall (ecx = this, s0 = index, s1 = float32 value), ret 8 (0x432d5a). +0xb8[i] = f.
    /** Set the favour points accumulated with a body. */
    setFavourPoints(body: any, points: any): any {
      const st0 = fromDouble(points);           // 0x432d47: fld dword [ebp+0xc] (s1 holds a float32 value; exact, §12a)
      this.field_0xb8[body] = toFloat32(st0);  // 0x432d4d..0x432d50: ecx = [ebp-4]; fstp dword [ecx+4*eax+0xb8]
      return body;                             // eax = s0 at ret (0x432d5a)
    }

    // Port of sub_432d60 — PseudoC-result/sub_432d60.c; ghidra fcn.00432d60.c (absent); disasm 0x432d60
    // vtable slot +0xc8; thiscall (ecx = this, s0 = index, s1 = value), ret 8 (0x432d7a). +0xa4[i] = v.
    /** Set the cumulative money bribed to a body. */
    setBribeTotal(body: any, amount: any): any {
      this.field_0xa4[body] = amount | 0;         // 0x432d6d..0x432d70: edx = [ebp-4]; mov dword [edx+4*ecx+0xa4], eax
      return amount;                             // eax = s1 at ret (0x432d7a)
    }

    // Port of sub_432d80 — PseudoC-result/sub_432d80.c; ghidra fcn.00432d80.c (absent); disasm 0x432d80
    // vtable slot +0xe4; fastcall (ecx = this). Returns int16 +0x1d0.
    /** Return the MessSend dialog drop-zone index (0..3) assigned to this player. */
    getMessageGroup(): any {
      // 0x432d84..0x432d8a: [ebp-4] = ecx; eax = [ebp-4]; mov ax, word [eax+0x1d0]
      // UNVERIFIED: only ax is loaded; the upper 16 bits of eax are the upper half of the `this` pointer
      // (_abi.json returns "eax"). The 16-bit value is returned; each caller extends ax itself.
      return this.field_0x1d0;
    }

    // Port of sub_432da0 — PseudoC-result/sub_432da0.c; ghidra fcn.00432da0.c (absent); disasm 0x432da0
    // vtable slot +0xe8; thiscall (ecx = this, s0), ret 4 (0x432db8). Sets int16 +0x1d0.
    /** Set the MessSend dialog drop-zone index (0..3) for this player. */
    setMessageGroup(group: any): any {
      const ax = lo16s(group);                 // 0x432da7: mov ax, word [ebp+8]
      this.field_0x1d0 = ax;                  // 0x432dab..0x432dae: ecx = [ebp-4]; mov word [ecx+0x1d0], ax
      return ax;                              // ax-only result (_abi.json); upper eax bits are the caller's stale eax
    }

    // Port of sub_4305a0 — PseudoC-result/sub_4305a0.c; ghidra fcn.004305a0.c; disasm 0x4305a0
    // CPlayer ctor: thiscall (this, s0 = cash, s1 = CWorld*, s2 = index (word)), ret 0xc (0x43075f).
    /** Constructor (CPlayer). */
    initPlayer(cash: any, CWorld: any, index: any): any {
      this.initGameObjectDefault();                                    // 0x4305aa..0x4305ac: ecx = esi; call sub_404bc0 (CGameObject ctor)
      this.field_0x10 = cash | 0;                            // 0x4305b1..0x4305b4: ecx = [ebp+8]; mov [esi+0x10], ecx
      this.field_0x14 = 0;                                 // 0x4305b7..0x4305b9: xor ecx, ecx; mov [esi+0x14], ecx
      this.field_0x18 = 0;                                 // 0x4305bc: mov [esi+0x18], ecx
      this.field_0x1c = 0;                                 // 0x4305bf: mov [esi+0x1c], ecx
      this.field_0x8c = 0;                                 // 0x4305c2: mov [esi+0x8c], ecx
      // 0x4305c8..0x4305d9: push ecx (0, dtor); push 0x4208f0 (CPtr ctor); push 8; push 4;
      // lea ecx, [esi+0x1b0]; push ecx; call sub_46b8e8 (__vec_ctor, caller cleanup: add esp 0x1c @0x430685)
      sub_46b8e8(this.field_0x1b0, 4, 8, 0x4208f0, 0);
      setClass(this, CPlayer);                             // 0x4305de: mov dword [esi], 0x488858
      // 0x4305e4..0x430651: six string-table lookups (group 0x14, idx 3..8) into the char*[6] global 0x4a139c
      G.data_4a139c[0] = sub_467000(G.data_4a0cc0, 0x14, 3);  // 0x4305e4..0x4305f2: mov [0x4a139c], eax
      G.data_4a139c[1] = sub_467000(G.data_4a0cc0, 0x14, 4);  // 0x4305f7..0x430605: mov [0x4a13a0], eax
      G.data_4a139c[2] = sub_467000(G.data_4a0cc0, 0x14, 5);  // 0x43060a..0x430618: mov [0x4a13a4], eax
      G.data_4a139c[3] = sub_467000(G.data_4a0cc0, 0x14, 6);  // 0x43061d..0x43062b: mov [0x4a13a8], eax
      G.data_4a139c[4] = sub_467000(G.data_4a0cc0, 0x14, 7);  // 0x430630..0x43063e: mov [0x4a13ac], eax
      G.data_4a139c[5] = sub_467000(G.data_4a0cc0, 0x14, 8);  // 0x430643..0x430651: mov [0x4a13b0], eax
      // 0x430656..0x43065f: push 0x488794 ("Unknown"); lea ecx, [esi+0x20]; push ecx; call sub_469210 (strcpy)
      sub_469210(this.field_0x20, 0x488794);
      this.field_0x8 = CWorld;                                 // 0x430664..0x430667: ecx = [ebp+0xc]; mov [esi+0x8], ecx
      this.field_0xc = 1;                                  // 0x43066a..0x43066f: mov ecx, 1; mov [esi+0xc], ecx
      this.field_0x88 = 1;                                 // 0x430672: mov [esi+0x88], ecx
      this.field_0xcc = lo16s(index);                         // 0x430678..0x43067c: mov cx, word [ebp+0x10]; mov word [esi+0xcc], cx
      let bx: any = 0;                                         // 0x430683: xor ebx, ebx
      // 0x430688: jmp 0x430762
      do {
        // 0x430762..0x430767: fldz; movsx ecx, bx; lea ecx, [esi+4*ecx]
        this.field_0x90[i16(bx)] = toFloat32(fromInt32(0));    // 0x43076a: fstp dword [ecx+0x90]
        this.field_0xa4[i16(bx)] = 0;                          // 0x430770: mov dword [ecx+0xa4], 0
        this.field_0xb8[i16(bx)] = toFloat32(fromInt32(0));    // 0x43077a..0x43077c: fldz; fstp dword [ecx+0xb8]
        bx = (bx + 1) & 0xffff;                               // 0x430782: inc bx
      } while (bx < 0x5);                                     // 0x430784..0x430788: cmp bx, 5; jb 0x430762 (unsigned)
      // 0x43078a: jmp 0x43068d
      this.field_0x90[0] = toFloat32(fromDouble(ro_f32(0x48879c)));  // 0x43068d..0x430693: fld dword [0x48879c] (100.0f); fstp dword [esi+0x90]
      bx = 0;                                             // 0x430699: xor ebx, ebx
      do {
        this.field_0x130[i16(bx)].field_0x0 = 0;           // 0x43069b..0x43069e: movsx ecx, bx; mov word [esi+8*ecx+0x130], 0
        bx = (bx + 1) & 0xffff;                           // 0x4306a8: inc bx
      } while (bx < 0x10);                                // 0x4306aa..0x4306ae: cmp bx, 0x10; jb 0x43069b (unsigned)
      bx = 0;                                             // 0x4306b0: xor ebx, ebx
      const var_8 = zeroInit({}, 'CPtr');                 // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_4 = zeroInit({}, 'CPtr');                 // [ebp-0x4] stack CPtr (decision X2 / X3)
      do {
        const eax = sub_402cb0(var_8, -1);                // 0x4306b2..0x4306b7: push -1; lea ecx, [ebp-8]; call sub_402cb0
        // 0x4306bc..0x4306ce: push dword [eax]; lea ecx, [ebp-4]; push ecx; movsx ecx, bx;
        // lea ecx, [esi+4*ecx]; add ecx, 0x1b0; call sub_420a90 (ecx = &this->field_0x1b0[bx])
        sub_420a90(this.field_0x1b0[i16(bx)], var_4, eax.field_0x0);
        bx = (bx + 1) & 0xffff;                           // 0x4306d3: inc bx
      } while (bx < 0x8);                                 // 0x4306d5..0x4306d9: cmp bx, 8; jb 0x4306b2 (unsigned)
      const eax_1 = sub_416790();                         // 0x4306db: call sub_416790 (returns 0x3c)
      // 0x4306e0..0x4306e6: imul ecx, eax, 0x1e; neg ecx; dec ecx; mov [esi+0x120], ecx
      this.field_0x120 = ((-Math.imul(eax_1, 0x1e)) - 1) | 0;
      const eax_2 = sub_402cd0();                         // 0x4306ec: call sub_402cd0 (returns 0x2760)
      this.field_0x124 = ((-((eax_2 + eax_2) | 0)) - 1) | 0;   // 0x4306f1..0x4306f6: add eax, eax; neg eax; dec eax; mov [esi+0x124], eax
      const eax_3 = sub_402cd0();                         // 0x4306fc: call sub_402cd0
      this.field_0x128 = ((-((eax_3 + eax_3) | 0)) - 1) | 0;   // 0x430701..0x430706: add eax, eax; neg eax; dec eax; mov [esi+0x128], eax
      this.field_0x1d0 = 0;                                // 0x43070c..0x43070e: xor ecx, ecx; mov word [esi+0x1d0], cx
      this.field_0x18 = 0;                                 // 0x430715: mov [esi+0x18], ecx (second store, Players.md quirk 3)
      this.field_0xce = 0xea61;                            // 0x430718: mov word [esi+0xce], 0xea61
      bx = 0;                                             // 0x430721: mov ebx, ecx
      do {
        // 0x430723..0x430728: fldz; movsx ecx, bx; lea ecx, [esi+4*ecx]
        this.field_0xf8[i16(bx)] = toFloat32(fromInt32(0));    // 0x43072b: fstp dword [ecx+0xf8]
        this.field_0xe4[i16(bx)] = 0;                          // 0x430731..0x430733: xor edx, edx; mov [ecx+0xe4], edx
        this.field_0xd0[i16(bx)] = 0;                          // 0x430739: mov [ecx+0xd0], edx
        this.field_0x10c[i16(bx)] = toFloat32(fromInt32(0));   // 0x43073f..0x430741: fldz; fstp dword [ecx+0x10c]
        bx = (bx + 1) & 0xffff;                               // 0x430747: inc bx
      } while (bx < 0x5);                                     // 0x430749..0x43074d: cmp bx, 5; jb 0x430723 (unsigned)
      this.field_0x1d2 = 1;                                // 0x43074f: mov word [esi+0x1d2], 1
      return this;                                         // 0x430758: mov eax, esi; 0x43075f: ret 0xc
    }

    vt5c(...args: any[]): any { return (this as any).recomputeEconomy(...args); }   // call sites not yet resolved

    vt60(...args: any[]): any { return (this as any).getCash(...args); }   // call sites not yet resolved

    vt64(...args: any[]): any { return (this as any).getNetIncome(...args); }   // call sites not yet resolved

    vt68(...args: any[]): any { return (this as any).addIncome(...args); }   // call sites not yet resolved

    vt6c(...args: any[]): any { return (this as any).spendMoney(...args); }   // call sites not yet resolved

    vt70(...args: any[]): any { return (this as any).canAfford(...args); }   // call sites not yet resolved

    vt74(...args: any[]): any { return (this as any).getName(...args); }   // call sites not yet resolved

    vt78(...args: any[]): any { return (this as any).setName(...args); }   // call sites not yet resolved

    vt7c(...args: any[]): any { return (this as any).isPlayer(...args); }   // call sites not yet resolved

    vt80(...args: any[]): any { return (this as any).onUnitNotify(...args); }   // call sites not yet resolved

    vt84(...args: any[]): any { return (this as any).countBases(...args); }   // call sites not yet resolved

    vt88(...args: any[]): any { return (this as any).getPlayerNumber(...args); }   // call sites not yet resolved

    vt8c(...args: any[]): any { return (this as any).findHeadquarters(...args); }   // call sites not yet resolved

    vt90(...args: any[]): any { return (this as any).setHeadquarters(...args); }   // call sites not yet resolved

    vt98(...args: any[]): any { return (this as any).getEpisodeId(...args); }   // call sites not yet resolved

    vt9c(...args: any[]): any { return (this as any).setBribePanelEnabled(...args); }   // call sites not yet resolved

    vta0(...args: any[]): any { return (this as any).isBribePanelEnabled(...args); }   // call sites not yet resolved

    vta4(...args: any[]): any { return (this as any).getMarketShare(...args); }   // call sites not yet resolved

    vtb8(...args: any[]): any { return (this as any).hasFavoursFor(...args); }   // call sites not yet resolved

    vtbc(...args: any[]): any { return (this as any).spendFavoursFor(...args); }   // call sites not yet resolved

    vtc0(...args: any[]): any { return (this as any).getFavourPoints(...args); }   // call sites not yet resolved

    vtc8(...args: any[]): any { return (this as any).setBribeTotal(...args); }   // call sites not yet resolved

    vtcc(...args: any[]): any { return (this as any).canOpenBusiness(...args); }   // call sites not yet resolved

    vtd0(...args: any[]): any { return (this as any).getBusinessPolicePoints(...args); }   // call sites not yet resolved

    vtd4(...args: any[]): any { return (this as any).runTimedSkillEffects(...args); }   // call sites not yet resolved

    vtd8(...args: any[]): any { return (this as any).hasGangsters(...args); }   // call sites not yet resolved

    vtdc(...args: any[]): any { return (this as any).setRelation(...args); }   // call sites not yet resolved

    vte0(...args: any[]): any { return (this as any).getRelation(...args); }   // call sites not yet resolved

    vte4(...args: any[]): any { return (this as any).getMessageGroup(...args); }   // call sites not yet resolved

    vte8(...args: any[]): any { return (this as any).setMessageGroup(...args); }   // call sites not yet resolved

    vtec(...args: any[]): any { return (this as any).fillRecruitMenu(...args); }   // call sites not yet resolved

    vtf4(...args: any[]): any { return (this as any).orderRecruit(...args); }   // call sites not yet resolved

    vtf8(...args: any[]): any { return (this as any).getFbiRaidProgress(...args); }   // call sites not yet resolved

    vt100(...args: any[]): any { return (this as any).isInvestigationActive(...args); }   // call sites not yet resolved

    vt108(...args: any[]): any { return (this as any).startBlackmailRumour(...args); }   // call sites not yet resolved

    vt11c(...args: any[]): any { return (this as any).cutBribeTotals(...args); }   // call sites not yet resolved
}

// Port of sub_432439 — PseudoC-result/sub_432439.c; disasm 0x432439
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 0 of the jump table at 0x48881c
// (dispatch 0x432432 `jmp dword [4*ebx + 0x48881c]`). Its code is ported inline in sub_4323f0 above.
export const sub_432439 = unported('sub_432439'); // fragment of sub_4323f0 (jump-table case 0), not an entry point

// Port of sub_432466 — PseudoC-result/sub_432466.c; disasm 0x432466
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 1 of the jump table at 0x48881c.
export const sub_432466 = unported('sub_432466'); // fragment of sub_4323f0 (jump-table case 1), not an entry point

// Port of sub_432493 — PseudoC-result/sub_432493.c; disasm 0x432493
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 2 of the jump table at 0x48881c.
export const sub_432493 = unported('sub_432493'); // fragment of sub_4323f0 (jump-table case 2), not an entry point

// Port of sub_4324c0 — PseudoC-result/sub_4324c0.c; disasm 0x4324c0
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 3 of the jump table at 0x48881c.
export const sub_4324c0 = unported('sub_4324c0'); // fragment of sub_4323f0 (jump-table case 3), not an entry point

// Port of sub_4324ed — PseudoC-result/sub_4324ed.c; disasm 0x4324ed
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 4 of the jump table at 0x48881c.
export const sub_4324ed = unported('sub_4324ed'); // fragment of sub_4323f0 (jump-table case 4), not an entry point

// Port of sub_43251a — PseudoC-result/sub_43251a.c; disasm 0x43251a
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 5 of the jump table at 0x48881c.
export const sub_43251a = unported('sub_43251a'); // fragment of sub_4323f0 (jump-table case 5), not an entry point

// Port of sub_432544 — PseudoC-result/sub_432544.c; disasm 0x432544
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 6 of the jump table at 0x48881c.
export const sub_432544 = unported('sub_432544'); // fragment of sub_4323f0 (jump-table case 6), not an entry point

// Port of sub_43256e — PseudoC-result/sub_43256e.c; disasm 0x43256e
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 7 of the jump table at 0x48881c.
export const sub_43256e = unported('sub_43256e'); // fragment of sub_4323f0 (jump-table case 7), not an entry point

// Port of sub_432598 — PseudoC-result/sub_432598.c; disasm 0x432598
// Not a function: _abi.json "fragment_of": ["sub_4323f0"]; entry 8 of the jump table at 0x48881c.
export const sub_432598 = unported('sub_432598');
