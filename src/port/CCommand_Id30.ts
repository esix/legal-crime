// CCommand_Id30 — vtable 0x483c98, base CCommand 0x483830, size 0x30, factory id 0x1e
// (ControlsCommands.md §3.15 / §3.1.1). Own fields: +0x28 / +0x2c CPtr timestamps (nested { field_0x0 }, X3).
// Heap buffer (sub_4289a0): +0x14 int16[1] = object id.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { div, fromInt32, toFloat32 } from "../runtime/x87.js";
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { addGameTime } from "./free_402d20.js";
import { getBaseTimeInterval } from "./free_40f126.js";
// </imports>

// vtable 0x483c98
export class CCommand_Id30 extends CCommand {
    // Port of sub_4289e8 — PseudoC-result/sub_4289e8.c; ghidra fcn.004289e8.c (absent); disasm 0x4289e8
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x428a1e / 0x428b3c / 0x428b60).
    onTimerEvent(eventCode: any): any {
      const var_24 = zeroInit({}, 'CPtr');    // [ebp-0x24] stack CPtr (decision X2 / X3)
      const var_20 = zeroInit({}, 'CPtr');    // [ebp-0x20] stack CPtr (decision X2 / X3)
      const var_1c = zeroInit({}, 'CPtr');    // [ebp-0x1c] stack CPtr (decision X2 / X3)
      const var_18 = zeroInit({}, 'CPtr');    // [ebp-0x18] stack CPtr (decision X2 / X3)
      const var_14 = zeroInit({}, 'CPtr');    // [ebp-0x14] stack CPtr (decision X2 / X3)
      const var_10 = zeroInit({}, 'CPtr');    // [ebp-0x10] stack CPtr (decision X2 / X3)
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr (decision X2 / X3)
      // 0x4289f3..0x4289fd: ecx = [esi+0x14]; push dword [ecx] (int16 element, argument-widening read);
      //                     ecx = [esi+8] (world); call [vt+0x4]
      const ebx = this.world.getObjectById(this.actorIds[0]);   // 0x428a00: mov ebx, eax
      const edi = this.getIssuingPlayer();      // 0x428a02..0x428a09: ecx = esi; call [vt+0x78] (GetPlayer); mov edi, eax
      if (!ebx || !edi) {                     // 0x428a0b..0x428a11: test ebx, ebx; je 0x428a13; test edi, edi; jne 0x428a21
        return 1;                             // 0x428a13: mov eax, 1
      }
      if (((eventCode << 16) >> 16) === 1) {       // 0x428a21..0x428a26: cmp word [ebp+8], 1; jne 0x428a4d
        // 0x428a28..0x428a2f: lea ecx,[ebp-0x24]; push ecx; ecx = [esi+8]; call sub_43c150 (ret 4); 0x428a34: push dword [eax]
        const s1_1 = this.world.copyGameTimeTo(var_24).field_0x0;
        // 0x428a36..0x428a3d: lea ecx,[ebp-0x20]; push ecx; lea ecx,[esi+0x28]; call sub_420a90 (ret 8)
        this.repairStartTime.setValueAndCopyTo(var_20, s1_1);
        // 0x428a42..0x428a47: push esi; ecx = ebx; call [vt+0x9c]
        ebx.setCurrentCommand(this);
      }
      // 0x428a4d..0x428a51: ecx = ebx; call [vt+0xf4]; 0x428a57: push eax
      const eax_1 = ebx.getHitPoints();
      // 0x428a58..0x428a5c: ecx = ebx; call [vt+0xf8]; 0x428a62..0x428a64: mov ecx, eax; pop eax
      const ecx_1 = ebx.getMaxHitPoints();
      if (eax_1 === ecx_1) {                  // 0x428a65..0x428a67: cmp eax, ecx; je 0x428b3f
        this.finishCommand();                // 0x428b3f..0x428b43: ecx = esi; call [vt+0x88]
        ebx.setCurrentCommand(0);             // 0x428b49..0x428b4f: push 0; ecx = ebx; call [vt+0x9c]
        return 1;                             // 0x428b55: mov eax, 1
      }
      const eax_2 = getBaseTimeInterval();             // 0x428a6d: call sub_416790 (returns 0x3c); 0x428a72: push eax
      // 0x428a73..0x428a77: ecx = ebx; call [vt+0xf8]; 0x428a7d..0x428a7f: mov ecx, eax; push ecx
      const ecx_2 = ebx.getMaxHitPoints();
      // 0x428a80..0x428a84: ecx = ebx; call [vt+0xf4]; 0x428a8a: pop ecx
      const eax_3 = ebx.getHitPoints();
      const ecx_3 = (ecx_2 - eax_3) | 0;      // 0x428a8b: sub ecx, eax
      // 0x428a8d..0x428a8e: pop eax (= sub_416790 result); mul ecx (unsigned; low 32 bits in eax)
      // 0x428a90..0x428a97: mov ecx, 5; xor edx, edx (high half discarded); div ecx (unsigned)
      const eax_4 = ((Math.imul(eax_2, ecx_3) >>> 0) / 5) >>> 0;
      // 0x428a99..0x428a9d: push eax; lea ecx,[ebp-0x18]; call sub_402cb0 (ret 4); 0x428aa2: push dword [eax]
      // (this dword stays on the stack as sub_402d20's 2nd cdecl arg, _abi.md §8: sub_4289e8 0x428ab7 / 0x428aa2)
      const s1_2 = var_18.setValue(eax_4).field_0x0;
      // 0x428aa4..0x428ab0: lea ecx,[ebp-0x1c]; push ecx; lea ecx,[esi+8]; [ebp-4] = ecx (&this->field_0x8,
      //                     only dereferenced below); ecx = [ecx]; call sub_43c150 (ret 4); 0x428ab5: push dword [eax]
      const s0_2 = this.world.copyGameTimeTo(var_1c).field_0x0;
      const eax_5 = addGameTime(s0_2, s1_2);   // 0x428ab7..0x428abc: call sub_402d20 (cdecl); add esp, 8
      // 0x428abf..0x428ac3: push eax; lea ecx,[ebp-0x14]; call sub_402cb0 (ret 4); 0x428ac8: push dword [eax]
      const s1_3 = var_14.setValue(eax_5).field_0x0;
      // 0x428aca..0x428ad1: lea ecx,[ebp-0x10]; push ecx; lea ecx,[esi+0x2c]; call sub_420a90 (ret 8)
      this.repairEndTime.setValueAndCopyTo(var_10, s1_3);
      // 0x428ad6..0x428ade: push 0; push 5; ecx = ebx; call [vt+0xec]
      ebx.adjustHitPoints(5, 0);
      // 0x428ae4..0x428ae8: ecx = ebx; call [vt+0x160]
      const eax_6 = ebx.getRepairCost();
      edi.spendMoney(eax_6);           // 0x428aee..0x428af3: push eax; ecx = edi; call [vt+0x6c]
      // 0x428af6..0x428aff: lea ecx,[ebp-0xc]; push ecx; ecx = [[ebp-4]] (world); call sub_43c150 (ret 4)
      // 0x428b04..0x428b06: mov ecx, eax; call sub_403430; 0x428b0b: push eax
      const eax_7 = this.world.copyGameTimeTo(var_c).getValue();
      // 0x428b0c: call sub_416790 (returns 0x3c); 0x428b11..0x428b13: mov ecx, eax; pop eax
      const ecx_4 = getBaseTimeInterval();
      const eax_8 = (eax_7 + ecx_4) | 0;      // 0x428b14: add eax, ecx
      // 0x428b16..0x428b1a: push eax; lea ecx,[ebp-8]; call sub_402cb0 (ret 4); 0x428b1f: push dword [eax]
      const s2_4 = var_8.setValue(eax_8).field_0x0;
      // 0x428b21..0x428b2c: push 0x3eb; push esi; ecx = [[ebp-4]] (world); call sub_43af10 (ret 0xc)
      this.world.scheduleEvent(this, 0x3eb, s2_4);
      return 1;                               // 0x428b31: mov eax, 1
    }

    // Port of sub_428b63 — PseudoC-result/sub_428b63.c; ghidra fcn.00428b63.c (absent); disasm 0x428b63
    // vtable slot +0x80; thiscall (this, float *out), ret 4 (0x428bc5).
    // *out = (float)((now - +0x28) / (+0x2c - +0x28)) computed on the x87 stack (§12a); returns out.
    getProgress(outProgress: any): any {
      const var_14 = zeroInit({}, 'CPtr');    // [ebp-0x14] stack CPtr (decision X2 / X3)
      // 0x428b6c..0x428b73: lea eax,[ebp-0x14]; push eax; ecx = [ebx+8] (world); call sub_43c150 (ret 4)
      // 0x428b78..0x428b7a: mov ecx, eax; call sub_403430; 0x428b7f: push eax
      const eax_1 = this.world.copyGameTimeTo(var_14).getValue();
      // 0x428b80..0x428b83: lea ecx,[ebx+0x28]; call sub_403430 (preserves ecx); 0x428b88..0x428b8a: mov edx, eax; pop eax
      const edx_1 = this.repairStartTime.getValue();
      const var_1c_1 = (eax_1 - edx_1) | 0;   // 0x428b8b..0x428b8d: sub eax, edx; mov [ebp-0x1c], eax
      // 0x428b90: fild dword [ebp-0x1c]; 0x428b99: fstp tbyte [ebp-0x10] (kept as the X87 object)
      const var_10 = fromInt32(var_1c_1);
      // 0x428b93: mov [ebp-4], ecx (ecx = &ebx->field_0x28, preserved by sub_403430)
      // 0x428b96..0x428b9c: lea ecx,[ebx+0x2c]; call sub_403430; 0x428ba1: push eax
      const eax_2 = this.repairEndTime.getValue();
      // 0x428ba2..0x428ba5: ecx = [ebp-4] (&ebx->field_0x28); call sub_403430; 0x428baa..0x428bac: mov ecx, eax; pop eax
      const ecx_2 = this.repairStartTime.getValue();
      const var_1c_2 = (eax_2 - ecx_2) | 0;   // 0x428bad..0x428baf: sub eax, ecx; mov [ebp-0x1c], eax
      const st_b = fromInt32(var_1c_2);       // 0x428bb2: fild dword [ebp-0x1c]
      // 0x428bb5: fld tbyte [ebp-0x10]; 0x428bb8: fxch st(1) (st0 = st_b, st1 = var_10);
      // 0x428bba: fdivp st(1), st → st1 / st0
      const st0 = div(var_10, st_b);
      outProgress.set(toFloat32(st0));               // 0x428bbc..0x428bbf: eax = [ebp+8]; fstp dword [eax]
      return outProgress;                            // eax = [ebp+8] (0x428bbc) at ret
    }

    // Port of sub_429a10 — PseudoC-result/sub_429a10.c; ghidra fcn.00429a10.c (absent); disasm 0x429a10
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x1e;                            // 0x429a13: mov al, 0x1e
    }

    // Port of sub_429a20 — PseudoC-result/sub_429a20.c; ghidra fcn.00429a20.c (absent); disasm 0x429a20
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x429a4a).
    destroyCommand(flags: any): any {
      if (this) {                              // 0x429a26..0x429a28: test ebx, ebx; je 0x429a46
        setClass(this, CCommand_Id30);               // 0x429a2a: mov dword [ebx], 0x483c98
        this.destructCommand();                      // 0x429a30..0x429a32: ecx = ebx; call sub_426af5 (CCommand dtor)
        if (flags & 0x1) {                     // 0x429a37..0x429a3b: test byte [ebp+8], 1; je 0x429a46
          crtOperatorDelete(this);                    // 0x429a3d..0x429a43: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                             // 0x429a46: mov eax, ebx
    }

    // Port of sub_4289a0 — PseudoC-result/sub_4289a0.c; ghidra fcn.004289a0.c; disasm 0x4289a0
    // ctor: thiscall (this, world, obj), ret 8 (0x4289e5).
    /** Constructor (CCommand_Id30). */
    initCommandId30(world: any, obj: any): any {
      this.initCommand(world);                  // 0x4289a6..0x4289ab: push [ebp+8]; ecx = ebx; call sub_426a90 (CCommand ctor, ret 4)
      this.repairStartTime.clearValue();             // 0x4289b0..0x4289b3: lea ecx, [ebx+0x28]; call sub_4208f0 (CPtr init)
      this.repairEndTime.clearValue();             // 0x4289b8..0x4289bb: lea ecx, [ebx+0x2c]; call sub_4208f0 (CPtr init)
      setClass(this, CCommand_Id30);                 // 0x4289c0: mov dword [ebx], 0x483c98
      CCommand.prototype.allocArgLists.call(this, 1, 0, 0);               // 0x4289c6..0x4289ce: push 0; push 0; push 1; ecx = ebx (AllocBuffers n14=1, n18=0, n1c=0)
      // 0x4289d3..0x4289d8: ecx = [ebp+0xc] (obj); call [vt+0x8] (id, returns ax)
      const ax = obj.getObjectId();
      this.actorIds[0] = (ax << 16) >> 16;   // 0x4289db..0x4289de: ecx = [ebx+0x14]; mov word [ecx], ax (int16 element)
      return this;                             // 0x4289e1: mov eax, ebx
    }

    // Port of sub_4303a0 — PseudoC-result/sub_4303a0.c; ghidra fcn.004303a0.c; disasm 0x4303a0
    // factory default ctor (fastcall, ecx = this), plain ret (0x4303c9).
    /** Default constructor (CCommand_Id30). */
    initCommandId30Default(): any {
      this.initCommand(0);                     // 0x4303a6..0x4303aa: push 0; ecx = ebx; call sub_426a90 (CCommand ctor, world = 0)
      this.repairStartTime.clearValue();             // 0x4303af..0x4303b2: lea ecx, [ebx+0x28]; call sub_4208f0 (CPtr init)
      this.repairEndTime.clearValue();             // 0x4303b7..0x4303ba: lea ecx, [ebx+0x2c]; call sub_4208f0 (CPtr init)
      setClass(this, CCommand_Id30);                 // 0x4303bf: mov dword [ebx], 0x483c98
      return this;                             // 0x4303c5: mov eax, ebx
    }
}

