// CRoad — vtable 0x47d0bc, base CStaticObject, size 0x44 (StaticBuildings.md; cell 'R').
// <imports>
import { G } from "../runtime/globals.js";
import { CStaticObject, setClass } from "./classes.ts";
// </imports>

// vtable 0x47d0bc
export class CRoad extends CStaticObject {
    // Original: sub_420c10 at 0x420c10
    // vtable slot +0x18 (GetName); plain ret (0x420c22). ecx param per §7a Q1 (vtable slot; unused).
    getTypeName(): any {
      // 0x420c13..0x420c1c: push 0; push 0x17; ecx = 0x4a0cc0 (CStringTable, bss); call sub_467000
      return G.data_4a0cc0.getString(0x17, 0);
    }

    // Original: sub_420c30 at 0x420c30
    // vtable slot +0x64; plain ret (0x420c39). ecx param per §7a Q1 (vtable slot; unused).
    getFootprintSize(): any {
      return 1;                       // 0x420c33: mov eax, 0x1
    }

    // Original: sub_420c40 at 0x420c40
    // vtable slot +0x158; plain ret (0x420c49). ecx param per §7a Q1 (vtable slot; unused).
    getStructureKind(): any {
      return 1;                       // 0x420c43: mov eax, 0x1
    }

    // Original: sub_420c50 at 0x420c50
    // vtable slot +0x170; plain ret (0x420c56). ecx param per §7a Q1 (vtable slot; unused).
    /** 1 for S-type road cells (excluded from unit spawning, no cars), 0 for normal roads. */
    isRestrictedRoad(): any {
      return 0;                       // 0x420c53: xor eax, eax
    }

    // Original: sub_432de0 at 0x432de0
    // vtable slot +0x0 (GetKind); plain ret (0x432de9). ecx param per §7a Q1 (vtable slot; unused).
    getKind(): any {
      return 2;                       // 0x432de3: mov eax, 0x2
    }

    // Original: sub_432df0 at 0x432df0
    // vtable slot +0x68; plain ret (0x432df9): pops no stack args. ecx param per §7a Q1 (vtable slot; unused).
    getSpriteId(): any {
      return 0xc1f;                   // 0x432df3: mov eax, 0xc1f
    }

    // Original: sub_432e00 at 0x432e00
    // vtable slot +0x14; plain ret (0x432e12). ecx param per §7a Q1 (vtable slot; unused).
    getDescription(): any {
      // 0x432e03..0x432e0c: push 0; push 0x12; ecx = 0x4a0cc0 (CStringTable, bss); call sub_467000
      return G.data_4a0cc0.getString(0x12, 0);
    }

    // Original: sub_432e13 at 0x432e13
    // vtable slot +0x15c; thiscall (this, s0), ret 4 (0x432e43 / 0x432e66); s0 = [ebp+8] is never read.
    canBeEnteredBy(mobile: any): any {
      // 0x432e1c..0x432e25: push 0; push 4; ecx = this; call [vt+0x88].
      // vt+0x88 for CRoad / CRoad_S is sub_402980 (returns this+0x2c, the embedded CObList), which
      // pops nothing (plain `ret` at 0x402990), so the pushed 4, 0 stay on the stack and become the
      // stack args of the following call [esi.vt+0x0] (CObList sub_4169b0, ret 8).
      // sub_402980's own ABI is (ecx) only, so it is called with arg1 alone (the pushes are not its params).
      const list = this.getOccupantList();
      // 0x432e2b..0x432e31: esi = eax; ecx = esi; call [vt+0x0] (no new pushes: args are the leftover 4, 0)
      let occupant: any = list.seek(4, 0);
      if (!occupant) {                     // 0x432e33..0x432e37: ebx = eax; test ebx, ebx; jne 0x432e46
        return 1;                     // 0x432e39: mov eax, 0x1
      }
      for (;;) {
        // 0x432e46..0x432e4f: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x432e69
        if (occupant.isAlive()) {
          // 0x432e51..0x432e5d: ecx = ebx; call [vt+0x11c]; test eax, eax; je 0x432e69
          if (occupant.isUnderAttack()) {
            return 0;                 // 0x432e5f: xor eax, eax
          }
        }
        // 0x432e69..0x432e71: push 0; push 5; ecx = esi; call [vt+0x0]
        occupant = list.seek(5, 0);
        if (!occupant) {                   // 0x432e73..0x432e79: ebx = eax; test ebx, ebx; jne 0x432e46; jmp 0x432e39
          return 1;                   // 0x432e39: mov eax, 0x1
        }
      }
    }

    // Original: sub_420b70 at 0x420b70
    // ctor: thiscall (this, s0, s1), ret 8 (0x420b8d).
    /** Constructor (CRoad). */
    initRoad(world: any, packedPos: any): any {
      // 0x420b76..0x420b7e: push [ebp+0xc]; push [ebp+8]; ecx = this; call sub_4027e0 (CStaticObject ctor)
      this.initStaticObject(world, packedPos);
      setClass(this, CRoad);        // 0x420b83: mov dword [ebx], 0x47d0bc
      return this;                    // 0x420b89: mov eax, ebx
    }

    // Original: sub_430260 at 0x430260
    // ctor: fastcall (this), plain ret (0x430277).
    /** Constructor (CRoad). */
    initRoadDefault(): any {
      this.initStaticObjectDefault();               // 0x430266..0x430268: ecx = ebx; call sub_430220 (CStaticObject ctor)
      setClass(this, CRoad);        // 0x43026d: mov dword [ebx], 0x47d0bc
      return this;                    // 0x430273: mov eax, ebx
    }
}

