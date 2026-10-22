// CCop2.js — CCop2 (vtable 0x48d928, size 0x44; Mobiles.md §4). Batch B_4459d0.
// Strict port of: sub_4459d0, sub_445a10, sub_445bb4, sub_445bf6, sub_445c80, sub_446650, sub_446660,
// sub_446680, sub_446690, sub_4466b0.
// Faithful port; see docs/specs/structs/_conventions.md.
// Fields (_layouts.json "CCop2" + bases CMobileObject / CMapObject / CGameObject): field_0x28 (host ptr),
// field_0x2c (packed int16 x @+0x2c / y @+0x2e, G1), field_0x34 (i16 countdown), field_0x38 (i32 frame),
// field_0x3c (i32, get/set only), field_0x40 (i32 facing 0..3).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { fieldPtr, hi16s, idiv32, lo16s, ugt } from "../runtime/mem.js";
import { CMobileObject, setClass } from "./classes.ts";
import { getAppTicksPerSecond } from "./free_407e51.js";
// </imports>

// vtable 0x48d928
export class CCop2 extends CMobileObject {
    // Port of sub_445a10 — PseudoC-result/sub_445a10.c; ghidra fcn.00445a10.c (absent); disasm 0x445a10..0x445bb2
    // vtable slot +0x154 (draw offset for the facing direction); thiscall (this, s0 = int* dx, s1 = int* dy,
    // s2 = flag), ret 0xc. s0/s1 are refs (mem.js ref/localRef) written through .set.
    getDrawOffset(outDx: any, outDy: any, flag: any): any {
      // 0x445a1e..0x445a26: mov ecx, 1; sub ecx, [esi+0x38]; mov [esi+0x38], ecx
      this.field_0x38 = (0x1 - this.field_0x38) | 0;
      // 0x445a29..0x445a30: movsx ecx, word [esi+0x34]; imul eax, ecx, 0x14; push eax (saved)
      let eax: any = Math.imul(this.field_0x34, 0x14);
      let ecx: any = getAppTicksPerSecond();                   // 0x445a31..0x445a36: call sub_408b92; mov ecx, eax
      // 0x445a38..0x445a3c: pop eax; cdq; idiv ecx; mov [ebp-0x20], eax (signed quotient)
      // The divisor is never 0: sub_408b92 returns 0xa (0x408bab) or sub_408d80(APP) = 0x3f3 / [APP+0xe89c] when that is
      // > 0, else 0xa (0x408d99..0x408da6). +0xe89c is written only at 0x419465 (0x7e), 0x41998d (0x64) and
      // 0x419948/0x419957, which 0x41997e overwrites with 0x3f3 / esi, esi clamped to 3..10 (0x41996b; <= 10 because
      // +0xe89c >= 0x65 @0x41994e), with no call in between. So +0xe89c is 0 or in 0x64..0x151 and the divisor is 3..10.
      const var_20 = idiv32(eax, ecx, 0x445a3a);
      // 0x445a3f..0x445a48: movsx eax, word [esi+0x34]; lea eax,[eax+4*eax]; add eax, eax; push eax (saved)
      eax = Math.imul(this.field_0x34, 0xa);
      ecx = getAppTicksPerSecond();                       // 0x445a49..0x445a4e: call sub_408b92; mov ecx, eax
      // 0x445a50..0x445a54: pop eax; cdq; idiv ecx; mov [ebp-0x1c], eax (signed quotient)
      // Divisor 3..10, never 0 (same sub_408b92 range as at 0x445a38).
      const var_1c = idiv32(eax, ecx, 0x445a52);
      eax = var_1c;                             // eax still holds the quotient (used at 0x445b07)
      const ebx = this.field_0x40;               // 0x445a57: mov ebx, [esi+0x40]
      // 0x445a5a..0x445a63: cmp ebx, 3; ja 0x445b1d (unsigned); jmp [4*ebx + 0x48d8ec]
      // (image: 0x445afa, 0x445aca, 0x445a99, 0x445a6a)
      const tgt = ugt(ebx, 0x3) ? 0x445b1d : ro_u32(0x48d8ec + ebx * 4);
      switch (tgt) {
        case 0x445a6a:
          outDx.set((var_20 + -0xc) | 0);         // 0x445a6a..0x445a70: mov eax, [ebp-0x20]; add eax, -0xc; mov [edi], eax
          eax = var_1c;                         // 0x445a72: mov eax, [ebp-0x1c]
          ecx = outDy;                           // 0x445a75: mov ecx, [ebp+0xc]
          ecx.set(eax);                         // 0x445a78: mov [ecx], eax
          if (flag !== 0) return eax;           // 0x445a7a..0x445a7e: cmp dword [ebp+0x10], 0; jne 0x445b73
          if (var_20 <= 0xa) return eax;        // 0x445a84..0x445a88: cmp dword [ebp-0x20], 0xa; jle 0x445b73
          outDx.set((outDx.get() + -0x14) | 0);     // 0x445a8e: add dword [edi], -0x14
          ecx.set((ecx.get() + -0xa) | 0);      // 0x445a91: add dword [ecx], -0xa
          return eax;                           // 0x445a94: jmp 0x445b73
        case 0x445a99:
          outDx.set((var_20 + 0xb) | 0);          // 0x445a99..0x445a9f: mov eax, [ebp-0x20]; add eax, 0xb; mov [edi], eax
          eax = (-var_1c) | 0;                  // 0x445aa1..0x445aa4: mov eax, [ebp-0x1c]; neg eax
          ecx = outDy;                           // 0x445aa6: mov ecx, [ebp+0xc]
          ecx.set(eax);                         // 0x445aa9: mov [ecx], eax
          if (flag !== 0) return eax;           // 0x445aab..0x445aaf: cmp dword [ebp+0x10], 0; jne 0x445b73
          if (var_20 <= 0xa) return eax;        // 0x445ab5..0x445ab9: cmp dword [ebp-0x20], 0xa; jle 0x445b73
          outDx.set((outDx.get() + -0x14) | 0);     // 0x445abf: add dword [edi], -0x14
          ecx.set((ecx.get() + 0xa) | 0);       // 0x445ac2: add dword [ecx], 0xa
          return eax;                           // 0x445ac5: jmp 0x445b73
        case 0x445aca:
          // 0x445aca..0x445ad2: mov eax, [ebp-0x20]; add eax, 0xc; neg eax; mov [edi], eax
          outDx.set((-((var_20 + 0xc) | 0)) | 0);
          eax = (-var_1c) | 0;                  // 0x445ad4..0x445ad7: mov eax, [ebp-0x1c]; neg eax
          ecx = outDy;                           // 0x445ad9: mov ecx, [ebp+0xc]
          ecx.set(eax);                         // 0x445adc: mov [ecx], eax
          if (flag !== 0) return eax;           // 0x445ade..0x445ae2: cmp dword [ebp+0x10], 0; jne 0x445b73
          if (var_20 <= 0xa) return eax;        // 0x445ae8..0x445aec: cmp dword [ebp-0x20], 0xa; jle 0x445b73
          outDx.set((outDx.get() + 0x14) | 0);      // 0x445af2: add dword [edi], 0x14
          ecx.set((ecx.get() + 0xa) | 0);       // 0x445af5: add dword [ecx], 0xa
          return eax;                           // 0x445af8: jmp 0x445b73
        case 0x445afa:
          outDx.set((0xb - var_20) | 0);          // 0x445afa..0x445b02: mov ecx, 0xb; sub ecx, [ebp-0x20]; mov [edi], ecx
          ecx = outDy;                           // 0x445b04: mov ecx, [ebp+0xc]
          ecx.set(eax);                         // 0x445b07: mov [ecx], eax (eax = [ebp-0x1c] quotient)
          if (flag !== 0) return eax;           // 0x445b09..0x445b0d: cmp dword [ebp+0x10], 0; jne 0x445b73
          if (var_20 <= 0xa) return eax;        // 0x445b0f..0x445b13: cmp dword [ebp-0x20], 0xa; jle 0x445b73
          outDx.set((outDx.get() + 0x14) | 0);      // 0x445b15: add dword [edi], 0x14
          ecx.set((ecx.get() + -0xa) | 0);      // 0x445b18: add dword [ecx], -0xa
          return eax;                           // 0x445b1b: jmp 0x445b73
        case 0x445b1d: {
          // 0x445b1d..0x445b22: ecx = [esi+0x28] (host); call [vt+0x8c]
          const ebx_1 = this.field_0x28.getParentBlock();   // 0x445b28: mov ebx, eax
          // 0x445b2a..0x445b2e: ecx = ebx; call [vt+0x170]; 0x445b34..0x445b37: [ebp-0x18] = eax; [ebp-0x14] = edx
          // The slot +0x170 of a block (CBlockBase/CCityBlock sub_4209d0) returns an 8-byte rect in edx:eax (_abi.json
          // returns: edx:eax, §7a → [eax, edx]): eax = [+0x44] (x0 lo16, x1 hi16) @0x4209dd, edx = [+0x48] (y0 lo16,
          // y1 hi16) @0x4209da.
          const [var_18, var_14] = ebx_1.vt170();
          // ebx_1 is always a CCityBlock (vtable 0x47cf28, slot +0x170 = sub_4209d0)
          // or 0: the host +0x28 (set by the ctor 0x423f93, SetHost sub_424140 @0x42414d and the move step sub_439690
          // @0x4396f3) is a map object, and in _vtables.json every map-object class's slot +0x8c is either sub_4029a0
          // (static objects: `mov eax, [this+0x40]` @0x4029aa) or sub_424080 (mobiles: forwards to their own host
          // @0x42408f). The parent +0x40 is a CCityBlock or 0 (proof at CCharacter_part4.js 0x42e2d8). A NULL parent
          // faults in the original at the vtable load (0x445b2c) and throws here.
          let ecx_1: any = hi16s(var_18);            // 0x445b3a: movsx ecx, word [ebp-0x16]
          let edx: any = lo16s(this.field_0x2c);      // 0x445b3e: movsx edx, word [esi+0x2c]
          const var_10 = ecx_1;                 // 0x445b42: mov [ebp-0x10], ecx
          ecx_1 = (ecx_1 - edx) | 0;            // 0x445b45: sub ecx, edx
          // 0x445b47..0x445b4f: movsx edx, word [ebp-0x12]; movsx eax, word [esi+0x2e]; sub edx, eax
          edx = (hi16s(var_14) - hi16s(this.field_0x2c)) | 0;
          let to_b64: any;
          if (ecx_1 > edx) {                    // 0x445b51..0x445b53: cmp ecx, edx; jle 0x445b7c (signed)
            ecx_1 = (ecx_1 + edx) | 0;          // 0x445b55: add ecx, edx
            // 0x445b57..0x445b5e: mov edx, [ebp-0x10]; movsx eax, word [ebp-0x18]; sub edx, eax
            edx = (var_10 - lo16s(var_18)) | 0;
            to_b64 = !(ecx_1 >= edx);           // 0x445b60..0x445b62: cmp ecx, edx; jge 0x445ba3 (signed)
          } else {
            // ---- 0x445b7c ----
            ecx_1 = hi16s(var_18);              // 0x445b7c: movsx ecx, word [ebp-0x16]
            edx = lo16s(this.field_0x2c);        // 0x445b80: movsx edx, word [esi+0x2c]
            const var_4 = ecx_1;                // 0x445b84: mov [ebp-4], ecx
            ecx_1 = (ecx_1 - edx) | 0;          // 0x445b87: sub ecx, edx
            // 0x445b89..0x445b91: movsx edx, word [ebp-0x12]; movsx eax, word [esi+0x2e]; sub edx, eax
            edx = (hi16s(var_14) - hi16s(this.field_0x2c)) | 0;
            ecx_1 = (ecx_1 + edx) | 0;          // 0x445b93: add ecx, edx
            // 0x445b95..0x445b9e: mov edx, [ebp-4]; movsx eax, word [ebp-0x18]; sub edx, eax; inc edx
            edx = (((var_4 - lo16s(var_18)) | 0) + 1) | 0;
            to_b64 = ecx_1 >= edx;              // 0x445b9f..0x445ba1: cmp ecx, edx; jge 0x445b64 (signed)
          }
          if (to_b64) {
            // ---- 0x445b64 ----
            outDx.set(-0xc);                      // 0x445b64: mov dword [edi], 0xfffffff4
            eax = outDy;                         // 0x445b6a: mov eax, [ebp+0xc]
            eax.set(0);                         // 0x445b6d: mov dword [eax], 0
            return eax;                         // 0x445b73..0x445b79: ret 0xc (eax = s1 pointer)
          }
          // ---- 0x445ba3 ----
          outDx.set(0xb);                         // 0x445ba3: mov dword [edi], 0xb
          eax = outDy;                           // 0x445ba9: mov eax, [ebp+0xc]
          eax.set(0);                           // 0x445bac: mov dword [eax], 0
          return eax;                           // 0x445bb2: jmp 0x445b73 (eax = s1 pointer)
        }
        default:
          throw new Error('sub_445a10: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
    }

    // Port of sub_445bb4 — PseudoC-result/sub_445bb4.c; ghidra fcn.00445bb4.c (absent); disasm 0x445bb4
    // vtable slot +0x68 (sprite base for the facing direction); thiscall (this), plain `ret`.
    getSpriteId(): any {
      const ebx = this.field_0x40;             // 0x445bbc..0x445bbf: mov eax, [ebp-4]; mov ebx, [eax+0x40]
      // 0x445bc2..0x445bc7: cmp ebx, 3; ja 0x445bec (unsigned); jmp [4*ebx + 0x48d8fc]
      // (image: 0x445be2, 0x445bec, 0x445bd8, 0x445bce)
      const tgt = ugt(ebx, 0x3) ? 0x445bec : ro_u32(0x48d8fc + ebx * 4);
      switch (tgt) {
        case 0x445bce:
          return 0xace;                         // 0x445bce: mov eax, 0xace
        case 0x445bd8:
          return 0xacf;                         // 0x445bd8: mov eax, 0xacf
        case 0x445be2:
          return 0xacd;                         // 0x445be2: mov eax, 0xacd
        case 0x445bec:
          return 0xacc;                         // 0x445bec: mov eax, 0xacc
        default:
          throw new Error('sub_445bb4: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
    }

    // Port of sub_445bf6 — PseudoC-result/sub_445bf6.c; ghidra fcn.00445bf6.c (absent); disasm 0x445bf6
    // vtable slot +0x140 (move one step in a direction); thiscall (this, s0 = direction (low word read signed),
    // s1), ret 8.
    stepInDirection(direction: any, unused: any): any {
      const ebx = lo16s(direction);                  // 0x445bfd: movsx ebx, word [ebp+8]
      // 0x445c01..0x445c06: cmp ebx, 3; ja 0x445c55 (unsigned); jmp [4*ebx + 0x48d90c]
      // (image: 0x445c0d, 0x445c1f, 0x445c31, 0x445c43)
      const tgt = ugt(ebx, 0x3) ? 0x445c55 : ro_u32(0x48d90c + ebx * 4);
      switch (tgt) {
        case 0x445c0d:
          this.field_0x40 = 0x3;                 // 0x445c0d: mov dword [esi+0x40], 3
          // 0x445c14..0x445c19: call sub_408b92; mov word [esi+0x34], ax
          this.field_0x34 = (getAppTicksPerSecond() << 16) >> 16;
          break;                                // 0x445c1d: jmp 0x445c62
        case 0x445c1f:
          this.field_0x40 = 0x2;                 // 0x445c1f: mov dword [esi+0x40], 2
          // 0x445c26..0x445c2b: call sub_408b92; mov word [esi+0x34], ax
          this.field_0x34 = (getAppTicksPerSecond() << 16) >> 16;
          break;                                // 0x445c2f: jmp 0x445c62
        case 0x445c31:
          this.field_0x40 = 0x1;                 // 0x445c31: mov dword [esi+0x40], 1
          // 0x445c38..0x445c3d: call sub_408b92; mov word [esi+0x34], ax
          this.field_0x34 = (getAppTicksPerSecond() << 16) >> 16;
          break;                                // 0x445c41: jmp 0x445c62
        case 0x445c43:
          this.field_0x40 = 0;                   // 0x445c43: mov dword [esi+0x40], 0
          // 0x445c4a..0x445c4f: call sub_408b92; mov word [esi+0x34], ax
          this.field_0x34 = (getAppTicksPerSecond() << 16) >> 16;
          break;                                // 0x445c53: jmp 0x445c62
        case 0x445c55:
          this.field_0x40 = 0x1;                 // 0x445c55: mov dword [esi+0x40], 1
          this.field_0x34 = 0;                   // 0x445c5c: mov word [esi+0x34], 0
          break;
        default:
          throw new Error('sub_445bf6: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
      // ---- 0x445c62 ---- push [ebp+0xc]; push [ebp+8]; ecx = esi; call sub_439690 (ret 8)
      super.stepInDirection(direction, unused);
      return 0x14;                              // 0x445c6f: mov eax, 0x14; 0x445c77: ret 8
    }

    // Port of sub_445c80 — PseudoC-result/sub_445c80.c; ghidra fcn.00445c80.c (absent); disasm 0x445c80
    // vtable slot +0x150 (animation tick); thiscall (this, s0, s1 — both unread), ret 8 (0x445ca1).
    advanceAnimation(tileSet: any, force: any): any {
      // 0x445c86: lea eax, [ebx+0x34]; 0x445c89: xor ecx, ecx
      if (this.field_0x34 > 0) {                 // 0x445c8b..0x445c8e: cmp word [eax], cx; jle 0x445c9f (signed)
        this.field_0x34 = ((this.field_0x34 + -0x3) << 16) >> 16;   // 0x445c90: add word [eax], -3
        if (this.field_0x34 < 0) {               // 0x445c94..0x445c9a: mov dx, word [eax]; cmp dx, cx; jns 0x445c9f
          this.field_0x34 = 0;                   // 0x445c9c: mov word [eax], cx
        }
      }
      // ---- 0x445c9f ---- pop ebx; pop ebp; ret 8. eax still holds `lea eax, [ebx+0x34]` (Mobiles.md Q12).
      // Mobiles.md Q12 settled: no caller reads this pointer. The binary has five `call [reg+0x150]` sites: 0x410a56
      // discards eax (0x410a64 call [edx] overwrites it), and 0x46181a / 0x461838 / 0x46188a / 0x4618ac are in
      // sub_461781 (only in CAIPlayer vtable 0x4911bc slot +0x120, no direct call) on its own `this`, i.e. CAIPlayer
      // slot +0x150 = sub_461690, never a CCop2.
      return fieldPtr(this, 0x34);
    }

    // Port of sub_446650 — PseudoC-result/sub_446650.c; ghidra fcn.00446650.c (absent); disasm 0x446650
    // vtable slot +0x0 (GetKind); plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getKind(): any {
      return 0xc;                               // 0x446653: mov eax, 0xc
    }

    // Port of sub_446660 — PseudoC-result/sub_446660.c; ghidra fcn.00446660.c (absent); disasm 0x446660
    // vtable slot +0x18 (GetName); plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getTypeName(): any {
      // 0x446663..0x44666c: push 0; push 0x22; mov ecx, 0x4a0cc0; call sub_467000 (ret 8); eax passed through
      return G.data_4a0cc0.getString(0x22, 0);
    }

    // Port of sub_446680 — PseudoC-result/sub_446680.c; ghidra fcn.00446680.c (absent); disasm 0x446680
    // vtable slot +0x64; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getFootprintSize(): any {
      return 0;                                 // 0x446683: xor eax, eax
    }

    // Port of sub_446690 — PseudoC-result/sub_446690.c; ghidra fcn.00446690.c (absent); disasm 0x446690
    // vtable slot +0xd4 (getter of +0x3c); thiscall (this), plain `ret`.
    shouldFlashOnMinimap(): any {
      return this.field_0x3c;                  // 0x446697..0x44669a: mov eax, [ebp-4]; mov eax, [eax+0x3c]
    }

    // Port of sub_4466b0 — PseudoC-result/sub_4466b0.c; ghidra fcn.004466b0.c (absent); disasm 0x4466b0
    // vtable slot +0x15c (setter of +0x3c); thiscall (this, s0), ret 4 (0x4466c3).
    /** Sets +0x3c; when nonzero the minimap draws this vehicle blinking. */
    setMinimapFlash(flag: any): any {
      this.field_0x3c = flag | 0;               // 0x4466ba..0x4466bd: mov ecx, [ebp-4]; mov [ecx+0x3c], eax
      return flag;                               // 0x4466c3: ret 4 (eax = s0)
    }

    // Port of sub_4459d0 — PseudoC-result/sub_4459d0.c; ghidra fcn.004459d0.c; disasm 0x4459d0
    // CCop2 ctor (this, world, host); `ret 8` (0x445a0c). _abi.json: params [ecx, s0, s1].
    /** Constructor (CCop2). */
    initCop2(world: any, host: any): any {
      // 0x4459d6..0x4459de: push [ebp+0xc]; push [ebp+8]; ecx = ebx; call sub_423f80 (CMobileObject ctor, ret 8)
      this.initMobileObject(world, host);
      setClass(this, CCop2);                   // 0x4459e3: mov dword [ebx], 0x48d928
      // 0x4459e9: xor eax, eax
      this.field_0x40 = 0;                       // 0x4459eb: mov [ebx+0x40], eax
      this.field_0x3c = 0;                       // 0x4459ee: mov [ebx+0x3c], eax
      // 0x4459f1..0x4459f6: ecx = [ebx+0x28] (host); call [vt+0x60] (GetPos)
      this.field_0x2c = this.field_0x28.getPosition() | 0;   // 0x4459f9: mov [ebx+0x2c], eax
      // 0x4459fc..0x445a02: push ebx; ecx = [ebx+0x28]; call [vt+0x80] (attach mobile)
      this.field_0x28.addOccupant(this);
      return this;                               // 0x445a08: mov eax, ebx; 0x445a0c: ret 8
    }

    vt15c(...args: any[]): any { return (this as any).setMinimapFlash(...args); }   // call sites not yet resolved
}
