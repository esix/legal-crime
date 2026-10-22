// CCommand_Id21 — vtable 0x483948, base CCommand 0x483830, size 0x38, factory id 0x15
// (ControlsCommands.md §3.13 / §3.1.1). Own fields: +0x28 ptr (target object), +0x2c int32 (table index),
// +0x30 / +0x34 embedded CPtr (start / end timestamps). Heap buffers: +0x14 int16[1] = target id,
// +0x1c int32[1] = table index (row of the 0x30-byte table at 0x4817f4).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u16 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { div, fromInt32, toFloat32 } from "../runtime/x87.js";
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { postGameMessage } from "./free_407e51.js";
import { getBusinessValueTier } from "./free_41bf1c.js";
// </imports>

// vtable 0x483948
export class CCommand_Id21 extends CCommand {
    // Port of sub_427050 — PseudoC-result/sub_427050.c; ghidra fcn.00427050.c (absent); disasm 0x427050
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x4273ea). event is read as a word.
    // Table at 0x4817f4 (stride 0x30, read-only, _globals.md B.1): +0x8 (0x4817fc) int32, +0x14 (0x481808) int32
    // duration, +0x1c (0x481810) int32 class, +0x24 (0x481818) 16-bit flag.
    onTimerEvent(eventCode: any): any {
      if ((eventCode & 0xffff) === 0x1) {          // 0x42705b..0x427060: cmp word [ebp+8], 1; jne 0x42737a
        const var_58 = this.getIssuingPlayer(); // 0x427066..0x42706d: ecx = edi; call [vt+0x78] (GetPlayer); [ebp-0x58] = eax
        // 0x427070..0x42707f: push dword [[edi+0x14]] (int16 element, widened push; world vt+4 reads a word);
        //                     [ebp-0x38] = &edi->field_0x8; ecx = world; call [vt+4]
        this.targetBuilding = this.world.getObjectById(this.actorIds[0]);   // 0x427082..0x427085: mov [edi+0x28], eax
        // [ebp-0x34] = &edi->field_0x28 (0x42708b); the pointer is re-read through it at each use below.
        if (var_58 === 0) {                   // 0x427087/0x42708e: cmp dword [ebp-0x58], 0; je 0x4273df
          return 1;                           // 0x4273df: mov eax, 1
        }
        if (!var_58.isAlive()) {   // 0x427094..0x42709e: ecx = [ebp-0x58]; call [vt+0x54]; test eax, eax; je 0x4273df
          return 1;
        }
        if (!this.targetBuilding) {                // 0x4270a4..0x4270ab: ecx = [[ebp-0x34]]; test ecx, ecx; je 0x4273df
          return 1;
        }
        if (this.targetBuilding.getCurrentCommand()) {   // 0x4270b1..0x4270bb: call [vt+0xa0]; test eax, eax; jne 0x4273df
          return 1;
        }
        this.newBusinessType = this.params[0] | 0;   // 0x4270c1..0x4270c9: eax = [[edi+0x1c]]; mov [edi+0x2c], eax
        // [ebp-0x2c] = &edi->field_0x2c (0x4270d2); the index is re-read through it at each use below.
        const var_54 = zeroInit({}, 'CPtr');  // [ebp-0x54] stack CPtr (decision X2 / X3)
        const var_50 = zeroInit({}, 'CPtr');  // [ebp-0x50] stack CPtr
        // 0x4270cb..0x4270d7: lea eax, [ebp-0x54]; push eax; ecx = world; call sub_43c150 (ret 4); 0x4270dc: push dword [eax]
        // 0x4270de..0x4270e5: lea eax, [ebp-0x50]; push eax; lea ecx, [edi+0x30]; call sub_420a90
        this.startTime.setValueAndCopyTo(var_50, this.world.copyGameTimeTo(var_54).field_0x0);
        const var_4c = zeroInit({}, 'CPtr');  // [ebp-0x4c] stack CPtr
        const var_48 = zeroInit({}, 'CPtr');  // [ebp-0x48] stack CPtr
        const var_44 = zeroInit({}, 'CPtr');  // [ebp-0x44] stack CPtr
        // 0x4270ea..0x4270fa: lea eax, [ebp-0x4c]; push eax; ecx = world; call sub_43c150; ecx = eax; call sub_403430
        const eax_1 = this.world.copyGameTimeTo(var_4c).getValue();
        // 0x4270ff..0x427107: edx = [[ebp-0x2c]] * 0x30; add eax, dword [edx+0x481808] (32-bit add)
        const eax_2 = (eax_1 + ro_i32(0x481808 + Math.imul(this.newBusinessType, 0x30))) | 0;
        // 0x42710d..0x427111: push eax; lea ecx, [ebp-0x48]; call sub_402cb0; 0x427116: push dword [eax]
        // 0x427118..0x42711f: lea eax, [ebp-0x44]; push eax; lea ecx, [edi+0x34]; call sub_420a90
        this.endTime.setValueAndCopyTo(var_44, var_48.setValue(eax_2).field_0x0);
        // 0x427124..0x427130: push dword [[ebp-0x2c]] (index); ecx = [[ebp-0x34]] (target); call [vt+0x180]
        const eax_3 = this.targetBuilding.getPriceOfType(this.newBusinessType);
        // 0x427136..0x42713c: push eax; ecx = [ebp-0x58] (player); call [vt+0x70]
        if (!var_58.canAfford(eax_3)) {   // 0x42713f..0x427141: test eax, eax; je 0x42741e
          // 0x42741e..0x427429: ecx = world; call sub_43c184; cmp eax, [ebp-0x58]; jne 0x4273df
          if (this.world.getLocalPlayer() === var_58) {
            // 0x42742b..0x427434: push 1; push 0x19; ecx = 0x4a0cc0; call sub_467000 (string table)
            const str_1 = G.data_4a0cc0.getString(0x19, 1);
            // 0x427439: push eax (string); 0x42743a..0x42743f: ecx = [edi+0x28]; call [vt+0x60] (no stack slot,
            // _abi.md §8: the string push survives it); 0x427442..0x42744a: push eax; push 1; call sub_408a70; add esp, 0xc
            postGameMessage(1, this.targetBuilding.getPosition(), str_1);
          }
          return 1;                           // 0x42744d: jmp 0x4273df
        }
        // 0x427147..0x427163: ecx = [[ebp-0x2c]]; cmp dword [ecx*0x30+0x481810], 0; jne 0x427169;
        //                     push ecx; call sub_4212c2; add esp, 4; test eax, eax; je 0x427311
        let take: any = false;                     // true = jump to 0x427311
        if (ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 0 && getBusinessValueTier(this.newBusinessType) === 0) {
          take = true;
        }
        // 0x427169..0x427197: [..+0x481810] == 0 && sub_4212c2(idx) == 1 && player->vt[0xbc](0x23) != 0 → 0x427311
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 0 && getBusinessValueTier(this.newBusinessType) === 1) {
          if (var_58.spendFavoursFor(0x23)) {   // 0x427188..0x427197: push 0x23; ecx = [ebp-0x58]; call [vt+0xbc]; test; jne
            take = true;
          }
        }
        // 0x42719d..0x4271cb: [..+0x481810] == 0 && sub_4212c2(idx) == 2 && player->vt[0xbc](0x28) != 0 → 0x427311
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 0 && getBusinessValueTier(this.newBusinessType) === 2) {
          if (var_58.spendFavoursFor(0x28)) {   // 0x4271bc..0x4271cb
            take = true;
          }
        }
        // 0x4271d1..0x427202: [..+0x481810] == 1 (ebx = 1) && sub_4212c2(idx) == 0 && player->vt[0xbc](0x25) != 0
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 1 && getBusinessValueTier(this.newBusinessType) === 0) {
          if (var_58.spendFavoursFor(0x25)) {   // 0x4271f3..0x427202
            take = true;
          }
        }
        // 0x427208..0x427234: [..+0x481810] == 1 && sub_4212c2(idx) == 1 && player->vt[0xbc](0x2a) != 0
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 1 && getBusinessValueTier(this.newBusinessType) === 1) {
          if (var_58.spendFavoursFor(0x2a)) {   // 0x427225..0x427234
            take = true;
          }
        }
        // 0x42723a..0x427267: [..+0x481810] == 1 && sub_4212c2(idx) == 2 && player->vt[0xbc](0x30) != 0
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 1 && getBusinessValueTier(this.newBusinessType) === 2) {
          if (var_58.spendFavoursFor(0x30)) {   // 0x427258..0x427267
            take = true;
          }
        }
        // 0x42726d..0x42729e: [..+0x481810] == 2 (esi = 2) && sub_4212c2(idx) == 0 && player->vt[0xbc](0x2e) != 0
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 2 && getBusinessValueTier(this.newBusinessType) === 0) {
          if (var_58.spendFavoursFor(0x2e)) {   // 0x42728f..0x42729e
            take = true;
          }
        }
        // 0x4272a0..0x4272cc: [..+0x481810] == 2 && sub_4212c2(idx) == 1 && player->vt[0xbc](0x33) != 0
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 2 && getBusinessValueTier(this.newBusinessType) === 1) {
          if (var_58.spendFavoursFor(0x33)) {   // 0x4272bd..0x4272cc
            take = true;
          }
        }
        // 0x4272ce..0x4272fa: [..+0x481810] == 2 && sub_4212c2(idx) == 2 && player->vt[0xbc](0x1f) != 0
        if (!take && ro_i32(0x481810 + Math.imul(this.newBusinessType, 0x30)) === 2 && getBusinessValueTier(this.newBusinessType) === 2) {
          if (var_58.spendFavoursFor(0x1f)) {   // 0x4272eb..0x4272fa
            take = true;
          }
        }
        if (!take) {
          // 0x4272fc..0x42730b: ecx = [[ebp-0x2c]] * 0x30; cmp dword [ecx+0x4817fc], 5; jne 0x4273ed
          if (ro_i32(0x4817fc + Math.imul(this.newBusinessType, 0x30)) !== 5) {
            // 0x4273ed..0x4273f8: ecx = [edi+8]; call sub_43c184; cmp eax, [ebp-0x58]; jne 0x4273df
            if (this.world.getLocalPlayer() === var_58) {
              // 0x4273fa..0x427403: push 0; push 0x19; ecx = 0x4a0cc0; call sub_467000
              const str_0 = G.data_4a0cc0.getString(0x19, 0);
              // 0x427408: push eax (string); 0x427409..0x42740e: ecx = [edi+0x28]; call [vt+0x60] (no stack slot,
              // _abi.md §8); 0x427411..0x427419: push eax; push 1; call sub_408a70; add esp, 0xc
              postGameMessage(1, this.targetBuilding.getPosition(), str_0);
            }
            return 1;                         // 0x42741c: jmp 0x4273df
          }
        }
        // 0x427311: 0x427311..0x42731d: push dword [[ebp-0x2c]]; ecx = [[ebp-0x34]]; call [vt+0x180]
        const eax_4 = this.targetBuilding.getPriceOfType(this.newBusinessType);
        var_58.spendMoney(eax_4);   // 0x427323..0x427329: push eax; ecx = [ebp-0x58]; call [vt+0x6c]
        this.targetBuilding.setCurrentCommand(this);   // 0x42732c..0x427334: push edi; ecx = [[ebp-0x34]]; call [vt+0x9c]
        const var_40 = zeroInit({}, 'CPtr');  // [ebp-0x40] stack CPtr
        const var_3c = zeroInit({}, 'CPtr');  // [ebp-0x3c] stack CPtr
        // 0x42733a..0x42734a: lea eax, [ebp-0x40]; push eax; ecx = world; call sub_43c150; ecx = eax; call sub_403430
        const eax_5 = this.world.copyGameTimeTo(var_40).getValue();
        // 0x42734f..0x427357: ecx = [[ebp-0x2c]] * 0x30; add eax, dword [ecx+0x481808]
        const eax_6 = (eax_5 + ro_i32(0x481808 + Math.imul(this.newBusinessType, 0x30))) | 0;
        // 0x42735d..0x427361: push eax; lea ecx, [ebp-0x3c]; call sub_402cb0; 0x427366: push dword [eax]
        // 0x427368..0x427373: push 0x3e8; push edi; ecx = world; call sub_43af10
        this.world.scheduleEvent(this, 0x3e8, var_3c.setValue(eax_6).field_0x0);
        return 1;                             // 0x427378: jmp 0x4273df
      }
      // 0x42737a..0x427380: cmp word [ebp+8], 0x3e8; jne 0x4273df
      if ((eventCode & 0xffff) !== 0x3e8) {
        return 1;                             // 0x4273df: mov eax, 1
      }
      // 0x427382..0x42738b: lea eax, [edi+0x28]; cmp dword [eax], 0; [ebp-4] = eax; je 0x4273df
      if (this.targetBuilding === 0) {
        return 1;
      }
      // 0x42738d..0x42739b: ecx = [edi+0x2c] * 0x30; cmp word [ecx+0x481818], 0; je 0x4273b6
      if (ro_u16(0x481818 + Math.imul(this.newBusinessType, 0x30)) !== 0) {
        // 0x42739d: push 0x1f; 0x42739f..0x4273a3: ecx = edi; call [vt+0x78] (GetPlayer, no stack slot;
        // _abi.md §8: the 0x1f push is the argument of the following call); 0x4273a6: mov ebx, eax
        const ebx = this.getIssuingPlayer();
        // 0x4273a8..0x4273ac: ecx = ebx; call [vt+0xbc]
        if (!ebx.spendFavoursFor(0x1f)) {   // 0x4273b2..0x4273b4: test eax, eax; je 0x4273df
          return 1;
        }
      }
      // 0x4273b6..0x4273c0: push dword [edi+0x2c]; ecx = [[ebp-4]]; call [vt+0x17c]
      this.targetBuilding.setBusinessType(this.newBusinessType);
      this.finishCommand();                  // 0x4273c6..0x4273ca: ecx = edi; call [vt+0x88]
      this.targetBuilding.setCurrentCommand(0);   // 0x4273d0..0x4273d9: push 0; ecx = [[ebp-4]]; call [vt+0x9c]
      return 1;                               // 0x4273df: mov eax, 1
    }

    // Port of sub_427450 — PseudoC-result/sub_427450.c; ghidra fcn.00427450.c (absent); disasm 0x427450
    // vtable slot +0x80 (progress); thiscall (this, out float*), ret 4 (0x4274b2).
    // *out = (float)((now - start) / (end - start)), x87 division of two int32 values; returns out.
    getProgress(outProgress: any): any {
      const var_14 = zeroInit({}, 'CPtr');    // [ebp-0x14] stack CPtr
      // 0x427459..0x427467: lea eax, [ebp-0x14]; push eax; ecx = [ebx+8]; call sub_43c150; ecx = eax; call sub_403430
      const eax_1 = this.world.copyGameTimeTo(var_14).getValue();
      // 0x42746c: push eax; 0x42746d..0x427470: lea ecx, [ebx+0x30]; call sub_403430 (ecx preserved = &+0x30)
      const edx_1 = this.startTime.getValue();
      // 0x427475..0x42747a: edx = eax; pop eax; sub eax, edx; [ebp-0x1c] = eax
      const var_1c_1 = (eax_1 - edx_1) | 0;
      const var_10 = fromInt32(var_1c_1);     // 0x42747d: fild dword [ebp-0x1c]; 0x427486: fstp tbyte [ebp-0x10]
      // 0x427480: [ebp-4] = ecx (= &ebx->field_0x30, left by sub_403430)
      // 0x427483..0x427489: lea ecx, [ebx+0x34]; call sub_403430; 0x42748e: push eax
      const eax_2 = this.endTime.getValue();
      // 0x42748f..0x427492: ecx = [ebp-4] (&+0x30); call sub_403430
      const ecx_2 = this.startTime.getValue();
      // 0x427497..0x42749c: ecx = eax; pop eax; sub eax, ecx; [ebp-0x1c] = eax
      const var_1c_2 = (eax_2 - ecx_2) | 0;
      const st0 = fromInt32(var_1c_2);        // 0x42749f: fild dword [ebp-0x1c]
      // 0x4274a2: fld tbyte [ebp-0x10]; 0x4274a5: fxch st(1); 0x4274a7: fdivp st(1), st → st1 / st0 = var_10 / st0
      const q = div(var_10, st0);
      outProgress.set(toFloat32(q));                 // 0x4274a9..0x4274ac: eax = [ebp+8]; fstp dword [eax]
      return outProgress;                            // eax = [ebp+8] at 0x4274b2 (ret 4)
    }

    // Port of sub_4297f0 — PseudoC-result/sub_4297f0.c; ghidra fcn.004297f0.c (absent); disasm 0x4297f0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x15;                            // 0x4297f3: mov al, 0x15
    }

    // Port of sub_429800 — PseudoC-result/sub_429800.c; ghidra fcn.00429800.c (absent); disasm 0x429800
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x42982a).
    destroyCommand(flags: any): any {
      if (this) {                             // 0x429806..0x429808: test ebx, ebx; je 0x429826
        setClass(this, CCommand_Id21);              // 0x42980a: mov dword [ebx], 0x483948
        this.destructCommand();                     // 0x429810..0x429812: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x429817..0x42981b: test byte [ebp+8], 1; je 0x429826
          crtOperatorDelete(this);                   // 0x42981d..0x429823: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                            // 0x429826: mov eax, ebx
    }

    // Port of sub_427000 — PseudoC-result/sub_427000.c; ghidra fcn.00427000.c; disasm 0x427000
    // ctor: thiscall (this, world, obj, index), ret 0xc (0x42704d).
    /** Constructor (CCommand_Id21). */
    initCommandId21(world: any, obj: any, index: any): any {
      this.initCommand(world);                 // 0x427006..0x42700b: push [ebp+8]; ecx = ebx; CCommand ctor(world)
      this.startTime.clearValue();            // 0x427010..0x427013: lea ecx, [ebx+0x30]; call sub_4208f0 (CPtr init)
      this.endTime.clearValue();            // 0x427018..0x42701b: lea ecx, [ebx+0x34]; call sub_4208f0 (CPtr init)
      setClass(this, CCommand_Id21);                // 0x427020: mov dword [ebx], 0x483948
      CCommand.prototype.allocArgLists.call(this, 1, 0, 1);              // 0x427026..0x42702e: push 1; push 0; push 1; ecx = ebx (AllocBuffers n14=1, n18=0, n1c=1)
      const ax = obj.getObjectId();      // 0x427033..0x427038: ecx = [ebp+0xc]; call [vt+8] (GetId16, returns ax)
      this.actorIds[0] = (ax << 16) >> 16;  // 0x42703b..0x42703e: mov word [[ebx+0x14]], ax (int16 element)
      this.params[0] = index | 0;          // 0x427041..0x427047: eax = [ebp+0x10]; mov dword [[ebx+0x1c]], eax
      return this;                            // 0x427049: mov eax, ebx
    }

    // Port of sub_4302e0 — PseudoC-result/sub_4302e0.c; ghidra fcn.004302e0.c; disasm 0x4302e0
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430309).
    /** Default constructor (CCommand_Id21). */
    initCommandId21Default(): any {
      this.initCommand(0);                    // 0x4302e6..0x4302ea: push 0; ecx = ebx; CCommand ctor(world = 0)
      this.startTime.clearValue();            // 0x4302ef..0x4302f2: lea ecx, [ebx+0x30]; call sub_4208f0
      this.endTime.clearValue();            // 0x4302f7..0x4302fa: lea ecx, [ebx+0x34]; call sub_4208f0
      setClass(this, CCommand_Id21);                // 0x4302ff: mov dword [ebx], 0x483948
      return this;                            // 0x430305: mov eax, ebx
    }
}

