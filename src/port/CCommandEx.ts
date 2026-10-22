// CCommandEx — vtable 0x480bac, base CCommand 0x483830, occupies +0x00..+0x5b (ControlsCommands.md §3.2).
// Movement / path-following command base: +0x28 actor, +0x2c destination, +0x30 captured actor position,
// +0x34 detour flag, +0x38 detour waypoint, +0x3c 6-entry position history, +0x54 CPtr timestamp, +0x58 one-shot flag.
// Also holds the free cdecl helper sub_428244 (ControlsCommands.md §4: CCommandEx static helper).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { hi16s, hi16u, lo16s, rd16s, rd32, ref, wr16, wr32 } from "../runtime/mem.js";
import { sub_402cb0, sub_403430, sub_4208f0, sub_420a90 } from "./CPtr.js";
import { CCommand, setClass, sub_414cd0, sub_426a90, sub_426af5, sub_43ab50, sub_43ae61, sub_43af10, sub_43c150 } from "./classes.ts";
import { sub_46af0c } from "./crt.js";
import { sub_427be3 } from "./free_41bf1c.js";
import { sub_427c28, sub_427ef5 } from "./free_427c28.js";
// </imports>

// vtable 0x480bac
export class CCommandEx extends CCommand {
    // Port of sub_424310 — PseudoC-result/sub_424310.c; ghidra fcn.00424310.c (absent); disasm 0x424310
    // vtable slot +0x8c; fastcall (ecx = this), plain ret (0x424320). Returns +0x2c (destination).
    /** Returns the destination/target object pointer (+0x2c). */
    getTargetObject(): any {
      return this.field_0x2c;                 // 0x424314..0x42431a: [ebp-4] = ecx; eax = [eax+0x2c]
    }

    // Port of sub_424330 — PseudoC-result/sub_424330.c; ghidra fcn.00424330.c (absent); disasm 0x424330
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x42435a).
    destroyCommand(flags: any): any {
      if (this) {                              // 0x424336..0x424338: test ebx, ebx; je 0x424356
        setClass(this, CCommandEx);               // 0x42433a: mov dword [ebx], 0x480bac
        sub_426af5(this);                      // 0x424340..0x424342: ecx = ebx; call sub_426af5 (CCommand dtor)
        if (flags & 0x1) {                     // 0x424347..0x42434b: test byte [ebp+8], 1; je 0x424356
          sub_46af0c(this);                    // 0x42434d..0x424353: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                             // 0x424356: mov eax, ebx
    }

    // Port of sub_4279e7 — PseudoC-result/sub_4279e7.c; ghidra fcn.004279e7.c; disasm 0x4279e7
    // vtable slot +0x2c (Execute(int16 event)); thiscall (this, event), ret 4 (0x427b88 / 0x427ba7).
    // Path-following step: asks sub_427ef5 for the move direction toward the destination, uses the detour helper
    // sub_428244 when blocked, then issues the move to the actor (vt+0x140 / +0x198) and reschedules itself.
    onTimerEvent(eventCode: any): any {
      const var_14 = zeroInit({}, 'CPtr');    // [ebp-0x14] stack CPtr (decision X2 / X3)
      const var_10 = zeroInit({}, 'CPtr');    // [ebp-0x10] stack CPtr
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr
      // 0x4279f2..0x4279f7: cmp word [ebp+8], 1; jne 0x427a04
      if (lo16s(eventCode) === 1) {
        // 0x4279f9..0x427a01: ecx = [ebx+0x28] (actor); call [vt+0x60] (position); mov [ebx+0x30], eax
        this.field_0x30 = this.field_0x28.getPosition() | 0;
      }
      // 0x427a04..0x427a0b: lea ecx,[ebp-0x14]; push ecx; ecx = [ebx+8] (world); call sub_43c150 (ret 4)
      const eax_1 = sub_43c150(this.field_0x8, var_14);
      // 0x427a10..0x427a19: push dword [eax]; lea ecx,[ebp-0x10]; push ecx; lea ecx,[ebx+0x54]; call sub_420a90 (ret 8)
      sub_420a90(this.field_0x54, var_10, eax_1.field_0x0);
      // 0x427a1e..0x427a26: ecx = [ebx+0x28]; call [vt+0x60]; mov edi, eax
      const edi = this.field_0x28.getPosition();
      let esi: any;
      if (this.field_0x34 !== 0) {             // 0x427a28..0x427a2c: cmp dword [ebx+0x34], 0; je 0x427a33
        esi = this.field_0x38;                 // 0x427a2e: mov esi, [ebx+0x38]
      } else {
        // 0x427a33..0x427a3b: ecx = [ebx+0x2c] (destination); call [vt+0x60]; mov esi, eax
        esi = this.field_0x2c.getPosition();
      }
      // 0x427a3d..0x427a40: lea ecx,[ebx+0x2c]; [ebp-4] = ecx (pointer to the +0x2c field, re-read below)
      // 0x427a43..0x427a47: ecx = [[ebp-4]]; call [vt+0x60]
      let eax: any = this.field_0x2c.getPosition();
      // 0x427a4a..0x427a5b: push eax; push [ebx+0x30]; push esi; push edi; push [ebx+0x28]; push [ebx+8];
      // call sub_427ef5; add esp, 0x18
      eax = sub_427ef5(this.field_0x8, this.field_0x28, edi, esi, this.field_0x30, eax);
      let var_18: any = (eax << 16) >> 16;         // 0x427a5e: mov word [ebp-0x18], ax (int16 local)
      L_427b8b: {
        if (((eax << 16) >> 16) === 0x4) {    // 0x427a62..0x427a66: cmp ax, 4; jne 0x427aa7
          if (this.field_0x34 === 0) {         // 0x427a68..0x427a6c: cmp dword [ebx+0x34], 0; je 0x427b8b
            break L_427b8b;
          }
          this.field_0x34 = 0;                 // 0x427a72: mov dword [ebx+0x34], 0
          // 0x427a79..0x427a83: ecx = [[ebp-4]] (= [ebx+0x2c]); call [vt+0x60]; mov esi, eax
          esi = this.field_0x2c.getPosition();
          // 0x427a85..0x427a8c: ecx = [[ebp-4]]; call [vt+0x60]
          eax = this.field_0x2c.getPosition();
          // 0x427a8f..0x427a9b: push eax; push [ebx+0x30]; push esi; push edi; push [ebx+0x28]; push [ebx+8]; call sub_427ef5
          eax = sub_427ef5(this.field_0x8, this.field_0x28, edi, esi, this.field_0x30, eax);
          var_18 = (eax << 16) >> 16;         // 0x427aa0: mov word [ebp-0x18], ax; 0x427aa4: add esp, 0x18
        }
        // 0x427aa7: cmp word [ebp-0x18], 5; jne 0x427b1f
        if (var_18 === 0x5) {
          if (this.field_0x34 !== 0) {         // 0x427aae..0x427ab2: cmp dword [ebx+0x34], 0; jne 0x427b8b
            break L_427b8b;
          }
          // 0x427ab8..0x427abb: push edi; ecx = ebx; call sub_4279b0 (ret 4)
          const ax_1 = sub_4279b0(this, edi);
          if (((ax_1 << 16) >> 16) > 0x1) {   // 0x427ac0..0x427ac4: cmp ax, 1; jg 0x427b8b (signed)
            break L_427b8b;
          }
          // 0x427aca..0x427ad7: push ebx; lea ecx,[ebx+0x38]; push ecx; push esi; push edi; push [ebx+0x28];
          // push [ebx+8]; call sub_428244 (cdecl); 0x427adc: add esp, 0x18
          if (sub_428244(this.field_0x8, this.field_0x28, edi, esi, ref(this, 'field_0x38'), this) === 0) {   // 0x427adf..0x427ae1: test eax, eax; je 0x427b8b
            break L_427b8b;
          }
          this.field_0x34 = 1;                 // 0x427ae7: mov dword [ebx+0x34], 1
          esi = this.field_0x38;               // 0x427aee: mov esi, [ebx+0x38]
          sub_427940(this, esi);               // 0x427af1..0x427af4: push esi; ecx = ebx; call sub_427940 (ret 4)
          // 0x427af9..0x427afa: push edi; call sub_427940 — ecx is not reloaded; sub_427940 never writes ecx
          // (it copies ecx to edx @0x427943), so ecx is still ebx.
          sub_427940(this, edi);
          // 0x427aff..0x427b04: ecx = [ebx+0x2c]; call [vt+0x60]
          eax = this.field_0x2c.getPosition();
          // 0x427b07..0x427b13: push eax; push [ebx+0x30]; push esi; push edi; push [ebx+0x28]; push [ebx+8]; call sub_427ef5
          eax = sub_427ef5(this.field_0x8, this.field_0x28, edi, esi, this.field_0x30, eax);
          var_18 = (eax << 16) >> 16;         // 0x427b18: mov word [ebp-0x18], ax; 0x427b1c: add esp, 0x18
        }
        // 0x427b1f..0x427b23: cmp dword [ebx+0x58], 0; jne 0x427baa
        // The `push dword [ebp-0x18]` below pushes the int16 local as a dword; its upper half ([ebp-0x16]) is
        // never written in this frame. The actor's slot +0x140 (CCharacter sub_42a9d0) reads `movsx word [ebp+8]`
        // (0x42a9d7) but also forwards the whole dword (`push dword [ebp+8]` 0x42aa4e).
        // UNVERIFIED: upper 16 bits of the pushed dword are stack garbage; passed here as the int16 value (X1).
        if (this.field_0x58 !== 0) {
          // 0x427baa..0x427baf: ecx = [ebx+0x28]; call [vt+0x0] (GetKind); cmp eax, 5; jne 0x427bc5
          if (this.field_0x28.getKind() === 0x5) {
            // 0x427bb6..0x427bc1: ecx = [ebx+0x28]; call [vt+0x198]; mov esi, eax
            esi = this.field_0x28.getStepDuration();
          } else {
            // 0x427bc5..0x427bd5: push 0; push dword [ebp-0x18]; ecx = [ebx+0x28]; call [vt+0x140]; mov esi, eax
            esi = this.field_0x28.stepInDirection(var_18, 0);
          }
          this.field_0x58 = 0;                 // 0x427bd7: mov dword [ebx+0x58], 0; jmp 0x427b3b
        } else {
          // 0x427b29..0x427b39: push 0; push dword [ebp-0x18]; ecx = [ebx+0x28]; call [vt+0x140]; mov esi, eax
          esi = this.field_0x28.stepInDirection(var_18, 0);
        }
        // 0x427b3b..0x427b3e: test si, si; jne 0x427b4c
        if (((esi << 16) >> 16) === 0) {
          this.finishCommand();              // 0x427b40..0x427b44: ecx = ebx; call [vt+0x88]; jmp 0x427b7d
        } else {
          // 0x427b4c..0x427b53: lea ecx,[ebp-0xc]; push ecx; ecx = [ebx+8]; call sub_43c150 (ret 4)
          const eax_2 = sub_43c150(this.field_0x8, var_c);
          const eax_3 = sub_403430(eax_2);    // 0x427b58..0x427b5a: mov ecx, eax; call sub_403430
          // 0x427b5f..0x427b62: movsx ecx, si; add eax, ecx
          const eax_4 = (eax_3 + ((esi << 16) >> 16)) | 0;
          // 0x427b64..0x427b68: push eax; lea ecx,[ebp-8]; call sub_402cb0 (ret 4)
          const eax_5 = sub_402cb0(var_8, eax_4);
          // 0x427b6d..0x427b78: push dword [eax]; push 0x3ea; push ebx; ecx = [ebx+8]; call sub_43af10 (ret 0xc)
          sub_43af10(this.field_0x8, this, 0x3ea, eax_5.field_0x0);
        }
        return 1;                             // 0x427b7d: mov eax, 1
      }
      // 0x427b8b
      sub_427910(this);                        // 0x427b8b..0x427b8d: ecx = ebx; call sub_427910
      this.finishCommand();                  // 0x427b92..0x427b96: ecx = ebx; call [vt+0x88]
      return 1;                               // 0x427b9c: mov eax, 1
    }

    // Port of sub_428470 — PseudoC-result/sub_428470.c; ghidra fcn.00428470.c (absent); disasm 0x428470
    // vtable slot +0x7c; fastcall (ecx = this), plain ret (0x42848b).
    cancelCommand(): any {
      sub_43ab50(this.field_0x8, this);         // 0x428476..0x42847a: push ebx; ecx = [ebx+8] (world); call sub_43ab50 (ret 4)
      return this.finishCommand();           // 0x42847f..0x428483: ecx = ebx; call [vt+0x88]; eax = its result
    }

    // Port of sub_428490 — PseudoC-result/sub_428490.c; ghidra fcn.00428490.c; disasm 0x428490
    // vtable slot +0x88; fastcall (ecx = this), plain ret (0x4284aa).
    finishCommand(): any {
      // 0x428497..0x4284a2: push 0xf; push this; ecx = [this+8] (world); call sub_43ae61 (ret 8); eax = its result
      return sub_43ae61(this.field_0x8, this, 0xf);
    }

    vt8c(...args: any[]): any { return (this as any).getTargetObject(...args); }   // call sites not yet resolved
}

// Port of sub_4278b5 — PseudoC-result/sub_4278b5.c; ghidra fcn.004278b5.c; disasm 0x4278b5
// ctor (world = 0); fastcall (ecx = this), plain ret (0x4278dd).
export function sub_4278b5(arg1: any) {
  const ebx = arg1;                       // 0x4278b9: mov ebx, ecx
  sub_426a90(ebx, 0);                     // 0x4278bb..0x4278bf: push 0; ecx = ebx; call sub_426a90 (CCommand ctor, ret 4)
  sub_4208f0(ebx.field_0x54);             // 0x4278c4..0x4278c7: lea ecx, [ebx+0x54]; call sub_4208f0 (CPtr = 0)
  setClass(ebx, CCommandEx);                 // 0x4278cc: mov dword [ebx], 0x480bac
  sub_427910(ebx);                        // 0x4278d2..0x4278d4: ecx = ebx; call sub_427910
  return ebx;                             // 0x4278d9: mov eax, ebx
}

// Port of sub_4278e0 — PseudoC-result/sub_4278e0.c; ghidra fcn.004278e0.c; disasm 0x4278e0
// ctor; thiscall (this, world), ret 4 (0x427909).
export function sub_4278e0(arg1: any, arg2: any) {
  const ebx = arg1;                       // 0x4278e4: mov ebx, ecx
  sub_426a90(ebx, arg2);                  // 0x4278e6..0x4278eb: push [ebp+8]; ecx = ebx; call sub_426a90 (ret 4)
  sub_4208f0(ebx.field_0x54);             // 0x4278f0..0x4278f3: lea ecx, [ebx+0x54]; call sub_4208f0
  setClass(ebx, CCommandEx);                 // 0x4278f8: mov dword [ebx], 0x480bac
  sub_427910(ebx);                        // 0x4278fe..0x427900: ecx = ebx; call sub_427910
  return ebx;                             // 0x427905: mov eax, ebx
}

// Port of sub_427910 — PseudoC-result/sub_427910.c; ghidra fcn.00427910.c; disasm 0x427910
// fastcall (ecx = this), plain ret (0x42793d). Clears +0x58/+0x34 and fills the +0x3c history with 0xffff.
export function sub_427910(arg1: any) {
  const eax = arg1;                       // 0x427914: mov eax, ecx
  eax.field_0x58 = 0;                     // 0x427916..0x427918: xor ecx, ecx; mov [eax+0x58], ecx
  eax.field_0x34 = 0;                     // 0x42791b: mov [eax+0x34], ecx
  let bx: any = 0;                             // 0x42791e: xor ebx, ebx
  do {
    // 0x427920: mov ecx, 0xffffffff (cx = 0xffff); 0x427925..0x427928: edx = eax + 4*movsx(bx)
    eax.field_0x3c[(bx << 16) >> 16].field_0x0 = -1;   // 0x42792b: mov word [edx+0x3c], cx (int16 0xffff)
    eax.field_0x3c[(bx << 16) >> 16].field_0x2 = -1;   // 0x42792f: mov word [edx+0x3e], cx
    bx = (bx + 1) & 0xffff;               // 0x427933: inc bx
  } while (bx < 0x6);                     // 0x427935..0x427939: cmp bx, 6; jb 0x427920 (unsigned)
  return eax;                             // eax = this at ret (0x427914, not changed afterwards)
}

// Port of sub_427940 — PseudoC-result/sub_427940.c; ghidra fcn.00427940.c; disasm 0x427940
// thiscall (this, packed point s0 = x | y<<16), ret 4 (0x4279a6). Shifts history entries 0..4 to 1..5 and
// stores the new point in entry 0. Returns ax-only (last value loaded into ax = y word @0x42799d).
export function sub_427940(arg1: any, arg2: any) {
  const edx = arg1;                       // 0x427943: mov edx, ecx
  const h = edx.field_0x3c;               // +0x3c history array (6 × {int16 +0, int16 +2})
  h[5].field_0x0 = h[4].field_0x0;        // 0x427945..0x427949: word [+0x50] = word [+0x4c]
  h[5].field_0x2 = h[4].field_0x2;        // 0x42794d..0x427951: word [+0x52] = word [+0x4e]
  h[4].field_0x0 = h[3].field_0x0;        // 0x427955..0x427959: word [+0x4c] = word [+0x48]
  h[4].field_0x2 = h[3].field_0x2;        // 0x42795d..0x427961: word [+0x4e] = word [+0x4a]
  h[3].field_0x0 = h[2].field_0x0;        // 0x427965..0x427969: word [+0x48] = word [+0x44]
  h[3].field_0x2 = h[2].field_0x2;        // 0x42796d..0x427971: word [+0x4a] = word [+0x46]
  h[2].field_0x0 = h[1].field_0x0;        // 0x427975..0x427979: word [+0x44] = word [+0x40]
  h[2].field_0x2 = h[1].field_0x2;        // 0x42797d..0x427981: word [+0x46] = word [+0x42]
  h[1].field_0x0 = h[0].field_0x0;        // 0x427985..0x427989: word [+0x40] = word [+0x3c]
  h[1].field_0x2 = h[0].field_0x2;        // 0x42798d..0x427991: word [+0x42] = word [+0x3e]
  h[0].field_0x0 = lo16s(arg2);           // 0x427995..0x427999: ax = word [ebp+8]; word [+0x3c] = ax
  h[0].field_0x2 = hi16s(arg2);           // 0x42799d..0x4279a1: ax = word [ebp+0xa]; word [+0x3e] = ax
  return hi16u(arg2);                     // ax-only: ax = word [ebp+0xa] (upper eax bits are stale)
}

// Port of sub_4279b0 — PseudoC-result/sub_4279b0.c; ghidra fcn.004279b0.c; disasm 0x4279b0
// thiscall (this, packed point s0 = x | y<<16), ret 4 (0x4279e4). Counts history entries equal to the point.
export function sub_4279b0(arg1: any, arg2: any) {
  const ebx = arg1;                       // 0x4279b5: mov ebx, ecx
  let esi: any = 0;                            // 0x4279b7: xor esi, esi
  let dx: any = 0;                             // 0x4279b9: xor edx, edx
  do {
    // 0x4279bb..0x4279be: ecx = ebx + 4*movsx(dx)
    const e = ebx.field_0x3c[(dx << 16) >> 16];
    // 0x4279c1..0x4279c9: ax = word [ecx+0x3c]; cmp ax, word [ebp+8]; jne 0x4279d7
    if (e.field_0x0 === lo16s(arg2)) {
      // 0x4279cb..0x4279d3: cx = word [ecx+0x3e]; cmp cx, word [ebp+0xa]; jne 0x4279d7
      if (e.field_0x2 === hi16s(arg2)) {
        esi = (esi & 0xffff0000) | ((esi + 1) & 0xffff);   // 0x4279d5: inc si
      }
    }
    dx = (dx + 1) & 0xffff;               // 0x4279d7: inc dx
  } while (dx < 0x6);                     // 0x4279d9..0x4279dd: cmp dx, 6; jb 0x4279bb (unsigned)
  return esi;                             // 0x4279df: mov eax, esi
}

// Port of sub_428244 — PseudoC-result/sub_428244.c; ghidra fcn.00428244.c; disasm 0x428244
// cdecl helper (6 slots, caller cleanup): s0 = world, s1 = actor, s2 = packed start point (x | y<<16),
// s3 = packed goal point, s4 = out int32* (detour waypoint), s5 = CCommandEx* (history owner) or 0.
// Searches a detour step around an obstacle. Returns 1 and stores the waypoint through s4, or returns 0.
// Stack frame [ebp-0x3c..ebp-0x1c) is a raw byte buffer (§12b): +0x00 int16 dirFlag[4] ([ebp-0x3c]),
// +0x08 int16 done[4] ([ebp-0x34]), +0x10 int32 point[4] ([ebp-0x2c], each {int16 x, int16 y}).
export function sub_428244(s0: any, s1: any, s2: any, s3: any, s4: any, s5: any) {
  const fr = new Uint8Array(0x20);        // [ebp-0x3c..ebp-0x1c): frame bytes; offset = 0x3c - disp
  // 0x42824d..0x42825b: edx = [0x4837fc]; eax = [0x4837f8]; [ebp-0x3c] = eax; [ebp-0x38] = edx (read-only data, init 0)
  wr32(fr, 0x0, ro_u32(0x4837f8));
  wr32(fr, 0x4, ro_u32(0x4837fc));
  // 0x42825e..0x42826c: edx = [0x483804]; eax = [0x483800]; [ebp-0x34] = eax; [ebp-0x30] = edx (read-only data, init 0)
  wr32(fr, 0x8, ro_u32(0x483800));
  wr32(fr, 0xc, ro_u32(0x483804));
  let var_1c: any = 0;                         // 0x42826f..0x428271: xor eax, eax; mov word [ebp-0x1c], ax
  let bx: any = 0;                             // 0x428275: mov ebx, eax; jmp 0x4282cb
  do {
    const ecx = ((bx << 16) >> 16) << 2;  // 0x4282cf..0x4282d2: movsx ecx, bx; shl ecx, 2
    wr16(fr, 0x10 + ecx, lo16s(s2));      // 0x4282cb..0x4282d5: ax = word [ebp+0x10]; word [ebp+ecx-0x2c] = ax
    wr16(fr, 0x12 + ecx, hi16s(s2));      // 0x4282da..0x4282de: ax = word [ebp+0x12]; word [ebp+ecx-0x2a] = ax
    bx = (bx + 1) & 0xffff;               // 0x4282e3: inc bx
  } while (bx < 0x4);                     // 0x4282e5..0x4282e9: cmp bx, 4; jb 0x4282cb (unsigned); jmp 0x428279
  // 0x428279: ax still holds word [ebp+0x12] (last load @0x4282da)
  if (hi16s(s2) < hi16s(s3)) {            // 0x428279..0x42827d: cmp ax, word [ebp+0x16]; jge 0x428285 (signed)
    wr16(fr, 0x2, 1);                     // 0x42827f: mov word [ebp-0x3a], 1
  }
  if (hi16s(s2) > hi16s(s3)) {            // 0x428285..0x42828d: ax = word [ebp+0x12]; cmp ax, word [ebp+0x16]; jle
    wr16(fr, 0x6, 1);                     // 0x42828f: mov word [ebp-0x36], 1
  }
  if (lo16s(s2) < lo16s(s3)) {            // 0x428295..0x42829d: ax = word [ebp+0x10]; cmp ax, word [ebp+0x14]; jge
    wr16(fr, 0x4, 1);                     // 0x42829f: mov word [ebp-0x38], 1
  }
  if (lo16s(s2) > lo16s(s3)) {            // 0x4282a5..0x4282ad: ax = word [ebp+0x10]; cmp ax, word [ebp+0x14]; jle
    wr16(fr, 0x0, 1);                     // 0x4282af: mov word [ebp-0x3c], 1
  }
  // 0x4282b5..0x4282c0: ecx = [ebp+8] (world); call sub_414cd0; test ax, ax; jg 0x4282ed (signed)
  if (!(((sub_414cd0(s0) << 16) >> 16) > 0)) {
    return 0;                             // 0x4282c2: xor eax, eax
  }
  let var_1a: any = 0;                         // [ebp-0x1a] int16 direction temp
  let var_18: any = 0;                         // [ebp-0x18] int32 candidate (always written before it is read)
  let var_14: any = 0;                         // [ebp-0x14] int32 candidate (always written before it is read)
  let var_10: any = 0;                         // [ebp-0x10] int32 = movsx(di)
  let var_4: any = 0;                          // [ebp-0x4] int32 = movsx(di)
  do {
    let di: any = 0;                           // 0x4282ed: xor edi, edi (upper half of edi stays 0)
    do {
      L_42841d: {
        const eax = (di << 16) >> 16;     // 0x4282ef: movsx eax, di
        const ebxOff = 0x8 + 2 * eax;     // 0x4282f2: lea ebx, [ebp+2*eax-0x34] (&done[di])
        // 0x4282f6..0x4282fd: cmp word [ebx], 0; [ebp-0x10] = eax; jne 0x42841d
        var_10 = eax;
        if (rd16s(fr, ebxOff) !== 0) {
          break L_42841d;
        }
        // 0x428303..0x42830a: eax+1; ecx = 4; cdq; idiv ecx (signed remainder in edx)
        let edx: any = ((eax + 1) % 4) | 0;
        // 0x42830c..0x428312: cmp word [ebp+2*edx-0x3c], 0; jne 0x428329
        if (rd16s(fr, 2 * edx) === 0) {
          // 0x428314..0x42831b: eax = [ebp-0x10] + 3; cdq; idiv ecx
          edx = ((var_10 + 3) % 4) | 0;
          // 0x42831d..0x428323: cmp word [ebp+2*edx-0x3c], 0; je 0x42841d
          if (rd16s(fr, 2 * edx) === 0) {
            break L_42841d;
          }
        }
        // 0x428329..0x428333: push edi; esi = &point[[ebp-0x10]] ([ebp+4*eax-0x2c]); push dword [esi]; call sub_427c28
        const esiOff = 0x10 + 4 * var_10;
        const eax_1 = sub_427c28(rd32(fr, esiOff), di);
        wr32(fr, esiOff, eax_1);          // 0x428338: mov [esi], eax; 0x42833a: add esp, 8
        // 0x42833d..0x428349: push eax; push [ebp+0xc]; push [ebp+8]; call sub_427be3; add esp, 0xc
        if (sub_427be3(s0, s1, eax_1) !== 0) {   // 0x42834c..0x42834e: test eax, eax; je 0x428413
          // 0x428354..0x42835e: eax = [ebp-0x10] + 1; ecx = 4; cdq; idiv ecx
          var_1a = ((((var_10 + 1) % 4) | 0) << 16) >> 16;   // 0x428360: mov word [ebp-0x1a], dx
          // 0x428364..0x42836d: movsx edx, dx; cmp word [ebp+2*edx-0x3c], 0; je 0x4283b5
          if (rd16s(fr, 2 * var_1a) !== 0) {
            // 0x42836f..0x428374: push dword [ebp-0x1a]; push dword [esi]; call sub_427c28; add esp, 8
            // The dword push carries [ebp-0x18]'s low word in its upper half; sub_427c28 reads only
            // `movsx word [ebp+0xc]` (0x427c2c), so only the int16 direction is passed (X1).
            var_18 = sub_427c28(rd32(fr, esiOff), var_1a);   // 0x42837c: mov [ebp-0x18], eax
            // 0x42837f..0x42838b: push eax; push [ebp+0xc]; push [ebp+8]; call sub_427be3; add esp, 0xc
            if (sub_427be3(s0, s1, var_18) !== 0) {          // 0x42838e..0x428390: test eax, eax; je 0x4283b5
              if (s5 === 0) {             // 0x428392..0x428396: cmp dword [ebp+0x1c], 0; je 0x428458
                s4.set(var_18);           // 0x428458..0x42845e: eax = [ebp-0x18]; ecx = [ebp+0x18]; mov [ecx], eax
                return 1;                 // 0x428460: mov eax, 1
              }
              // 0x42839c..0x4283a2: push dword [ebp-0x18]; ecx = [ebp+0x1c]; call sub_4279b0 (ret 4)
              if ((sub_4279b0(s5, var_18) & 0xffff) === 0) {  // 0x4283a7..0x4283aa: test ax, ax; je 0x428458
                s4.set(var_18);           // 0x428458..0x42845e
                return 1;                 // 0x428460
              }
              wr16(fr, ebxOff, 1);        // 0x4283b0: mov word [ebx], 1
            }
          }
          // 0x4283b5..0x4283b8: movsx eax, di; [ebp-4] = eax
          var_4 = (di << 16) >> 16;
          // 0x4283bb..0x4283c4: eax + 3; ecx = 4; cdq; idiv ecx
          var_1a = ((((var_4 + 3) % 4) | 0) << 16) >> 16;    // 0x4283c6: mov word [ebp-0x1a], dx
          // 0x4283ca..0x4283d3: movsx edx, dx; cmp word [ebp+2*edx-0x3c], 0; je 0x42841d
          if (rd16s(fr, 2 * var_1a) === 0) {
            break L_42841d;
          }
          // 0x4283d5..0x4283df: push dword [ebp-0x1a] (only the int16 is read, X1); push dword [ebp+4*[ebp-4]-0x2c];
          // call sub_427c28; add esp, 8
          var_14 = sub_427c28(rd32(fr, 0x10 + 4 * var_4), var_1a);   // 0x4283e7: mov [ebp-0x14], eax
          // 0x4283ea..0x4283f6: push eax; push [ebp+0xc]; push [ebp+8]; call sub_427be3; add esp, 0xc
          if (sub_427be3(s0, s1, var_14) === 0) {            // 0x4283f9..0x4283fb: test eax, eax; je 0x42841d
            break L_42841d;
          }
          if (s5 === 0) {                 // 0x4283fd..0x428401: cmp dword [ebp+0x1c], 0; je 0x428444
            s4.set(var_14);               // 0x428444..0x42844a: eax = [ebp-0x14]; ecx = [ebp+0x18]; mov [ecx], eax
            return 1;                     // 0x42844c: mov eax, 1
          }
          // 0x428403..0x428409: push dword [ebp-0x14]; ecx = [ebp+0x1c]; call sub_4279b0 (ret 4)
          if ((sub_4279b0(s5, var_14) & 0xffff) === 0) {      // 0x42840e..0x428411: test ax, ax; je 0x428444
            s4.set(var_14);               // 0x428444..0x42844a
            return 1;                     // 0x42844c
          }
        }
        // 0x428413..0x428416: movsx eax, di; mov word [ebp+2*eax-0x34], 1
        wr16(fr, 0x8 + 2 * ((di << 16) >> 16), 1);
      }
      di = (di + 1) & 0xffff;             // 0x42841d: inc di
    } while (di < 0x4);                   // 0x42841f..0x428423: cmp di, 4; jb 0x4282ef (unsigned)
    var_1c = ((var_1c + 1) << 16) >> 16;  // 0x428429: inc word [ebp-0x1c]
    // 0x42842d..0x428439: ecx = [ebp+8]; call sub_414cd0; cmp ax, word [ebp-0x1c]; jg 0x4282ed (signed)
  } while (((sub_414cd0(s0) << 16) >> 16) > var_1c);
  return 0;                               // 0x42843f: jmp 0x4282c2 (xor eax, eax)
}
