// CRoad — vtable 0x47d0bc, base CStaticObject, size 0x44 (StaticBuildings.md; cell 'R').
// <imports>
import { G } from "../runtime/globals.js";
import { CStaticObject, setClass } from "./classes.ts";
// </imports>
import type { CCharacter, CWorld } from "./classes.ts";

// vtable 0x47d0bc
export class CRoad extends CStaticObject {
    // Original: sub_420c10 at 0x420c10
    // vtable slot +0x18 (GetName); plain ret (0x420c22). ecx param per §7a Q1 (vtable slot; unused).
    getTypeName() {
      // CStringTable, bss
      return G.data_4a0cc0.getString(0x17, 0);
    }

    // Original: sub_420c30 at 0x420c30
    // vtable slot +0x64; plain ret (0x420c39). ecx param per §7a Q1 (vtable slot; unused).
    getFootprintSize() {
      return 1;
    }

    // Original: sub_420c40 at 0x420c40
    // vtable slot +0x158; plain ret (0x420c49). ecx param per §7a Q1 (vtable slot; unused).
    getStructureKind() {
      return 1;
    }

    // Original: sub_420c50 at 0x420c50
    // vtable slot +0x170; plain ret (0x420c56). ecx param per §7a Q1 (vtable slot; unused).
    /** 1 for S-type road cells (excluded from unit spawning, no cars), 0 for normal roads. */
    isRestrictedRoad() {
      return 0;
    }

    // Original: sub_432de0 at 0x432de0
    // vtable slot +0x0 (GetKind); plain ret (0x432de9). ecx param per §7a Q1 (vtable slot; unused).
    getKind() {
      return 2;
    }

    // Original: sub_432df0 at 0x432df0
    // vtable slot +0x68; plain ret (0x432df9): pops no stack args. ecx param per §7a Q1 (vtable slot; unused).
    getSpriteId() {
      return 0xc1f;
    }

    // Original: sub_432e00 at 0x432e00
    // vtable slot +0x14; plain ret (0x432e12). ecx param per §7a Q1 (vtable slot; unused).
    getDescription() {
      // CStringTable, bss
      return G.data_4a0cc0.getString(0x12, 0);
    }

    // Original: sub_432e13 at 0x432e13
    // vtable slot +0x15c; thiscall (this, s0), ret 4 (0x432e43 / 0x432e66); s0 = [ebp+8] is never read.
    canBeEnteredBy(mobile: CCharacter) {
      // vt+0x88 for CRoad / CRoad_S is sub_402980 (returns this+0x2c, the embedded CObList), which
      // pops nothing (plain `ret` at 0x402990), so the pushed 4, 0 stay on the stack and become the
      // stack args of the following call [esi.vt+0x0] (CObList sub_4169b0, ret 8).
      // sub_402980's own ABI is (ecx) only, so it is called with arg1 alone (the pushes are not its params).
      const list = this.getOccupantList();
      // no new pushes: args are the leftover 4, 0
      let occupant = list.seek(4, 0);
      if (!occupant) {
        return 1;
      }
      for (;;) {
        if (occupant.isAlive()) {
          if (occupant.isUnderAttack()) {
            return 0;
          }
        }
        occupant = list.seek(5, 0);
        if (!occupant) {
          return 1;
        }
      }
    }

    // Original: sub_420b70 at 0x420b70
    // ctor: thiscall (this, s0, s1), ret 8 (0x420b8d).
    /** Constructor (CRoad). */
    initRoad(world: CWorld, packedPos: number): any {
      // CStaticObject ctor
      this.initStaticObject(world, packedPos);
      setClass(this, CRoad);
      return this;
    }

    // Original: sub_430260 at 0x430260
    // ctor: fastcall (this), plain ret (0x430277).
    /** Constructor (CRoad). */
    initRoadDefault(): any {
      this.initStaticObjectDefault();               // CStaticObject ctor
      setClass(this, CRoad);
      return this;
    }
}

