// CRoad_S — vtable 0x47d230, base CRoad, size 0x44 (StaticBuildings.md; cell 'S').
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CRoad, setClass } from "./classes.ts";
// </imports>

// vtable 0x47d230
export class CRoad_S extends CRoad {
    // Port of sub_420c60 — PseudoC-result/sub_420c60.c; ghidra fcn.00420c60.c (absent); disasm 0x420c60
    // vtable slot +0x170; plain ret (0x420c69). ecx is not read, but as a vtable-slot target it takes ecx first
    // (_conventions.md §7a Q1; _abi.json vslot_ecx_added).
    isRestrictedRoad(): any {
      return 1;                       // 0x420c63: mov eax, 0x1
    }

    // Port of sub_432e80 — PseudoC-result/sub_432e80.c; ghidra fcn.00432e80.c (absent); disasm 0x432e80
    // vtable slot +0x15c; thiscall (this, s0), ret 4 (0x432ebe / 0x432ece). s0 is an object.
    canBeEnteredBy(mobile: any): any {
      // 0x432e8b..0x432e98: ecx = ebx; call [vt+0x0]; mov ecx, 5; cmp eax, ecx; jne 0x432ead
      if (mobile.getKind() === 5) {
        // 0x432e9a..0x432eab: ecx = ebx; call [vt+0x18c]; mov ecx, 5; cmp eax, ecx; je 0x432eb8
        if (mobile.getUnitType() === 5) {
          return 0;                   // 0x432eb8: xor eax, eax
        }
      }
      // 0x432ead..0x432eb6: ecx = ebx; call [vt+0x0]; cmp eax, 0xc; jne 0x432ec1
      if (mobile.getKind() === 0xc) {
        return 0;                     // 0x432eb8: xor eax, eax
      }
      // 0x432ec1..0x432ec5: push ebx; ecx = [ebp-4] (this); call sub_432e13 (its eax is returned)
      return super.canBeEnteredBy(mobile);
    }

    // Port of sub_420b90 — PseudoC-result/sub_420b90.c; ghidra fcn.00420b90.c; disasm 0x420b90
    // ctor: thiscall (this, s0, s1), ret 8 (0x420bad).
    /** Constructor (CRoad_S). */
    initRoadS(arg2: any, arg3: any): any {
      // 0x420b96..0x420b9e: push [ebp+0xc]; push [ebp+8]; ecx = this; call sub_420b70 (CRoad ctor)
      this.initRoad(arg2, arg3);
      setClass(this, CRoad_S);        // 0x420ba3: mov dword [ebx], 0x47d230
      return this;                    // 0x420ba9: mov eax, ebx
    }
}
