// CLocalPlayer — vtable 0x488f5c, base CPlayer, size 0x1d4 (Players.md §2 "CLocalPlayer").
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { i16, urem32 } from "../runtime/mem.js";
import { sub_402cb0, sub_403430 } from "./CPtr.js";
import { CPlayer, setClass } from "./classes.ts";
import { sub_46a378 } from "./crt.js";
import { sub_402d20 } from "./free_402d20.js";
import { sub_416790 } from "./free_40f126.js";
// </imports>

// vtable 0x488f5c
export class CLocalPlayer extends CPlayer {
    // Port of sub_438410 — PseudoC-result/sub_438410.c; ghidra fcn.00438410.c (absent); disasm 0x438410
    // vtable slot +0x80; ret 0xc (0x438434): 3 stack slots. ecx is never read (Players.md §2), but as a
    // vtable-slot target it takes ecx first (§7a Q1; _abi.json vslot_ecx_added): arg1 = ecx (unused),
    // s0 = [ebp+8] (unused), s1 = [ebp+0xc] (read as int16), s2 = [ebp+0x10] (object).
    onUnitNotify(unit: any, code: any, target: any): any {
      const eax = i16(code);            // 0x438413: movsx eax, word [ebp+0xc]
      if (eax === 1) {                // 0x438417..0x43841a: cmp eax, 1; je 0x438428
        // 0x438428..0x43842d: ecx = [ebp+0x10]; call [vt+0xe0]
        return target.updateRelation();
      }
      if (eax === 2) {                // 0x43841c..0x43841f: cmp eax, 2; je 0x438428
        return target.updateRelation();   // 0x438428..0x43842d
      }
      if (eax === 3) {                // 0x438421..0x438424: cmp eax, 3; je 0x438433
        return eax;                   // 0x438433: eax = movsx(s1) is returned
      }
      return eax;                     // 0x438426: jmp 0x438433; eax = movsx(s1) is returned
    }

    // Port of sub_438437 — PseudoC-result/sub_438437.c; ghidra fcn.00438437.c (absent); disasm 0x438437
    // vtable slot +0x24; fastcall (this), plain ret (0x438488).
    onAddedToWorld(): any {
      const var_8 = zeroInit({}, 'CPtr');   // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_4 = zeroInit({}, 'CPtr');   // [ebp-0x4] stack CPtr (decision X2 / X3)
      // 0x438440..0x438447: lea eax, [ebp-8]; push eax; ecx = [ebx+8]; call sub_43c150
      const eax_1 = this.field_0x8.copyGameTimeTo(var_8);
      const now = sub_403430(eax_1);        // 0x43844c..0x43844e: ecx = eax; call sub_403430
      // 0x438453: push eax (now)
      // 0x438454..0x438456: mov eax, ebx; push eax — pushes the object's own pointer value
      // UNVERIFIED (Players.md Q7): the dividend is (uint32)this, the heap address of the object.
      // JS objects have no address; 0 is used as a stand-in, so the remainder below is always 0.
      const thisAddr = 0;
      const eax_2 = sub_416790();           // 0x438457: call sub_416790 (does not read ecx; returns 0x3c)
      const ecx = Math.imul(eax_2, 0x1e);   // 0x43845c: imul ecx, eax, 0x1e
      // 0x43845f..0x438462: pop eax (= this); xor edx, edx; div ecx (unsigned)
      const edx = urem32(thisAddr, ecx, 0x438462);
      const eax_3 = (now + edx) | 0;        // 0x438464..0x438465: pop eax (= now); add eax, edx
      // 0x438467..0x43846b: push eax; lea ecx, [ebp-4]; call sub_402cb0
      const eax_4 = sub_402cb0(var_4, eax_3);
      // 0x438470..0x438478: push dword [eax]; push 0x65; push ebx; ecx = [ebx+8]; call sub_43af10
      this.field_0x8.scheduleEvent(this, 0x65, eax_4.field_0x0);
      return super.onAddedToWorld();              // 0x43847d..0x43847f: ecx = ebx; call sub_430980 (its eax is returned)
    }

    // Port of sub_438490 — PseudoC-result/sub_438490.c; ghidra fcn.00438490.c (absent); disasm 0x438490
    // vtable slot +0x2c; thiscall (this, s0), ret 4 (0x438529 / 0x43853b). s0 is compared as a word.
    onTimerEvent(eventCode: any): any {
      // 0x43849a..0x4384a3: mov eax, 0x65; cmp word [ebp+8], ax; jne 0x43852c
      if (i16(eventCode) !== 0x65) {
        // 0x43852c..0x438531: push dword [ebp+8]; ecx = ebx; call sub_430a58.
        // eax is not reloaded afterwards, so sub_430a58's result is returned (PseudoC's `return 1` is wrong).
        return super.onTimerEvent(eventCode);
      }
      let esi: any = sub_46a378(0x28);           // 0x4384a9..0x4384ab: push 0x28; call operator new
      if (esi) {                            // 0x4384b5..0x4384b7: test esi, esi; je 0x4384ce
        zeroInit(esi, 'CCommand_Id26');     // decision X2 (ctor sub_4287f0 = CCommand_Id26)
        const eax_1 = this.field_0x8.getCategoryFactors();       // 0x4384b9..0x4384bc: ecx = [ebx+8]; call sub_438540
        // 0x4384c1..0x4384c7: push eax; push [ebx+8]; ecx = esi; call sub_4287f0
        esi = esi.initCommandId26(this.field_0x8, eax_1);
      }
      // 0x4384ce..0x4384d7: push esi; lea ecx, [ebx+8]; [ebp-4] = ecx (&this->field_0x8, register-local
      // only, Players.md §1 "&+0x8"); ecx = [ecx]; call sub_43b297
      this.field_0x8.issueCommand(esi);
      const var_c = zeroInit({}, 'CPtr');   // [ebp-0xc] stack CPtr (decision X2 / X3)
      const var_10 = zeroInit({}, 'CPtr');  // [ebp-0x10] stack CPtr (decision X2 / X3)
      const var_8 = zeroInit({}, 'CPtr');   // [ebp-0x8] stack CPtr (decision X2 / X3)
      const eax_2 = sub_416790();           // 0x4384dc: call sub_416790 (does not read ecx; returns 0x3c)
      const ecx = Math.imul(eax_2, 0x1e);   // 0x4384e1: imul ecx, eax, 0x1e
      // 0x4384e4..0x4384e8: push ecx; lea ecx, [ebp-0xc]; call sub_402cb0
      const eax_3 = sub_402cb0(var_c, ecx);
      const s1 = eax_3.field_0x0;           // 0x4384ed: push dword [eax] (becomes sub_402d20's 2nd slot)
      // 0x4384ef..0x4384f8: lea ecx, [ebp-0x10]; push ecx; ecx = [[ebp-4]] (world); call sub_43c150
      const eax_4 = this.field_0x8.copyGameTimeTo(var_10);
      // 0x4384fd..0x438504: push dword [eax]; call sub_402d20 (cdecl); add esp, 8
      const eax_5 = sub_402d20(eax_4.field_0x0, s1);
      // 0x438507..0x43850b: push eax; lea ecx, [ebp-8]; call sub_402cb0
      const eax_6 = sub_402cb0(var_8, eax_5);
      // 0x438510..0x43851a: push dword [eax]; push 0x65; push ebx; ecx = [[ebp-4]] (world); call sub_43af10
      this.field_0x8.scheduleEvent(this, 0x65, eax_6.field_0x0);
      return 1;                             // 0x43851f: mov eax, 0x1
    }

    // Port of sub_4383e0 — PseudoC-result/sub_4383e0.c; ghidra fcn.004383e0.c; disasm 0x4383e0
    // ctor: thiscall (this, s0, s1, s2), ret 0xc (0x438407).
    /** Constructor (CLocalPlayer). */
    initLocalPlayer(arg2: any, arg3: any, arg4: any): any {
      // 0x4383e6..0x4383f1: push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]; ecx = this; call sub_4305a0 (CPlayer ctor)
      this.initPlayer(arg2, arg3, arg4);
      setClass(this, CLocalPlayer);        // 0x4383f6: mov dword [ebx], 0x488f5c
      this.field_0xc = 1;             // 0x4383fc: mov dword [ebx+0xc], 0x1 (int32)
      return this;                    // 0x438403: mov eax, ebx
    }
}
